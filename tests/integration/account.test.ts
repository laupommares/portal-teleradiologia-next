import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { auditLogs, clinics, db, doctors, sessions, users, userTokens } from "@/server/db";
import { composeMail } from "@/server/mail/compose";
import { hashPassword } from "@/server/passwords";
import { account, notifications, queues } from "@/server/services";
import { loadActor } from "@/server/session";

import { addDoctor, addUser, company, mailJobs } from "../support/factory";

const PASSWORD = "Prueba1234";
const INVALID = { form: "El correo electrónico o la contraseña son incorrectos." };

async function withPassword(email = `${randomUUID()}@example.test`) {
  const owner = await company();
  await db().update(users).set({ email, password: await hashPassword(PASSWORD) }).where(eq(users.id, owner.admin.userId));
  return { ...owner, email };
}
const enter = (email: string, password = PASSWORD, ip = "1") => account.authenticate({ email, password, ip });

describe("inicio de sesión", () => {
  it("acepta las credenciales correctas sin distinguir mayúsculas en el correo", async () => {
    const { email, admin } = await withPassword();
    expect(await enter(` ${email.toUpperCase()} `)).toEqual({ ok: true, data: { userId: admin.userId } });
  });

  it("responde igual con clave incorrecta que con cuenta inexistente", async () => {
    const { email } = await withPassword();
    expect(await enter(email, "otra")).toEqual({ ok: false, errors: INVALID });
    expect(await enter(`${randomUUID()}@example.test`)).toEqual({ ok: false, errors: INVALID });
  });

  it("bloquea el sexto intento en un minuto", async () => {
    const { email } = await withPassword();
    for (let i = 0; i < 5; i++) await enter(email, "otra");
    expect(await enter(email)).toEqual({ ok: false, errors: { form: "Demasiados intentos. Volver a intentarlo en un minuto." } });
    expect((await enter(email, PASSWORD, "2")).ok).toBe(true);
  });

  it("no deja entrar sin verificar el correo", async () => {
    const { email, admin } = await withPassword();
    await db().update(users).set({ emailVerifiedAt: null }).where(eq(users.id, admin.userId));
    expect(await enter(email)).toMatchObject({ ok: false, errors: { form: expect.stringContaining("Antes del primer inicio de sesión") } });
    expect(await enter(email, "otra")).toEqual({ ok: false, errors: INVALID });
  });

  it("no da acceso a médicos ni empresas desactivados", async () => {
    const { clinicId, doctor, admin } = await company();
    expect(await loadActor(doctor.userId)).toEqual(doctor);
    await db().update(doctors).set({ isActive: false }).where(eq(doctors.id, doctor.doctorId));
    expect(await loadActor(doctor.userId)).toBeNull();
    await db().update(clinics).set({ isActive: false }).where(eq(clinics.id, clinicId));
    expect(await loadActor(admin.userId)).toBeNull();
  });
});

describe("restablecer contraseña", () => {
  const change = (hash: string, password = "Nueva12345", confirmation = password) => account.resetPassword({ hash, password, confirmation });

  it("encola el correo solo si la cuenta existe y responde igual", async () => {
    const { email, admin } = await withPassword();
    const known = await account.forgotPassword(email, "1");
    expect(await account.forgotPassword(`${randomUUID()}@example.test`, "1")).toEqual(known);
    expect(known).toEqual({ ok: true, message: "Se envió el enlace. Revisar también la carpeta de correo no deseado." });
    expect(await mailJobs((job) => job.kind === "reset-password" && job.userId === admin.userId)).toHaveLength(1);
    expect(await account.forgotPassword("x", "1")).toEqual({ ok: false, errors: { email: "El correo electrónico no es válido." } });
  });

  it("cambia la clave una sola vez, verifica el correo y cierra las sesiones", async () => {
    const { email, admin } = await withPassword();
    await db().update(users).set({ emailVerifiedAt: null }).where(eq(users.id, admin.userId));
    await db().insert(sessions).values({ id: randomUUID().padEnd(64, "0"), userId: admin.userId, lastActivity: new Date(), expiresAt: new Date(Date.now() + 60_000) });
    const mail = await composeMail({ kind: "reset-password", userId: admin.userId });
    const token = /hash=([\w-]+)/.exec(mail!.text)![1]!;
    expect((await db().select().from(userTokens).where(eq(userTokens.userId, admin.userId))).some((row) => row.hash === token)).toBe(false);
    expect(await account.isResetTokenValid(token)).toBe(true);
    expect(await change(token)).toEqual({ ok: true, message: "Contraseña restablecida. Ya se puede iniciar sesión." });
    expect((await change(token)).ok).toBe(false);
    expect(await db().select().from(sessions).where(eq(sessions.userId, admin.userId))).toHaveLength(0);
    expect((await enter(email, "Nueva12345")).ok).toBe(true);
  });

  it("valida la clave y el vencimiento", async () => {
    const { admin } = await company();
    const token = await account.issueToken(admin.userId, 60);
    expect(await change(token, "", "")).toMatchObject({ errors: { password: "La nueva contraseña es obligatoria.", confirmation: "La confirmación de la contraseña es obligatoria." } });
    expect(await change(token, "Nueva12345", "Otra12345")).toMatchObject({ errors: { confirmation: "Las contraseñas no coinciden." } });
    expect(await change(token, "sinnumero")).toMatchObject({ errors: { password: "La contraseña debe contener al menos 8 caracteres, una mayúscula y un número." } });
    const expired = await account.issueToken(admin.userId, -1);
    expect(await account.isResetTokenValid(expired)).toBe(false);
    expect((await change(expired)).ok).toBe(false);
  });
});

describe("perfil", () => {
  const data = (extra = {}) => ({ firstName: "Nombre", lastName: "Apellido", email: `${randomUUID()}@example.test`, clinicName: "Centro Nuevo", ...extra });

  it("el centro cambia su nombre y el médico no puede cambiarlo", async () => {
    const { admin, doctor } = await company();
    expect(await account.updateProfile(admin, data())).toEqual({ ok: true, message: "Perfil actualizado." });
    expect((await account.updateProfile(doctor, data({ clinicName: "Intento" }))).ok).toBe(true);
    expect(await account.getViewer(doctor)).toMatchObject({ clinicName: "Centro Nuevo", firstName: "Nombre", role: "medico" });
    expect(await account.updateProfile(admin, data({ clinicName: "ab" }))).toMatchObject({ errors: { clinicName: "El nombre del centro médico debe tener al menos 3 caracteres." } });
  });

  it("rechaza un correo de otra empresa", async () => {
    const [one, two] = await Promise.all([withPassword(), company()]);
    expect(await account.updateProfile(two.admin, data({ email: one.email }))).toEqual({ ok: false, errors: { email: "Este correo electrónico ya está registrado." } });
  });

  it("pide la clave actual para cambiarla", async () => {
    const { admin, email } = await withPassword();
    const input = { password: "Nueva12345", confirmation: "Nueva12345" };
    expect(await account.updatePassword(admin, { ...input, current: "otra" }, null)).toMatchObject({ errors: { current: "La contraseña actual es incorrecta." } });
    expect(await account.updatePassword(admin, { ...input, current: PASSWORD }, null)).toEqual({ ok: true, message: "Contraseña actualizada." });
    expect((await enter(email, "Nueva12345")).ok).toBe(true);
    const actions = (await db().select().from(auditLogs).where(eq(auditLogs.userId, admin.userId))).map((row) => row.action);
    expect(actions).toEqual(expect.arrayContaining(["password.update", "login"]));
  });
});

describe("notificaciones", () => {
  it("muestra las últimas 15 y no toca las de otra persona", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    for (let i = 1; i <= 16; i++) await notifications.push(db(), one.admin.userId, "info", `Aviso ${i}`, "Contenido");
    const list = await notifications.listNotifications(one.admin);
    expect(list).toHaveLength(15);
    expect(list[0]).toMatchObject({ title: "Aviso 16", read: false });

    const ids = list.map((item) => item.id);
    await notifications.markRead(two.admin, ids);
    await notifications.deleteNotification(two.admin, ids[0]!);
    await notifications.deleteAll(two.admin);
    expect(await notifications.listNotifications(one.admin)).toEqual(list);

    await notifications.markRead(one.admin, ids);
    await notifications.deleteNotification(one.admin, ids[0]!);
    const after = await notifications.listNotifications(one.admin);
    expect(after[0]).toMatchObject({ title: "Aviso 15", read: true });
    await notifications.deleteAll(one.admin);
    expect(await notifications.listNotifications(one.admin)).toEqual([]);
  });
});

describe("panel de colas", () => {
  it("solo lo ve la cuenta operadora", async () => {
    const { clinicId, admin } = await company();
    expect(await queues.isOperator(admin)).toBe(false);
    expect((await queues.retryJob(admin, "1")).ok).toBe(false);
    const userId = await addUser("medico", "operador@example.test");
    expect(await queues.isOperator({ ...(await addDoctor(clinicId)), userId })).toBe(true);
    expect((await queues.getQueues()).queues.map((queue) => queue.name)).toEqual(["default", "uploads", "emails"]);
  });
});

import { randomBytes } from "node:crypto";

import { and, eq, gt, ne } from "drizzle-orm";

import { isStrongPassword } from "@/lib/password";
import { fail, type ActionResult, type FieldErrors } from "@/lib/result";
import type { Viewer } from "@/lib/types";
import { clinicNameSchema, EMAIL_TAKEN, emailSchema, personSchema, validate } from "@/lib/validation";

import { audit } from "../audit";
import { clinics, db, isDuplicate, sessions, users, userTokens, type Executor } from "../db";
import { hashPassword, verifyPassword } from "../passwords";
import { enqueue } from "../queue";
import { allow, resetLimit, sha256 } from "../rate-limit";
import { loadActor, type Actor } from "../session";

const INVALID = "El correo electrónico o la contraseña son incorrectos.";
const UNVERIFIED = "Antes del primer inicio de sesión, es necesario verificar el correo electrónico desde el enlace recibido.";
const TOO_MANY = "Demasiados intentos. Volver a intentarlo en un minuto.";
const STRENGTH = "La contraseña debe contener al menos 8 caracteres, una mayúscula y un número.";
const MISMATCH = "Las contraseñas no coinciden.";

export const RESET_MINUTES = 60;
export const NEW_ACCOUNT_MINUTES = 7 * 24 * 60;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function authenticate(input: { email: string; password: string; ip: string }): Promise<ActionResult<{ userId: number }>> {
  const email = normalizeEmail(input.email);
  const attempt = `${email}|${input.ip}`;
  if (!(await allow("login", attempt, 5, 60))) return fail(TOO_MANY);

  const [user] = await db().select({ id: users.id, password: users.password, verified: users.emailVerifiedAt }).from(users).where(eq(users.email, email));
  if (!(await verifyPassword(input.password, user?.password)) || !user) {
    await audit(db(), { userId: user?.id ?? null, clinicId: null }, { action: "login.failed" });
    return fail(INVALID);
  }
  await resetLimit("login", attempt);
  if (!user.verified) return fail(UNVERIFIED);
  const actor = await loadActor(user.id);
  if (!actor) return fail("La cuenta está desactivada. Comunicarse con el centro médico.");
  await audit(db(), actor, { action: "login" });
  return { ok: true, data: { userId: user.id } };
}

/** La respuesta es la misma exista o no la cuenta. */
export async function forgotPassword(value: string, ip: string): Promise<ActionResult> {
  const parsed = validate(emailSchema, value);
  if (!parsed.ok) return fail({ email: parsed.errors.form! });
  if (!(await allow("forgot", `${parsed.data}|${ip}`, 5, 60))) return fail(TOO_MANY);
  const [user] = await db().select({ id: users.id }).from(users).where(eq(users.email, parsed.data));
  if (user) await enqueue("send-email", { kind: "reset-password", userId: user.id });
  return { ok: true, message: "Se envió el enlace. Revisar también la carpeta de correo no deseado." };
}

/** Lo llama el worker al armar el correo: el enlace nunca pasa por la cola y en la base queda solo su hash. */
export async function issueToken(userId: number, minutes: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db().insert(userTokens).values({ userId, hash: sha256(token), expiresAt: new Date(Date.now() + minutes * 60_000) });
  return token;
}

export async function isResetTokenValid(token: string): Promise<boolean> {
  const [row] = await db().select({ id: userTokens.id }).from(userTokens).where(and(eq(userTokens.hash, sha256(token)), gt(userTokens.expiresAt, new Date())));
  return Boolean(row);
}

function passwordErrors(password: string, confirmation: string): FieldErrors | null {
  const errors: FieldErrors = {};
  if (!password) errors.password = "La nueva contraseña es obligatoria.";
  if (!confirmation) errors.confirmation = "La confirmación de la contraseña es obligatoria.";
  if (Object.keys(errors).length) return errors;
  if (password !== confirmation) return { confirmation: MISMATCH };
  if (!isStrongPassword(password)) return { password: STRENGTH };
  return null;
}

async function storePassword(tx: Executor, userId: number, password: string, keepSession: string | null) {
  await tx.update(users).set({ password: await hashPassword(password) }).where(eq(users.id, userId));
  await tx.delete(userTokens).where(eq(userTokens.userId, userId));
  await tx.delete(sessions).where(and(eq(sessions.userId, userId), keepSession ? ne(sessions.id, keepSession) : undefined));
}

export async function resetPassword(input: { hash: string; password: string; confirmation: string }): Promise<ActionResult> {
  const errors = passwordErrors(input.password, input.confirmation);
  if (errors) return fail(errors);
  return db().transaction(async (tx) => {
    const [token] = await tx
      .select({ userId: userTokens.userId })
      .from(userTokens)
      .where(and(eq(userTokens.hash, sha256(input.hash)), gt(userTokens.expiresAt, new Date())))
      .for("update");
    if (!token) return fail("El enlace venció o ya se usó. Solicitar un enlace nuevo.");
    await tx.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, token.userId));
    await storePassword(tx, token.userId, input.password, null);
    await audit(tx, { userId: token.userId, clinicId: null }, { action: "password.reset" });
    return { ok: true, message: "Contraseña restablecida. Ya se puede iniciar sesión." };
  });
}

export async function getViewer(actor: Actor): Promise<Viewer> {
  const [row] = await db()
    .select({ firstName: users.firstName, lastName: users.lastName, email: users.email, clinicName: clinics.name })
    .from(users)
    .innerJoin(clinics, eq(clinics.id, actor.clinicId))
    .where(eq(users.id, actor.userId));
  if (!row) throw new Error("Sesión sin usuario");
  return { role: actor.role, ...row };
}

export async function updateProfile(actor: Actor, input: { firstName: string; lastName: string; email: string; clinicName: string }): Promise<ActionResult> {
  const person = validate(personSchema, input);
  if (!person.ok) return person;
  const clinicName = actor.role === "admin" ? validate(clinicNameSchema, input.clinicName) : null;
  if (clinicName && !clinicName.ok) return fail({ clinicName: clinicName.errors.form! });
  try {
    await db().transaction(async (tx) => {
      const [before] = await tx.select({ email: users.email }).from(users).where(eq(users.id, actor.userId)).for("update");
      await tx.update(users).set(person.data).where(eq(users.id, actor.userId));
      // Los enlaces pendientes se enviaron al correo anterior.
      if (before?.email !== person.data.email) await tx.delete(userTokens).where(eq(userTokens.userId, actor.userId));
      if (clinicName) await tx.update(clinics).set({ name: clinicName.data }).where(eq(clinics.id, actor.clinicId));
      await audit(tx, actor, { action: "profile.update" });
    });
  } catch (error) {
    if (isDuplicate(error)) return fail({ email: EMAIL_TAKEN });
    throw error;
  }
  return { ok: true, message: "Perfil actualizado." };
}

export async function updatePassword(actor: Actor, input: { current: string; password: string; confirmation: string }, sessionId: string | null): Promise<ActionResult> {
  if (!input.current) return fail({ current: "La contraseña actual es obligatoria.", ...passwordErrors(input.password, input.confirmation) });
  const errors = passwordErrors(input.password, input.confirmation);
  if (errors) return fail(errors);
  if (!(await allow("password", String(actor.userId), 5, 60))) return fail(TOO_MANY);
  const [user] = await db().select({ password: users.password }).from(users).where(eq(users.id, actor.userId));
  if (!(await verifyPassword(input.current, user?.password))) return fail({ current: "La contraseña actual es incorrecta." });
  await db().transaction(async (tx) => {
    await storePassword(tx, actor.userId, input.password, sessionId);
    await audit(tx, actor, { action: "password.update" });
  });
  return { ok: true, message: "Contraseña actualizada." };
}

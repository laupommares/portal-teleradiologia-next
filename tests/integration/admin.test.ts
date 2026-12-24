import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { clinics, db, studies, studyReports, users } from "@/server/db";
import { createAdmin } from "@/server/commands/create-admin";
import { composeMail } from "@/server/mail/compose";
import { dashboard, doctors, templates } from "@/server/services";

import { addDoctor, addStudy, company, getStudyRow, mailJobs } from "../support/factory";

const person = (extra = {}) => ({ email: `${randomUUID()}@example.test`, firstName: "Ana", lastName: "Demo", ...extra });

describe("médicos", () => {
  it("agrega, envía el enlace y lista solo los de la empresa", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    const input = person();
    expect(await doctors.addDoctor(one.admin, input)).toEqual({ ok: true, message: "Médico agregado." });
    const [user] = await db().select().from(users).where(eq(users.email, input.email));
    expect(user).toMatchObject({ role: "medico", emailVerifiedAt: null });
    expect(await mailJobs((job) => job.kind === "new-account" && job.userId === user!.id)).toHaveLength(1);
    const mail = await composeMail({ kind: "new-account", userId: user!.id });
    expect(mail).toMatchObject({ to: input.email, subject: "Cuenta creada: crear contraseña" });
    expect((await doctors.listDoctors(one.admin)).map((doctor) => doctor.email)).toContain(input.email);
    expect((await doctors.listDoctors(two.admin)).map((doctor) => doctor.email)).not.toContain(input.email);
  });

  it("valida los campos y el correo repetido, también en otra empresa", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    const input = person();
    await doctors.addDoctor(one.admin, input);
    expect(await doctors.addDoctor(two.admin, input)).toEqual({ ok: false, errors: { email: "Este correo electrónico ya está registrado." } });
    expect(await doctors.addDoctor(one.admin, { email: "x", firstName: "", lastName: "ab" })).toEqual({
      ok: false,
      errors: { email: "El correo electrónico no es válido.", firstName: "El nombre es obligatorio.", lastName: "El apellido debe tener al menos 3 caracteres." },
    });
  });

  it("no permite editar, desactivar ni eliminar médicos de otra empresa", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    const id = one.doctor.doctorId;
    const notFound = { ok: false, errors: { form: "No se encontró el médico." } };
    expect(await doctors.updateDoctor(two.admin, id, person())).toEqual(notFound);
    expect(await doctors.setDoctorActive(two.admin, id, false)).toEqual(notFound);
    expect(await doctors.deleteDoctor(two.admin, id)).toEqual(notFound);
    expect(await doctors.listDoctors(one.admin)).toMatchObject([{ id, isActive: true }]);
  });

  it("edita y desactiva: deja de ofrecerse para asignar", async () => {
    const { admin, doctor } = await company();
    const input = person({ firstName: "Berta" });
    expect(await doctors.updateDoctor(admin, doctor.doctorId, input)).toEqual({ ok: true, message: "Médico actualizado." });
    expect(await doctors.listDoctorOptions(admin)).toEqual([{ id: doctor.doctorId, name: "Berta Demo" }]);
    expect(await doctors.setDoctorActive(admin, doctor.doctorId, false)).toEqual({ ok: true, message: "Médico desactivado." });
    expect(await doctors.listDoctorOptions(admin)).toEqual([]);
  });

  it("al eliminar, devuelve los estudios pendientes y protege los informados", async () => {
    const { clinicId, admin, doctor } = await company();
    const pending = await addStudy(clinicId, "uninformed", doctor.doctorId);
    await db().insert(studyReports).values({ clinicId, studyId: pending, doctorId: doctor.doctorId, content: "<div>Borrador</div>" });
    expect(await doctors.deleteDoctor(admin, doctor.doctorId)).toEqual({ ok: true, message: "Médico eliminado." });
    expect(await getStudyRow(pending)).toMatchObject({ status: "unassigned", doctorId: null });

    const other = await addDoctor(clinicId);
    await addStudy(clinicId, "informed", other.doctorId);
    expect(await doctors.deleteDoctor(admin, other.doctorId)).toMatchObject({ ok: false, errors: { form: expect.stringContaining("Desactivarlo") } });
  });
});

describe("plantillas", () => {
  const input = { name: "Tórax", content: "<div>Contenido de la plantilla<script>x</script></div>" };
  it("crea, edita y elimina con el contenido saneado", async () => {
    const { admin, doctor } = await company();
    expect(await templates.createTemplate(admin, input)).toEqual({ ok: true, message: "Plantilla creada." });
    const [template] = await templates.listTemplates(doctor);
    expect(template).toMatchObject({ name: "Tórax", content: "<div>Contenido de la plantilla</div>" });
    // Guardar sin cambios no es un error.
    for (let i = 0; i < 2; i++) expect(await templates.updateTemplate(admin, template!.id, { ...input, name: "Otra" })).toEqual({ ok: true, message: "Plantilla actualizada." });
    expect(await templates.deleteTemplate(admin, template!.id)).toEqual({ ok: true, message: "Plantilla eliminada." });
    expect(await templates.listTemplates(admin)).toEqual([]);
  });

  it("no expone ni modifica las de otra empresa", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    await templates.createTemplate(one.admin, input);
    const [template] = await templates.listTemplates(one.admin);
    expect(await templates.listTemplates(two.admin)).toEqual([]);
    expect(await templates.getTemplate(two.admin, template!.id)).toBeNull();
    expect((await templates.updateTemplate(two.admin, template!.id, input)).ok).toBe(false);
    expect((await templates.deleteTemplate(two.admin, template!.id)).ok).toBe(false);
    expect(await templates.getTemplate(one.admin, template!.id)).toEqual(template);
  });
});

describe("resumen", () => {
  it("cuenta por empresa y, para el médico, solo lo propio", async () => {
    const { clinicId, admin, doctor } = await company();
    const other = await addDoctor(clinicId);
    await company().then((outside) => addStudy(outside.clinicId));
    await addStudy(clinicId);
    await addStudy(clinicId, "uninformed", doctor.doctorId);
    await addStudy(clinicId, "informed", doctor.doctorId);
    await addStudy(clinicId, "rejected", other.doctorId);
    expect(await dashboard.getStats(admin)).toEqual({ unassigned: 1, uninformed: 1, informed: 1, rejected: 1, total: 4, historicTotal: 4 });
    expect(await dashboard.getStats(doctor)).toEqual({ unassigned: 0, uninformed: 1, informed: 1, rejected: 0, total: 2, historicTotal: 2 });
  });
});

describe("aislamiento en la base", () => {
  it("impide asignar un estudio a un médico de otra empresa", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    const studyId = await addStudy(one.clinicId);
    await expect(db().update(studies).set({ doctorId: two.doctor.doctorId }).where(eq(studies.id, studyId))).rejects.toMatchObject({ cause: { code: "ER_NO_REFERENCED_ROW_2" } });
  });
});

describe("alta de empresas", () => {
  it("crea la cuenta con su empresa y valida los datos", async () => {
    const input = { email: `${randomUUID()}@example.test`, firstName: "Al", lastName: "Bo", clinicName: "Centro", clinicDescription: "Demo" };
    const { userId, clinicId } = await createAdmin(input);
    expect(await db().select().from(clinics).where(and(eq(clinics.id, clinicId), eq(clinics.userId, userId)))).toHaveLength(1);
    expect(await mailJobs((job) => job.kind === "new-account" && job.userId === userId)).toHaveLength(1);
    await expect(createAdmin(input)).rejects.toThrow();
    await expect(createAdmin({ ...input, firstName: "A" })).rejects.toThrow("El nombre debe tener al menos 2 caracteres.");
  });
});

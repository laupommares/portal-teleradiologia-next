import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { parseStudyQuery } from "@/lib/study";
import { auditLogs, db, notifications, studies as table, studyReports } from "@/server/db";
import { composeMail } from "@/server/mail/compose";
import { incidences, reports, studies } from "@/server/services";

import { addDoctor, addStudy, company, getStudyRow, mailJobs } from "../support/factory";

const query = (params = {}, isAdmin = true) => parseStudyQuery(params, isAdmin);
const list = async (...args: Parameters<typeof studies.listStudies>) => (await studies.listStudies(...args)).rows.map((row) => row.id);
const notices = (userId: number) => db().select().from(notifications).where(eq(notifications.userId, userId));
const REPORT = "<div>Informe ficticio completo</div>";

describe("listado", () => {
  it("filtra por estado y médico, ordena y pagina dentro de la empresa", async () => {
    const [{ clinicId, admin, doctor }, outside] = await Promise.all([company(), company()]);
    await addStudy(outside.clinicId);
    const a = await addStudy(clinicId, "unassigned", null, { patientName: "ZETA^ANA" });
    const b = await addStudy(clinicId, "uninformed", doctor.doctorId, { patientName: "ALFA^ANA", maxResolutionDate: new Date(Date.now() + 25.5 * 3_600_000) });
    const c = await addStudy(clinicId, "informed", doctor.doctorId, { patientName: "MEDIA^ANA" });
    const d = await addStudy(clinicId, "rejected", doctor.doctorId, { patientName: "BETA^ANA" });
    expect(await list(admin, query())).toEqual([d, c, b, a]);
    expect(await list(admin, query({ status: "rejected" }))).toEqual([d]);
    expect(await list(admin, query({ doctor_id: String(doctor.doctorId) }))).toEqual([d, c, b]);
    expect(await list(admin, query({ sort_by: "patient_name", sort_direction: "asc" }))).toEqual([b, d, c, a]);
    expect(await list(doctor, query({}, false))).toEqual([c, b]);
    expect(await list(doctor, { ...query(), status: "unassigned" })).toEqual([]);

    const page = await studies.listStudies(admin, { ...query(), itemsPerPage: 3, page: 9 });
    expect(page).toMatchObject({ total: 4, page: 2, lastPage: 2 });
    expect(page.rows.map((row) => row.id)).toEqual([a]);
    const [row] = (await studies.listStudies(admin, query({ status: "uninformed" }))).rows;
    expect(row).toMatchObject({ patientName: "Alfa Ana", remaining: "1 d 1 h", type: "TC de torax", doctorName: "Persona Medica", extraStudies: 0, incidences: 0, hasHistory: false, isDeleting: false });
  });
});

describe("asignación", () => {
  it("asigna con dos días de plazo, avisa una vez y encola un correo", async () => {
    const { clinicId, admin, doctor } = await company();
    const id = await addStudy(clinicId);
    expect(await studies.assignStudy(admin, id, doctor.doctorId)).toEqual({ ok: true, message: "Estudio asignado." });
    const study = await getStudyRow(id);
    expect(study).toMatchObject({ status: "uninformed", doctorId: doctor.doctorId });
    expect(Math.round((study!.maxResolutionDate!.getTime() - Date.now()) / 3_600_000)).toBe(48);
    expect(await notices(doctor.userId)).toMatchObject([{ title: "Nuevo estudio asignado", content: "Paciente: Ficticia Alma" }]);
    const [job] = await mailJobs((data) => data.kind === "study-assigned" && data.doctorId === doctor.doctorId);
    expect(job).toEqual({ kind: "study-assigned", doctorId: doctor.doctorId, studyIds: [id] });
    const mail = await composeMail(job!);
    expect(mail).toMatchObject({ subject: "Nuevo estudio asignado" });
    expect(mail!.text).toContain(`https://portal.test/reports/create/${id}`);
    expect(mail!.text).not.toContain("Alma");
  });

  it("al reasignar descarta el borrador y le quita el acceso al anterior", async () => {
    const { clinicId, admin, doctor } = await company();
    const next = await addDoctor(clinicId);
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    await reports.saveDraft(doctor, id, REPORT);
    expect((await studies.assignStudy(admin, id, next.doctorId)).ok).toBe(true);
    expect(await db().select().from(studyReports).where(eq(studyReports.studyId, id))).toHaveLength(0);
    expect(await reports.getReportStudy(doctor, id)).toBeNull();
    expect(await reports.getReportStudy(next, id)).toMatchObject({ id, hasDraft: false });
  });

  it("rechaza estudios cerrados, médicos inactivos y datos de otra empresa", async () => {
    const [{ clinicId, admin, doctor }, outside] = await Promise.all([company(), company()]);
    const taken = { ok: false, errors: { form: "El estudio ya no está disponible o ya tiene un médico asignado." } };
    const gone = { ok: false, errors: { form: "El médico ya no está disponible." } };
    const id = await addStudy(clinicId);
    expect(await studies.assignStudy(admin, await addStudy(clinicId, "informed", doctor.doctorId), doctor.doctorId)).toEqual(taken);
    expect(await studies.assignStudy(admin, id, (await addDoctor(clinicId, false)).doctorId)).toEqual(gone);
    expect(await studies.assignStudy(admin, id, outside.doctor.doctorId)).toEqual(gone);
    expect(await studies.assignStudy(outside.admin, id, outside.doctor.doctorId)).toEqual(taken);
    expect(await getStudyRow(id)).toMatchObject({ status: "unassigned", doctorId: null });
  });

  it("asigna en lote, informa los que fallan y manda un solo aviso", async () => {
    const { clinicId, admin, doctor } = await company();
    const free = [await addStudy(clinicId), await addStudy(clinicId)];
    const busy = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await studies.bulkAssignStudies(admin, free, null)).toEqual({ ok: false, errors: { doctorId: "El médico es obligatorio." } });
    expect(await studies.bulkAssignStudies(admin, [...free, busy], doctor.doctorId)).toEqual({ ok: true, data: { assigned: 2, failed: [busy] } });
    expect(await notices(doctor.userId)).toMatchObject([{ title: "Nuevos estudios asignados", content: "Se asignaron 2 estudios para informar." }]);
    expect((await studies.bulkAssignStudies(admin, [busy], doctor.doctorId)).ok).toBe(false);
  });
});

describe("informe", () => {
  it("borrador, finalización, PDF por rol y pedido de revisión", async () => {
    const { clinicId, admin, doctor } = await company();
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await reports.saveDraft(doctor, id, "<div>corto</div>")).toEqual({ ok: false, errors: { content: "El informe debe tener al menos 10 caracteres." } });
    expect(await reports.saveDraft(doctor, id, "<div>&nbsp;</div>")).toEqual({ ok: false, errors: { content: "El informe es obligatorio." } });
    expect(await reports.saveDraft(doctor, id, REPORT)).toEqual({ ok: true, message: "Borrador guardado." });
    expect(await reports.getReportStudy(doctor, id)).toMatchObject({ content: REPORT, hasDraft: true, birthDate: "01/02/1980", sex: "Femenino", history: "Sin historia clínica" });
    expect(await reports.getReport(admin, id)).toBeNull();
    expect(await reports.getReport(doctor, id)).toEqual({ patientName: "Ficticia Alma", content: REPORT });

    expect(await reports.finalizeReport(doctor, id, `${REPORT}<div>Final</div>`)).toEqual({ ok: true, message: "Informe finalizado." });
    expect((await getStudyRow(id))!.status).toBe("informed");
    expect(await reports.getReport(admin, id)).toMatchObject({ content: `${REPORT}<div>Final</div>` });
    expect(await notices(admin.userId)).toMatchObject([{ title: "Estudio informado", content: "Informado por Persona Medica." }]);
    const mail = await composeMail({ kind: "study-informed", studyId: id });
    expect(mail!.text).toContain("Paciente: Ficticia Alma");
    expect((await reports.saveDraft(doctor, id, REPORT)).ok).toBe(false);
    expect((await reports.finalizeReport(doctor, id, REPORT)).ok).toBe(false);

    expect(await studies.sendBackForReview(admin, id)).toEqual({ ok: true, message: "Revisión solicitada." });
    expect(await studies.sendBackForReview(admin, id)).toMatchObject({ ok: false });
    expect(await reports.getReportStudy(doctor, id)).toMatchObject({ hasDraft: true });
    expect(await mailJobs((job) => job.kind === "study-review" && job.studyId === id)).toHaveLength(1);
  });

  it("no lo abre otro médico ni otra empresa", async () => {
    const [{ clinicId, doctor }, outside] = await Promise.all([company(), company()]);
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    await reports.finalizeReport(doctor, id, REPORT);
    await db().update(table).set({ status: "uninformed" }).where(eq(table.id, id));
    for (const actor of [await addDoctor(clinicId), outside.doctor]) {
      expect(await reports.getReportStudy(actor, id)).toBeNull();
      expect(await reports.getReport(actor, id)).toBeNull();
      expect((await reports.finalizeReport(actor, id, REPORT)).ok).toBe(false);
    }
    await db().update(table).set({ status: "informed" }).where(eq(table.id, id));
    expect(await reports.getReport(outside.admin, id)).toBeNull();
    expect((await studies.sendBackForReview(outside.admin, id)).ok).toBe(false);
  });
});

describe("rechazo e incidencias", () => {
  it("rechaza con motivo, que queda como incidencia, y avisa al centro", async () => {
    const { clinicId, admin, doctor } = await company();
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await studies.rejectStudy(doctor, id, " a ")).toEqual({ ok: false, errors: { form: "Indicar el motivo del rechazo." } });
    expect(await studies.rejectStudy(await addDoctor(clinicId), id, "Sin imágenes")).toMatchObject({ ok: false });
    expect(await studies.rejectStudy(doctor, id, "Sin imágenes")).toEqual({ ok: true, message: "Estudio rechazado." });
    expect((await getStudyRow(id))!.status).toBe("rejected");
    expect(await notices(admin.userId)).toMatchObject([{ type: "warning", title: "Estudio rechazado" }]);
    expect(await incidences.openIncidences(admin, id)).toMatchObject({ data: [{ message: "Sin imágenes", isMe: false, seenLabel: null, dayLabel: "Hoy" }] });
  });

  it("marca como leídos los mensajes de la otra parte", async () => {
    const { clinicId, admin, doctor } = await company();
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await incidences.postIncidence(doctor, id, "  ")).toMatchObject({ ok: false });
    expect(await incidences.postIncidence(doctor, id, "Falta una serie")).toMatchObject({ data: [{ isMe: true, seenLabel: "Enviado" }] });
    expect(await incidences.openIncidences(doctor, id)).toMatchObject({ data: [{ seenLabel: "Enviado" }] });
    await incidences.openIncidences(admin, id);
    expect(await incidences.openIncidences(doctor, id)).toMatchObject({ data: [{ isSeen: true, seenLabel: expect.stringMatching(/^Visto hoy a las \d\d:\d\d$/) }] });
  });

  it("no muestra ni acepta mensajes de otra empresa ni de un médico ajeno", async () => {
    const [{ clinicId, doctor }, outside] = await Promise.all([company(), company()]);
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    await incidences.postIncidence(doctor, id, "Privado");
    for (const actor of [outside.admin, outside.doctor, await addDoctor(clinicId)]) {
      expect((await incidences.openIncidences(actor, id)).ok).toBe(false);
      expect((await incidences.postIncidence(actor, id, "Intento")).ok).toBe(false);
    }
  });
});

describe("eliminación", () => {
  it("marca, encola y bloquea cambios; ignora estudios de otra empresa", async () => {
    const [{ clinicId, admin, doctor }, outside] = await Promise.all([company(), company()]);
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await studies.deleteStudies(outside.admin, [id])).toEqual({ ok: true, data: [] });
    expect((await getStudyRow(id))!.deletingAt).toBeNull();
    expect(await studies.deleteStudies(admin, [id])).toEqual({ ok: true, data: [id] });
    expect(await studies.deleteStudies(admin, [id])).toEqual({ ok: true, data: [] });
    expect(await studies.getDeletionState(admin, [id])).toEqual({ deleting: true, remaining: 1 });
    expect(await studies.getDeletionState(outside.admin, [id])).toEqual({ deleting: false, remaining: 0 });
    expect((await reports.saveDraft(doctor, id, REPORT)).ok).toBe(false);
    expect((await studies.assignStudy(admin, id, doctor.doctorId)).ok).toBe(false);
  });
});

describe("auditoría", () => {
  it("registra quién hizo cada cambio sin datos del paciente", async () => {
    const { clinicId, admin, doctor } = await company();
    const id = await addStudy(clinicId, "unassigned", null, { patientName: "SECRETA^PERSONA" });
    await studies.assignStudy(admin, id, doctor.doctorId);
    await studies.rejectStudy(doctor, id, "Motivo reservado");
    const rows = await db().select().from(auditLogs).where(eq(auditLogs.clinicId, clinicId));
    expect(rows.map(({ action, userId, entityId }) => ({ action, userId, entityId }))).toEqual([
      { action: "study.assign", userId: admin.userId, entityId: id },
      { action: "study.reject", userId: doctor.userId, entityId: id },
    ]);
    expect(JSON.stringify(rows)).not.toMatch(/secreta|reservado/i);
  });
});

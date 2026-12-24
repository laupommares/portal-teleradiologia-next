import { and, asc, count, desc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";

import { formatPatientName } from "@/lib/patient-name";
import { fail, type ActionResult } from "@/lib/result";
import { formatStudyType, remainingTime, type StudyQuery, type StudyStatus } from "@/lib/study";
import type { StudyPage } from "@/lib/types";

import { audit } from "../audit";
import { clinics, db, doctors, orthancStudies, studies, studyHistories, studyIncidences, studyReports, users, type Executor } from "../db";
import { log } from "../log";
import { enqueue, enqueueMail } from "../queue";
import type { Actor } from "../session";
import { formatDate } from "../time";
import { lockStudy, visibleTo } from "./access";
import { push } from "./notifications";

const DEADLINE_MS = 2 * 24 * 3600_000;
const GONE = "El estudio ya no está disponible.";
const TAKEN = "El estudio ya no está disponible o ya tiene un médico asignado.";
const NO_DOCTOR = "El médico ya no está disponible.";

const LISTED: Record<Actor["role"], StudyStatus[]> = {
  admin: ["unassigned", "informed", "uninformed", "rejected"],
  medico: ["uninformed", "informed"],
};

function filterFor(actor: Actor, query: Pick<StudyQuery, "status" | "doctorId">): SQL | undefined {
  const statuses = query.status === "default" ? LISTED[actor.role] : LISTED[actor.role].filter((status) => status === query.status);
  return and(visibleTo(actor), statuses.length ? inArray(studies.status, statuses) : sql`false`, actor.role === "admin" && query.doctorId ? eq(studies.doctorId, query.doctorId) : undefined);
}

function orderFor(query: Pick<StudyQuery, "sortBy" | "sortDirection">) {
  const direction = query.sortDirection === "asc" ? asc : desc;
  if (query.sortBy === "patient_name") return [direction(studies.patientName), desc(studies.id)];
  if (query.sortBy === "created_at") return [direction(studies.createdAt), desc(studies.id)];
  return [desc(studies.id)];
}

const related = (table: typeof orthancStudies | typeof studyIncidences | typeof studyHistories) =>
  sql<number>`(select count(*) from ${table} where ${table.studyId} = ${studies.id})`.mapWith(Number);

function selectList(actor: Actor, query: StudyQuery) {
  return db()
    .select({
      id: studies.id,
      createdAt: studies.createdAt,
      patientName: studies.patientName,
      type: studies.type,
      status: studies.status,
      deadline: studies.maxResolutionDate,
      deletingAt: studies.deletingAt,
      doctorName: sql<string | null>`concat(${users.firstName}, ' ', ${users.lastName})`,
      orthanc: related(orthancStudies),
      incidences: related(studyIncidences),
      histories: related(studyHistories),
    })
    .from(studies)
    .leftJoin(doctors, eq(doctors.id, studies.doctorId))
    .leftJoin(users, eq(users.id, doctors.userId))
    .where(filterFor(actor, query))
    .orderBy(...orderFor(query));
}

export async function listStudies(actor: Actor, query: StudyQuery): Promise<StudyPage> {
  const [totals] = await db().select({ total: count() }).from(studies).where(filterFor(actor, query));
  const total = totals?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / query.itemsPerPage));
  const page = Math.min(query.page, lastPage);
  const rows = await selectList(actor, query)
    .limit(query.itemsPerPage)
    .offset((page - 1) * query.itemsPerPage);
  const now = new Date();
  return {
    rows: rows.map((row) => ({
      id: row.id,
      remaining: remainingTime(row.status, row.deadline, now),
      createdAt: formatDate(row.createdAt),
      patientName: formatPatientName(row.patientName),
      type: formatStudyType(row.type),
      extraStudies: Math.max(0, row.orthanc - 1),
      status: row.status,
      incidences: row.incidences,
      hasHistory: row.histories > 0,
      doctorName: row.doctorName,
      isDeleting: row.deletingAt !== null,
    })),
    total,
    page,
    lastPage,
    sortDirection: query.sortDirection,
  };
}

/** Todas las filas del filtro, sin paginar, para la planilla. */
export const listForExport = (actor: Actor, query: StudyQuery) => selectList(actor, query);

async function activeDoctor(tx: Executor, clinicId: number, doctorId: number) {
  const [doctor] = await tx
    .select({ id: doctors.id, userId: doctors.userId })
    .from(doctors)
    .where(and(eq(doctors.id, doctorId), eq(doctors.clinicId, clinicId), eq(doctors.isActive, true)))
    .for("share");
  return doctor;
}

type Assigned = { id: number; patientName: string };

async function assign(actor: Actor, studyId: number, doctorId: number, allowed: StudyStatus[]): Promise<Assigned | "doctor" | "study"> {
  return db().transaction(async (tx) => {
    if (!(await activeDoctor(tx, actor.clinicId, doctorId))) return "doctor";
    const study = await lockStudy(tx, actor, studyId);
    if (!study || !allowed.includes(study.status)) return "study";
    await tx.delete(studyReports).where(and(eq(studyReports.studyId, studyId), eq(studyReports.clinicId, actor.clinicId)));
    await tx
      .update(studies)
      .set({ status: "uninformed", doctorId, maxResolutionDate: new Date(Date.now() + DEADLINE_MS) })
      .where(eq(studies.id, studyId));
    await audit(tx, actor, { action: "study.assign", entity: "study", entityId: studyId, details: { doctorId, previousDoctorId: study.doctorId } });
    return { id: study.id, patientName: study.patientName };
  });
}

/** Un solo aviso y un solo correo por operación, sin importar cuántos estudios incluya. */
async function notifyAssigned(clinicId: number, doctorId: number, assigned: Assigned[]) {
  const doctor = await activeDoctor(db(), clinicId, doctorId);
  if (!doctor) return;
  const one = assigned.length === 1;
  await push(
    db(),
    doctor.userId,
    "info",
    one ? "Nuevo estudio asignado" : "Nuevos estudios asignados",
    one ? `Paciente: ${formatPatientName(assigned[0]!.patientName)}` : `Se asignaron ${assigned.length} estudios para informar.`,
  ).catch((error) => log.error("study.assign-notice", error, { doctorId }));
  await enqueueMail({ kind: "study-assigned", doctorId, studyIds: assigned.map((study) => study.id) });
}

export async function assignStudy(actor: Actor, studyId: number, doctorId: number): Promise<ActionResult> {
  const result = await assign(actor, studyId, doctorId, ["unassigned", "uninformed"]);
  if (result === "doctor") return fail(NO_DOCTOR);
  if (result === "study") return fail(TAKEN);
  await notifyAssigned(actor.clinicId, doctorId, [result]);
  return { ok: true, message: "Estudio asignado." };
}

export async function bulkAssignStudies(actor: Actor, ids: number[], doctorId: number | null): Promise<ActionResult<{ assigned: number; failed: number[] }>> {
  if (!doctorId) return fail({ doctorId: "El médico es obligatorio." });
  const assigned: Assigned[] = [];
  const failed: number[] = [];
  for (const id of ids) {
    const result = await assign(actor, id, doctorId, ["unassigned"]).catch((error) => {
      log.error("study.bulk-assign", error, { studyId: id });
      return "study" as const;
    });
    if (typeof result === "string") failed.push(id);
    else assigned.push(result);
  }
  if (!assigned.length) return fail("No se pudieron asignar los estudios. Volver a intentarlo; si el problema continúa, comunicarse con soporte.");
  await notifyAssigned(actor.clinicId, doctorId, assigned);
  return { ok: true, data: { assigned: assigned.length, failed } };
}

export async function sendBackForReview(actor: Actor, studyId: number): Promise<ActionResult> {
  const result = await db().transaction(async (tx) => {
    const study = await lockStudy(tx, actor, studyId);
    if (!study || study.status !== "informed" || !study.doctorId) return fail(GONE);
    const doctor = await activeDoctor(tx, actor.clinicId, study.doctorId);
    if (!doctor) return fail("El médico que informó el estudio ya no está activo. Activarlo para solicitar la revisión.");
    await tx.update(studies).set({ status: "uninformed" }).where(eq(studies.id, studyId));
    await push(tx, doctor.userId, "info", "Revisión de informe solicitada", `Paciente: ${formatPatientName(study.patientName)}`);
    await audit(tx, actor, { action: "study.review", entity: "study", entityId: studyId, details: { doctorId: doctor.id } });
    return { ok: true as const, message: "Revisión solicitada.", data: doctor.id };
  });
  if (!result.ok) return result;
  await enqueueMail({ kind: "study-review", doctorId: result.data, studyId });
  return { ok: true, message: result.message };
}

export async function rejectStudy(actor: Actor, studyId: number, reason: string): Promise<ActionResult> {
  const message = reason.trim();
  if (message.length < 3) return fail("Indicar el motivo del rechazo.");
  return db().transaction(async (tx) => {
    const study = await lockStudy(tx, actor, studyId);
    if (!study || study.status !== "uninformed") return fail(GONE);
    await tx.insert(studyIncidences).values({ clinicId: actor.clinicId, studyId, userId: actor.userId, message: message.slice(0, 5000) });
    await tx.update(studies).set({ status: "rejected" }).where(eq(studies.id, studyId));
    const [clinic] = await tx.select({ userId: clinics.userId }).from(clinics).where(eq(clinics.id, actor.clinicId));
    await push(tx, clinic!.userId, "warning", "Estudio rechazado", `Paciente: ${formatPatientName(study.patientName)}. El motivo está en las incidencias del estudio.`);
    await audit(tx, actor, { action: "study.reject", entity: "study", entityId: studyId });
    return { ok: true, message: "Estudio rechazado." };
  });
}

/** Marca y encola. Devuelve los que quedaron en proceso; el borrado real lo hace el worker. */
export async function deleteStudies(actor: Actor, ids: number[]): Promise<ActionResult<number[]>> {
  if (!ids.length) return { ok: true, data: [] };
  const marked = await db().transaction(async (tx) => {
    const rows = await tx
      .select({ id: studies.id })
      .from(studies)
      .where(and(inArray(studies.id, ids), visibleTo(actor), isNull(studies.deletingAt)))
      .for("update");
    const found = rows.map((row) => row.id);
    if (found.length) {
      await tx.update(studies).set({ deletingAt: new Date() }).where(inArray(studies.id, found));
      await audit(tx, actor, ...found.map((id) => ({ action: "study.delete-request", entity: "study", entityId: id })));
    }
    return found;
  });
  const queued: number[] = [];
  for (const studyId of marked) {
    try {
      await enqueue("delete-study", { studyId, clinicId: actor.clinicId, userId: actor.userId });
      queued.push(studyId);
    } catch (error) {
      log.error("study.delete-queue", error, { studyId });
      await db().update(studies).set({ deletingAt: null }).where(eq(studies.id, studyId));
    }
  }
  if (marked.length && !queued.length) throw new Error("Cola no disponible");
  return { ok: true, data: queued };
}

export async function getDeletionState(actor: Actor, ids: number[]): Promise<{ deleting: boolean; remaining: number }> {
  if (!ids.length) return { deleting: false, remaining: 0 };
  const rows = await db().select({ deletingAt: studies.deletingAt }).from(studies).where(and(inArray(studies.id, ids), visibleTo(actor)));
  return { deleting: rows.some((row) => row.deletingAt !== null), remaining: rows.length };
}

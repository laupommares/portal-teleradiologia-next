import { and, asc, eq } from "drizzle-orm";

import { formatPatientName } from "@/lib/patient-name";
import { reportError } from "@/lib/report";
import { fail, type ActionResult } from "@/lib/result";
import type { ReportStudy } from "@/lib/types";

import { audit } from "../audit";
import { clinics, db, studies, studyIncidences, studyReports, users } from "../db";
import { sanitizeReport } from "../html";
import { enqueueMail } from "../queue";
import type { Actor } from "../session";
import { formatDateTime } from "../time";
import { findStudy, lockStudy } from "./access";
import { readHistory } from "./history";
import { push } from "./notifications";

const MAX_CONTENT = 500_000;
const CLOSED = "El estudio ya no admite cambios en el informe. Volver al listado para ver su estado.";
const SEX: Record<string, string> = { F: "Femenino", M: "Masculino", O: "Otro" };

/** Datos para redactar. Null si el estudio no está asignado al médico o ya no se puede editar. */
export async function getReportStudy(actor: Actor, id: number): Promise<ReportStudy | null> {
  const study = await findStudy(db(), actor, id);
  if (!study || study.status !== "uninformed" || study.deletingAt) return null;
  const [history, [report], incidences] = await Promise.all([
    readHistory(actor.clinicId, id),
    db().select({ content: studyReports.content }).from(studyReports).where(and(eq(studyReports.studyId, id), eq(studyReports.clinicId, actor.clinicId))),
    db()
      .select({ id: studyIncidences.id, message: studyIncidences.message, createdAt: studyIncidences.createdAt, firstName: users.firstName, lastName: users.lastName })
      .from(studyIncidences)
      .innerJoin(users, eq(users.id, studyIncidences.userId))
      .where(and(eq(studyIncidences.studyId, id), eq(studyIncidences.clinicId, actor.clinicId)))
      .orderBy(asc(studyIncidences.id)),
  ]);
  return {
    id,
    patientName: formatPatientName(study.patientName),
    birthDate: study.birthDate ? study.birthDate.split("-").reverse().join("/") : "-",
    sex: SEX[study.sex] ?? "-",
    history: history?.description || "Sin historia clínica",
    attachments: history?.attachments ?? [],
    incidences: incidences.map((item) => ({ id: item.id, userName: `${item.firstName} ${item.lastName}`, message: item.message, createdAt: formatDateTime(item.createdAt) })),
    content: report?.content ?? "",
    hasDraft: Boolean(report),
  };
}

async function save(actor: Actor, studyId: number, html: string, final: boolean): Promise<ActionResult> {
  const error = reportError(html);
  if (error) return fail({ content: error });
  if (html.length > MAX_CONTENT) return fail({ content: "El informe es demasiado extenso." });
  const content = sanitizeReport(html);
  // El saneador puede quitar contenido: el mínimo se comprueba sobre lo que se guarda.
  const stored = reportError(content);
  if (stored) return fail({ content: stored });

  return db().transaction(async (tx) => {
    const study = await lockStudy(tx, actor, studyId);
    if (!study || study.status !== "uninformed") return fail(CLOSED);
    await tx
      .insert(studyReports)
      .values({ studyId, clinicId: actor.clinicId, doctorId: actor.doctorId!, content })
      .onDuplicateKeyUpdate({ set: { content, doctorId: actor.doctorId! } });
    if (final) {
      await tx.update(studies).set({ status: "informed" }).where(eq(studies.id, studyId));
      const [clinic] = await tx.select({ userId: clinics.userId }).from(clinics).where(eq(clinics.id, actor.clinicId));
      const [doctor] = await tx.select({ firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, actor.userId));
      await push(tx, clinic!.userId, "info", "Estudio informado", `Informado por ${doctor!.firstName} ${doctor!.lastName}.`);
    }
    await audit(tx, actor, { action: final ? "report.finalize" : "report.draft", entity: "study", entityId: studyId });
    return { ok: true, message: final ? "Informe finalizado." : "Borrador guardado." };
  });
}

export const saveDraft = (actor: Actor, studyId: number, html: string) => save(actor, studyId, html, false);

export async function finalizeReport(actor: Actor, studyId: number, html: string): Promise<ActionResult> {
  const result = await save(actor, studyId, html, true);
  if (result.ok) await enqueueMail({ kind: "study-informed", studyId });
  return result;
}

/** Contenido para el PDF: el centro lo ve cuando está finalizado; el médico, también en borrador. */
export async function getReport(actor: Actor, studyId: number): Promise<{ patientName: string; content: string } | null> {
  const study = await findStudy(db(), actor, studyId);
  if (!study || (actor.role === "admin" && study.status !== "informed")) return null;
  const [report] = await db().select({ content: studyReports.content }).from(studyReports).where(and(eq(studyReports.studyId, studyId), eq(studyReports.clinicId, actor.clinicId)));
  if (!report) return null;
  await audit(db(), actor, { action: "report.view", entity: "study", entityId: studyId });
  return { patientName: formatPatientName(study.patientName), content: report.content };
}

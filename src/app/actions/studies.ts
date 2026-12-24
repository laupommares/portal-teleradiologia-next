"use server";

import { isId, parseId, runAction } from "@/server/guard";
import { history, incidences, studies, viewer } from "@/server/services";

const LATER = "Volver a intentarlo en unos minutos.";
const SUPPORT = "Volver a intentarlo; si el problema continúa, comunicarse con soporte.";

const ids = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter(isId))] : []);

export async function assignStudy(studyId: number, doctorId: number) {
  return runAction({ role: "admin", event: "study.assign", error: `No se pudo asignar el estudio. ${LATER}` }, (actor) => studies.assignStudy(actor, parseId(studyId), parseId(doctorId)));
}

export async function bulkAssignStudies(studyIds: number[], doctorId: number | null) {
  return runAction({ role: "admin", event: "study.bulk-assign", error: `No se pudieron asignar los estudios. ${SUPPORT}` }, (actor) =>
    studies.bulkAssignStudies(actor, ids(studyIds), isId(doctorId) ? doctorId : null),
  );
}

export async function sendBackForReview(studyId: number) {
  return runAction({ role: "admin", event: "study.review", error: `No se pudo solicitar la revisión. ${LATER}` }, (actor) => studies.sendBackForReview(actor, parseId(studyId)));
}

export async function deleteStudies(studyIds: number[]) {
  const list = ids(studyIds);
  const error = list.length === 1 ? "No se pudo eliminar el estudio." : "No se pudieron eliminar los estudios seleccionados.";
  return runAction({ role: "admin", event: "study.delete", error: `${error} ${SUPPORT}` }, (actor) => studies.deleteStudies(actor, list));
}

export async function getDeletionState(studyIds: number[]) {
  return runAction({ role: "admin", event: "study.deletion-state", error: LATER, refresh: false }, async (actor) => ({
    ok: true as const,
    data: await studies.getDeletionState(actor, ids(studyIds)),
  }));
}

export async function rejectStudy(studyId: number, reason: string) {
  return runAction({ role: "medico", event: "study.reject", error: `No se pudo rechazar el estudio. ${LATER}` }, (actor) => studies.rejectStudy(actor, parseId(studyId), String(reason ?? "")));
}

export async function openIncidences(studyId: number) {
  return runAction({ event: "incidence.open", error: `No se pudieron cargar las incidencias. ${LATER}`, refresh: false }, (actor) => incidences.openIncidences(actor, parseId(studyId)));
}

export async function postIncidence(studyId: number, message: string) {
  return runAction({ event: "incidence.post", error: `No se pudo enviar la incidencia. ${LATER}` }, (actor) => incidences.postIncidence(actor, parseId(studyId), String(message ?? "")));
}

export async function openHistory(studyId: number) {
  return runAction({ role: "admin", event: "history.open", error: `No se pudo cargar la historia clínica. ${LATER}`, refresh: false }, (actor) => history.openHistory(actor, parseId(studyId)));
}

export async function saveHistory(studyId: number, description: string, hasNewFiles: boolean) {
  return runAction({ role: "admin", event: "history.save", error: `No se pudo guardar la historia clínica. ${LATER}` }, (actor) =>
    history.saveHistory(actor, parseId(studyId), String(description ?? ""), hasNewFiles === true),
  );
}

export async function getViewerLink(studyId: number) {
  return runAction({ role: "medico", event: "viewer.open", error: "No se pudieron abrir las imágenes.", refresh: false }, (actor) => viewer.createViewerLink(actor, parseId(studyId)));
}

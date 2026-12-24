"use server";

import { parseId, runAction } from "@/server/guard";
import { reports } from "@/server/services";

export async function saveDraft(studyId: number, content: string) {
  return runAction({ role: "medico", event: "report.draft", error: "No se pudo guardar el borrador. Volver a intentarlo en unos minutos." }, (actor) =>
    reports.saveDraft(actor, parseId(studyId), String(content)),
  );
}

export async function finalizeReport(studyId: number, content: string) {
  return runAction({ role: "medico", event: "report.finalize", error: "No se pudo finalizar el informe. Volver a intentarlo en unos minutos.", refresh: false }, (actor) =>
    reports.finalizeReport(actor, parseId(studyId), String(content)),
  );
}

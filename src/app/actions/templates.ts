"use server";

import { parseId, runAction } from "@/server/guard";
import { templates } from "@/server/services";

export async function saveTemplate(input: { id: number | null; name: string; content: string }) {
  return runAction({ role: "admin", event: "template.save", error: "No se pudo guardar la plantilla. Volver a intentarlo en unos minutos." }, (actor) =>
    input.id === null ? templates.createTemplate(actor, input) : templates.updateTemplate(actor, parseId(input.id), input),
  );
}

export async function deleteTemplate(id: number) {
  return runAction({ role: "admin", event: "template.delete", error: "No se pudo eliminar la plantilla. Volver a intentarlo en unos minutos." }, (actor) =>
    templates.deleteTemplate(actor, parseId(id)),
  );
}

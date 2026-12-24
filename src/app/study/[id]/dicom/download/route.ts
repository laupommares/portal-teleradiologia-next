import { authorizeRoute, parseId } from "@/server/guard";
import { contentDisposition, fileResponse, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { downloads } from "@/server/services";

export async function GET(_request: Request, { params }: RouteContext<"/study/[id]/dicom/download">) {
  const actor = await authorizeRoute();
  if (actor instanceof Response) return actor;
  const studyId = parseId((await params).id);
  try {
    const result = await downloads.openStudyZip(actor, studyId);
    return "error" in result ? jsonError(result.error, 404) : fileResponse(result.body, "application/zip", contentDisposition("attachment", result.name));
  } catch (error) {
    log.error("study.zip", error, { studyId });
    return jsonError("No se pudo descargar el archivo ZIP.", 500);
  }
}

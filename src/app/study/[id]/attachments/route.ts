import { ATTACHMENT_MAX_BYTES, ATTACHMENT_SIZE_ERROR, ATTACHMENT_TYPE_ERROR, attachmentError, fileExtension } from "@/lib/upload";
import { authorizeRoute, parseId } from "@/server/guard";
import { decodeHeader, fromWeb, isSameOrigin, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { history } from "@/server/services";
import { guarded, matchesExtension, UploadRejected } from "@/server/upload-stream";

export async function POST(request: Request, { params }: RouteContext<"/study/[id]/attachments">) {
  if (!isSameOrigin(request)) return jsonError("Pedido no permitido.", 403);
  const actor = await authorizeRoute("admin");
  if (actor instanceof Response) return actor;
  const studyId = parseId((await params).id);
  const name = decodeHeader(request.headers.get("x-file-name"))?.split(/[\\/]/).pop()?.replace(/[\p{Cc}]/gu, "").trim().slice(-200);
  const body = fromWeb(request.body);
  if (!name || !body) return jsonError("No se recibió ningún archivo.", 400);
  const invalid = attachmentError(name, Number(request.headers.get("content-length") ?? 0));
  if (invalid) return jsonError(invalid, 400);
  if (!(await history.canAttach(actor, studyId))) return jsonError("No se encontró el estudio.", 404);
  try {
    const stream = guarded(body, {
      maxBytes: ATTACHMENT_MAX_BYTES,
      tooLarge: ATTACHMENT_SIZE_ERROR,
      empty: "El archivo está vacío.",
      check: (head) => (matchesExtension(fileExtension(name), head) ? null : ATTACHMENT_TYPE_ERROR),
    });
    const stored = await history.addAttachment(actor, studyId, name, stream, request.signal);
    return stored ? Response.json({ ok: true }, { status: 201 }) : jsonError("No se encontró el estudio.", 404);
  } catch (error) {
    if (error instanceof UploadRejected) return jsonError(error.message, 400);
    log.error("attachment.create", error, { studyId, userId: actor.userId });
    return jsonError("No se pudo guardar la historia clínica. Volver a intentarlo en unos minutos.", 500);
  }
}

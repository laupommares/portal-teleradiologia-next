import { ATTACHMENT_TYPES, fileExtension } from "@/lib/upload";
import { authorizeRoute, parseId } from "@/server/guard";
import { contentDisposition, fileResponse, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { history } from "@/server/services";
import { getStream } from "@/server/storage";

export async function GET(_request: Request, { params }: RouteContext<"/study/[id]/attachments/[attachmentId]">) {
  const actor = await authorizeRoute();
  if (actor instanceof Response) return actor;
  const { id, attachmentId } = await params;
  const file = await history.getAttachment(actor, parseId(id), parseId(attachmentId));
  if (!file) return jsonError("No se encontró el archivo.", 404);
  try {
    const { body, size } = await getStream(file.key);
    const type = ATTACHMENT_TYPES[fileExtension(file.name)] ?? "application/octet-stream";
    return fileResponse(body, type, contentDisposition(type === "application/zip" ? "attachment" : "inline", file.name), size);
  } catch (error) {
    log.error("attachment.read", error, { attachmentId });
    return jsonError("No se encontró el archivo.", 404);
  }
}

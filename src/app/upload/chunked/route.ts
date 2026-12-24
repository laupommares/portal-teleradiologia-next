import { isForbiddenFile } from "@/lib/upload";
import { authorizeRoute } from "@/server/guard";
import { decodeHeader, fromWeb, isSameOrigin, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { uploads } from "@/server/services";
import { guarded, UploadRejected } from "@/server/upload-stream";

const MAX_BYTES = 2 * 1024 ** 3;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Pedido no permitido.", 403);
  const actor = await authorizeRoute("admin");
  if (actor instanceof Response) return actor;
  const uuid = request.headers.get("x-batch-uid");
  const path = decodeHeader(request.headers.get("x-relative-path"));
  const body = fromWeb(request.body);
  if (!body || !path || !uploads.isBatchUid(uuid)) return jsonError("No se recibió ningún archivo.", 400);
  if (isForbiddenFile(path)) return jsonError("Tipo de archivo no permitido.", 400);
  const safePath = uploads.safeRelativePath(path);
  if (!safePath) return jsonError("La ruta del archivo no es válida.", 400);
  try {
    const stream = guarded(body, { maxBytes: MAX_BYTES, tooLarge: "Cada archivo puede pesar hasta 2 GB.", empty: "Hay un archivo vacío en la carpeta. Quitarlo y volver a subirla." });
    const result = await uploads.storeFile(actor, uuid, safePath, stream, request.signal);
    return result.ok ? Response.json({ ok: true }) : jsonError(result.errors.form!, 409);
  } catch (error) {
    if (error instanceof UploadRejected) return jsonError(error.message, 400);
    log.error("upload.file", error, { userId: actor.userId, batch: uuid });
    return jsonError("No se pudo subir el archivo. Volver a intentarlo.", 500);
  }
}

import { authorizeRoute } from "@/server/guard";
import { isSameOrigin, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { uploads } from "@/server/services";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Pedido no permitido.", 403);
  const actor = await authorizeRoute("admin");
  if (actor instanceof Response) return actor;
  const input = (await request.json().catch(() => null)) as { batchUid?: unknown } | null;
  if (!uploads.isBatchUid(input?.batchUid)) return jsonError("No se pudo guardar la carpeta. Volver a intentarlo.", 400);
  try {
    const result = await uploads.completeBatch(actor, input.batchUid);
    return result.ok ? Response.json({ ok: true }, { status: 201 }) : jsonError(result.errors.form!, 400);
  } catch (error) {
    log.error("upload.complete", error, { userId: actor.userId });
    return jsonError("No se pudo guardar la carpeta. Volver a intentarlo.", 500);
  }
}

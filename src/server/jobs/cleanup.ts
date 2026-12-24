import { and, eq, inArray, isNull, lt } from "drizzle-orm";

import { batches, db, sessions, userTokens } from "../db";
import { log } from "../log";
import { enqueue } from "../queue";
import * as storage from "../storage";

const FINAL = ["complete", "fail"] as const;

/**
 * Limpieza horaria. La referencia borraba temporales del disco; acá no se usan, así que se quitan
 * las subidas abandonadas, sesiones y enlaces vencidos, y se reintentan los avisos perdidos.
 */
export async function cleanup({ hours }: { hours: number }) {
  if (!Number.isInteger(hours) || hours < 1) throw new Error("La antigüedad mínima es de una hora.");
  const now = new Date();
  const cutoff = new Date(now.getTime() - hours * 3600_000);

  let folders = 0;
  for (const folder of await storage.uploadFolders()) {
    if (folder.latest >= cutoff) continue;
    const [batch] = await db().select({ status: batches.status }).from(batches).where(and(eq(batches.clinicId, folder.clinicId), eq(batches.uuid, folder.uuid)));
    if (batch && !FINAL.some((status) => status === batch.status)) continue;
    await storage.removePrefix(folder.prefix);
    folders++;
  }
  await db().delete(sessions).where(lt(sessions.expiresAt, now));
  await db().delete(userTokens).where(lt(userTokens.expiresAt, now));

  const lost = await db()
    .select({ id: batches.id })
    .from(batches)
    .where(and(inArray(batches.status, [...FINAL]), isNull(batches.notifiedAt), lt(batches.updatedAt, new Date(now.getTime() - 10 * 60_000))));
  for (const { id } of lost) await enqueue("finish-batch", { batchId: id });
  log.info("cleanup.done", { hours, folders, notices: lost.length });
  return folders;
}

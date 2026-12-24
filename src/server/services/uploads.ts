import type { Readable } from "node:stream";

import { and, eq } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";
import { fileExtension } from "@/lib/upload";

import { audit } from "../audit";
import { batches, db, isDuplicate } from "../db";
import { log } from "../log";
import { enqueue } from "../queue";
import type { Actor } from "../session";
import * as storage from "../storage";

const NOTHING = "No se pudo procesar ningún estudio. Verificar el formato de los archivos.";
export const isBatchUid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);

/** Ruta relativa segura dentro del lote, o null si intenta salir de la carpeta. */
export function safeRelativePath(value: string): string | null {
  const segments = value.replaceAll("\\", "/").split("/").filter(Boolean);
  if (!segments.length || segments.length > 30 || segments.some((segment) => segment === "." || segment === ".." || /\p{Cc}/u.test(segment))) return null;
  const path = segments.map((segment) => segment.normalize("NFC")).join("/");
  const named = fileExtension(segments.at(-1)!) === "dcm" ? path : `${path}.dcm`;
  return Buffer.byteLength(named) <= 800 ? named : null;
}

async function findBatch(actor: Actor, uuid: string) {
  const [batch] = await db().select({ id: batches.id }).from(batches).where(and(eq(batches.clinicId, actor.clinicId), eq(batches.uuid, uuid)));
  return batch ?? null;
}

export async function storeFile(actor: Actor, uuid: string, path: string, body: Readable, signal?: AbortSignal): Promise<ActionResult> {
  if (await findBatch(actor, uuid)) return fail("El lote ya se cerró. Volver a subir la carpeta.");
  await storage.putStream(storage.paths.batch(actor.clinicId, uuid) + path, body, "application/dicom", signal);
  return { ok: true };
}

/** Repetir el cierre del mismo lote no lo procesa dos veces. */
export async function completeBatch(actor: Actor, uuid: string): Promise<ActionResult> {
  const prefix = storage.paths.batch(actor.clinicId, uuid);
  if (await findBatch(actor, uuid)) return { ok: true };
  const [first] = await storage.list(prefix, 1);
  if (!first) return fail(NOTHING);
  const parts = first.slice(prefix.length).split("/");
  const name = (parts.length > 1 ? parts[0]! : `Lote ${uuid}`).slice(0, 255);
  let batchId: number;
  try {
    batchId = await db().transaction(async (tx) => {
      const [row] = await tx.insert(batches).values({ clinicId: actor.clinicId, userId: actor.userId, uuid, name }).$returningId();
      await audit(tx, actor, { action: "batch.create", entity: "batch", entityId: row!.id });
      return row!.id;
    });
  } catch (error) {
    if (isDuplicate(error)) return { ok: true };
    throw error;
  }
  try {
    await enqueue("ingest-batch", { batchId }, { jobId: `ingest-${batchId}` });
  } catch (error) {
    log.error("batch.queue", error, { batchId });
    await db().delete(batches).where(eq(batches.id, batchId));
    return fail("No se pudo guardar la carpeta. Volver a intentarlo.");
  }
  return { ok: true };
}

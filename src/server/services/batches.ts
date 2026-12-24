import { and, between, desc, eq, inArray } from "drizzle-orm";

import type { Batch, BatchPeriod } from "@/lib/types";

import { batches, batchFiles, db } from "../db";
import type { Actor } from "../session";
import { formatShortDateTime, periodRange } from "../time";

export async function listBatches(actor: Actor, period: BatchPeriod): Promise<Batch[]> {
  const [from, to] = periodRange(period);
  const rows = await db()
    .select()
    .from(batches)
    .where(and(eq(batches.clinicId, actor.clinicId), between(batches.createdAt, from, to)))
    .orderBy(desc(batches.id));
  if (!rows.length) return [];
  const files = await db()
    .select()
    .from(batchFiles)
    .where(and(eq(batchFiles.clinicId, actor.clinicId), inArray(batchFiles.batchId, rows.map((row) => row.id))))
    .orderBy(desc(batchFiles.id));
  return rows.map((row) => ({
    id: row.id,
    uuid: row.uuid,
    name: row.name,
    status: row.status,
    files: row.files,
    error: row.errorMessage,
    createdAt: formatShortDateTime(row.createdAt),
    items: files
      .filter((file) => file.batchId === row.id)
      .map((file) => ({
        id: file.id,
        fileName: file.fileName,
        createdAt: formatShortDateTime(file.createdAt),
        patientName: file.patientName,
        patientId: file.patientId,
        status: file.status,
        error: file.errorMessage,
      })),
  }));
}

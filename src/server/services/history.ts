import { randomUUID } from "node:crypto";
import type { Readable } from "node:stream";

import { and, asc, eq } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";
import type { Attachment, ClinicHistory } from "@/lib/types";
import { ATTACHMENT_TYPES, fileExtension } from "@/lib/upload";

import { audit } from "../audit";
import { db, studyAttachments, studyHistories, type Tx } from "../db";
import type { Actor } from "../session";
import * as storage from "../storage";
import { findStudy, lockStudy } from "./access";

const NOT_FOUND = "No se encontró el estudio.";
const MAX_DESCRIPTION = 20_000;

export async function readHistory(clinicId: number, studyId: number): Promise<ClinicHistory | null> {
  const [row] = await db().select().from(studyHistories).where(and(eq(studyHistories.studyId, studyId), eq(studyHistories.clinicId, clinicId)));
  if (!row) return null;
  const attachments: Attachment[] = await db()
    .select({ id: studyAttachments.id, name: studyAttachments.name })
    .from(studyAttachments)
    .where(and(eq(studyAttachments.historyId, row.id), eq(studyAttachments.clinicId, clinicId)))
    .orderBy(asc(studyAttachments.id));
  return { description: row.description, attachments };
}

export async function openHistory(actor: Actor, studyId: number): Promise<ActionResult<ClinicHistory>> {
  if (!(await findStudy(db(), actor, studyId))) return fail(NOT_FOUND);
  return { ok: true, data: (await readHistory(actor.clinicId, studyId)) ?? { description: "", attachments: [] } };
}

async function ensureHistory(tx: Tx, clinicId: number, studyId: number): Promise<number> {
  const [row] = await tx.select({ id: studyHistories.id }).from(studyHistories).where(and(eq(studyHistories.studyId, studyId), eq(studyHistories.clinicId, clinicId)));
  if (row) return row.id;
  const [created] = await tx.insert(studyHistories).values({ clinicId, studyId, description: "" }).$returningId();
  return created!.id;
}

export async function saveHistory(actor: Actor, studyId: number, description: string, hasNewFiles: boolean): Promise<ActionResult> {
  if (!description.trim() && !hasNewFiles) return fail("Agregar una descripción o al menos un archivo.");
  if (description.length > MAX_DESCRIPTION) return fail("La descripción no puede superar los 20.000 caracteres.");
  return db().transaction(async (tx) => {
    if (!(await lockStudy(tx, actor, studyId))) return fail(NOT_FOUND);
    const id = await ensureHistory(tx, actor.clinicId, studyId);
    await tx.update(studyHistories).set({ description }).where(eq(studyHistories.id, id));
    await audit(tx, actor, { action: "history.save", entity: "study", entityId: studyId });
    return { ok: true, message: "Historia clínica guardada." };
  });
}

export const canAttach = async (actor: Actor, studyId: number) => {
  const study = actor.role === "admin" ? await findStudy(db(), actor, studyId) : null;
  return Boolean(study && !study.deletingAt);
};

/** Cada archivo se guarda con una clave propia: dos con el mismo nombre no se pisan. */
export async function addAttachment(actor: Actor, studyId: number, name: string, body: Readable, signal?: AbortSignal): Promise<boolean> {
  const extension = fileExtension(name);
  const key = `${storage.paths.attachments(actor.clinicId, studyId)}${randomUUID()}.${extension}`;
  try {
    await storage.putStream(key, body, ATTACHMENT_TYPES[extension]!, signal);
    const stored = await db().transaction(async (tx) => {
      if (!(await lockStudy(tx, actor, studyId))) return false;
      const historyId = await ensureHistory(tx, actor.clinicId, studyId);
      const [row] = await tx.insert(studyAttachments).values({ clinicId: actor.clinicId, historyId, name, filePath: key }).$returningId();
      await audit(tx, actor, { action: "attachment.create", entity: "attachment", entityId: row!.id, details: { studyId } });
      return true;
    });
    if (!stored) await storage.remove(key);
    return stored;
  } catch (error) {
    await storage.remove(key).catch(() => undefined);
    throw error;
  }
}

export async function getAttachment(actor: Actor, studyId: number, attachmentId: number): Promise<{ name: string; key: string } | null> {
  if (!(await findStudy(db(), actor, studyId))) return null;
  const [row] = await db()
    .select({ name: studyAttachments.name, key: studyAttachments.filePath })
    .from(studyAttachments)
    .innerJoin(studyHistories, eq(studyHistories.id, studyAttachments.historyId))
    .where(and(eq(studyAttachments.id, attachmentId), eq(studyAttachments.clinicId, actor.clinicId), eq(studyHistories.studyId, studyId)));
  if (row) await audit(db(), actor, { action: "attachment.view", entity: "attachment", entityId: attachmentId, details: { studyId } });
  return row ?? null;
}

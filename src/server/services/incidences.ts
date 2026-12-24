import { and, asc, eq, exists, isNull } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";
import type { Incidence } from "@/lib/types";

import { audit } from "../audit";
import { db, studyIncidences, users } from "../db";
import type { Actor } from "../session";
import { dayLabel, formatTime, local, seenLabel } from "../time";
import { findStudy, lockStudy } from "./access";

const COLORS = 6;
export const MAX_MESSAGE = 5000;
const NOT_FOUND = "No se encontró el estudio.";

async function list(actor: Actor, studyId: number): Promise<Incidence[]> {
  const rows = await db()
    .select({ id: studyIncidences.id, message: studyIncidences.message, readAt: studyIncidences.readAt, createdAt: studyIncidences.createdAt, userId: users.id, firstName: users.firstName, lastName: users.lastName })
    .from(studyIncidences)
    .innerJoin(users, eq(users.id, studyIncidences.userId))
    .where(and(eq(studyIncidences.studyId, studyId), eq(studyIncidences.clinicId, actor.clinicId)))
    .orderBy(asc(studyIncidences.id));
  let previous = "";
  return rows.map((row) => {
    const day = local(row.createdAt).toISODate()!;
    const isMe = row.userId === actor.userId;
    const item = {
      id: row.id,
      userName: `${row.firstName} ${row.lastName}`,
      message: row.message,
      dayLabel: day !== previous ? dayLabel(row.createdAt) : null,
      time: formatTime(row.createdAt),
      color: row.userId % COLORS,
      isMe,
      isSeen: row.readAt !== null,
      seenLabel: isMe ? seenLabel(row.readAt) : null,
    };
    previous = day;
    return item;
  });
}

/** Al abrir la conversación quedan leídos los mensajes de la otra parte. */
export async function openIncidences(actor: Actor, studyId: number): Promise<ActionResult<Incidence[]>> {
  if (!(await findStudy(db(), actor, studyId))) return fail(NOT_FOUND);
  const author = db().select({ id: users.id }).from(users).where(and(eq(users.id, studyIncidences.userId), eq(users.role, actor.role === "admin" ? "medico" : "admin")));
  await db()
    .update(studyIncidences)
    .set({ readAt: new Date() })
    .where(and(eq(studyIncidences.studyId, studyId), eq(studyIncidences.clinicId, actor.clinicId), isNull(studyIncidences.readAt), exists(author)));
  return { ok: true, data: await list(actor, studyId) };
}

export async function postIncidence(actor: Actor, studyId: number, text: string): Promise<ActionResult<Incidence[]>> {
  const message = text.trim();
  if (!message) return fail("El mensaje es obligatorio.");
  if (message.length > MAX_MESSAGE) return fail(`El mensaje no puede superar los ${MAX_MESSAGE} caracteres.`);
  const stored = await db().transaction(async (tx) => {
    if (!(await lockStudy(tx, actor, studyId))) return false;
    await tx.insert(studyIncidences).values({ clinicId: actor.clinicId, studyId, userId: actor.userId, message });
    await audit(tx, actor, { action: "incidence.create", entity: "study", entityId: studyId });
    return true;
  });
  return stored ? { ok: true, data: await list(actor, studyId) } : fail(NOT_FOUND);
}

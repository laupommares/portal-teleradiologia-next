import { and, eq, isNull } from "drizzle-orm";

import { studies, type Executor, type Tx } from "../db";
import type { Actor } from "../session";

/** Estudios que la persona puede ver: los de su empresa y, si es médico, solo los que tiene asignados. */
export const visibleTo = (actor: Actor) => and(eq(studies.clinicId, actor.clinicId), actor.role === "medico" ? eq(studies.doctorId, actor.doctorId!) : undefined);

export async function findStudy(db: Executor, actor: Actor, id: number) {
  const [study] = await db.select().from(studies).where(and(eq(studies.id, id), visibleTo(actor)));
  return study ?? null;
}

/** Bloquea la fila para modificarla. Un estudio en eliminación ya no admite cambios. */
export async function lockStudy(tx: Tx, actor: Actor, id: number) {
  const [study] = await tx
    .select()
    .from(studies)
    .where(and(eq(studies.id, id), visibleTo(actor), isNull(studies.deletingAt)))
    .for("update");
  return study ?? null;
}

import { and, count, eq } from "drizzle-orm";

import type { DashboardStats } from "@/lib/types";

import { db, studies, studyDeletions } from "../db";
import type { Actor } from "../session";

export async function getStats(actor: Actor): Promise<DashboardStats> {
  const own = actor.role === "medico" ? actor.doctorId! : null;
  const [rows, [deleted]] = await Promise.all([
    db()
      .select({ status: studies.status, total: count() })
      .from(studies)
      .where(and(eq(studies.clinicId, actor.clinicId), own ? eq(studies.doctorId, own) : undefined))
      .groupBy(studies.status),
    db()
      .select({ total: count() })
      .from(studyDeletions)
      .where(and(eq(studyDeletions.clinicId, actor.clinicId), own ? eq(studyDeletions.doctorId, own) : undefined)),
  ]);
  const by = (status: string) => rows.find((row) => row.status === status)?.total ?? 0;
  const [unassigned, uninformed, informed, rejected] = [by("unassigned"), by("uninformed"), by("informed"), by("rejected")];
  const total = own ? uninformed + informed + rejected : rows.reduce((sum, row) => sum + row.total, 0);
  return { unassigned, uninformed, informed, rejected, total, historicTotal: total + (deleted?.total ?? 0) };
}

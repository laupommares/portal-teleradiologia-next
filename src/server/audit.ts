import { auditLogs, type Executor } from "./db";
import type { Actor } from "./session";

type Who = Pick<Actor, "userId" | "clinicId"> | { userId: number | null; clinicId: number | null };
type Entry = { action: string; entity?: string; entityId?: number; details?: Record<string, string | number | boolean | null> };

/** Se escribe en la misma transacción que el cambio. `details` admite solo identificadores y estados. */
export async function audit(tx: Executor, who: Who, ...entries: Entry[]) {
  if (!entries.length) return;
  await tx.insert(auditLogs).values(entries.map((entry) => ({ clinicId: who.clinicId, userId: who.userId, ...entry })));
}

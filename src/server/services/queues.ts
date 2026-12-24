import { eq } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";

import { audit } from "../audit";
import { db, users } from "../db";
import { env } from "../env";
import { QUEUES, queue, type QueueName } from "../queue";
import type { Actor } from "../session";
import { formatDateTime } from "../time";

export type FailedJob = { queue: QueueName; id: string; name: string; reason: string; attempts: number; failedAt: string };
export type QueueSummary = { name: QueueName; waiting: number; active: number; delayed: number; completed: number; failed: number };

/** Equivale al panel de Horizon: lo ven solo los correos de OPERATOR_EMAILS. */
export async function isOperator(actor: Actor): Promise<boolean> {
  const [user] = await db().select({ email: users.email }).from(users).where(eq(users.id, actor.userId));
  return Boolean(user && env().OPERATOR_EMAILS.includes(user.email));
}

export async function getQueues(): Promise<{ queues: QueueSummary[]; failed: FailedJob[] }> {
  const queues = await Promise.all(
    QUEUES.map(async (name) => {
      const counts = await queue(name).getJobCounts("waiting", "active", "delayed", "completed", "failed");
      return { name, waiting: counts.waiting ?? 0, active: counts.active ?? 0, delayed: counts.delayed ?? 0, completed: counts.completed ?? 0, failed: counts.failed ?? 0 };
    }),
  );
  const failed = await Promise.all(
    QUEUES.map(async (name) =>
      (await queue(name).getFailed(0, 49)).map((job) => ({
        queue: name,
        id: job.id ?? "",
        name: job.name,
        reason: job.failedReason ?? "",
        attempts: job.attemptsMade,
        failedAt: job.finishedOn ? formatDateTime(new Date(job.finishedOn)) : "-",
      })),
    ),
  );
  return { queues, failed: failed.flat() };
}

/** Solo correos: el resto de los trabajos ya dejó su resultado guardado y se repite desde la pantalla. */
export async function retryJob(actor: Actor, id: string): Promise<ActionResult> {
  if (!(await isOperator(actor))) return fail("No se cuenta con permiso para esta acción.");
  const job = await queue("emails").getJob(id);
  if (!job || !(await job.isFailed())) return fail("El trabajo ya no está disponible.");
  await job.retry();
  await audit(db(), actor, { action: "queue.retry", details: { job: job.name } });
  return { ok: true, message: "Trabajo reenviado a la cola." };
}

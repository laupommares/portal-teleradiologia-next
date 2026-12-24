import { Queue, type JobsOptions } from "bullmq";

import { env } from "./env";
import { log } from "./log";

/** Los trabajos llevan solo identificadores internos: la cola no guarda datos de pacientes ni correos. */
export type MailJob =
  | { kind: "reset-password"; userId: number }
  | { kind: "new-account"; userId: number }
  | { kind: "study-assigned"; doctorId: number; studyIds: number[] }
  | { kind: "study-review"; doctorId: number; studyId: number }
  | { kind: "study-informed"; studyId: number };

export type JobMap = {
  "send-email": MailJob;
  "ingest-batch": { batchId: number };
  "store-patient": { batchId: number; fileId: number };
  "finish-batch": { batchId: number };
  "delete-study": { studyId: number; clinicId: number; userId: number };
  cleanup: { hours: number };
};
export type JobName = keyof JobMap;

export const QUEUES = ["default", "uploads", "emails"] as const;
export type QueueName = (typeof QUEUES)[number];

export const QUEUE_PREFIX = "portal";

const KEEP: JobsOptions = { removeOnComplete: { age: 3600, count: 1000 }, removeOnFail: { age: 7 * 24 * 3600 } };
const UPLOAD: JobsOptions = { ...KEEP, attempts: 5, backoff: { type: "fixed", delay: 10_000 } };

export const JOBS: Record<JobName, { queue: QueueName; options: JobsOptions }> = {
  "send-email": { queue: "emails", options: { ...KEEP, attempts: 5, backoff: { type: "exponential", delay: 5000 } } },
  "ingest-batch": { queue: "uploads", options: UPLOAD },
  "store-patient": { queue: "uploads", options: UPLOAD },
  "finish-batch": { queue: "uploads", options: UPLOAD },
  "delete-study": { queue: "default", options: { ...KEEP, attempts: 3, backoff: { type: "custom" } } },
  cleanup: { queue: "default", options: { ...KEEP, attempts: 1 } },
};

const store = globalThis as unknown as { portalQueues?: Map<QueueName, Queue> };

export function queue(name: QueueName): Queue {
  const queues = (store.portalQueues ??= new Map());
  let instance = queues.get(name);
  if (!instance) {
    instance = new Queue(name, { prefix: QUEUE_PREFIX, connection: { url: env().REDIS_URL, maxRetriesPerRequest: 2, connectTimeout: 5000 } });
    instance.on("error", () => undefined);
    queues.set(name, instance);
  }
  return instance;
}

export async function enqueue<N extends JobName>(name: N, data: JobMap[N], extra: JobsOptions = {}) {
  const { queue: queueName, options } = JOBS[name];
  await queue(queueName).add(name, data, { ...options, ...extra });
}

/** Para avisos posteriores a un cambio ya guardado: si la cola falla, el cambio sigue siendo válido. */
export async function enqueueMail(data: MailJob) {
  await enqueue("send-email", data).catch((error) => log.error("queue.mail", error, { kind: data.kind }));
}

export async function closeQueues() {
  await Promise.all([...(store.portalQueues?.values() ?? [])].map((item) => item.close()));
  store.portalQueues = undefined;
}

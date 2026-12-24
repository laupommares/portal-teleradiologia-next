import { UnrecoverableError, Worker, type Job } from "bullmq";

import { env } from "../env";
import { errorFields, log } from "../log";
import { composeMail } from "../mail/compose";
import { sendMail } from "../mail/send";
import { QUEUE_PREFIX, QUEUES, type JobMap, type JobName, type QueueName } from "../queue";
import { cleanup } from "./cleanup";
import { deleteStudy, deleteStudyFailed } from "./delete-study";
import { finishBatch, ingestBatch, ingestFailed, PermanentFailure, storePatient, storePatientFailed } from "./upload";

type Handler<N extends JobName> = { run: (data: JobMap[N]) => Promise<unknown>; failed?: (data: JobMap[N], error: Error) => Promise<void> };

const HANDLERS: { [N in JobName]: Handler<N> } = {
  "send-email": {
    run: async (data) => {
      const mail = await composeMail(data);
      if (mail) await sendMail(mail);
    },
  },
  "ingest-batch": { run: ingestBatch, failed: ingestFailed },
  "store-patient": { run: storePatient, failed: storePatientFailed },
  "finish-batch": { run: finishBatch },
  "delete-study": { run: deleteStudy, failed: deleteStudyFailed },
  cleanup: { run: cleanup },
};

const CONCURRENCY: Record<QueueName, number> = { default: 3, uploads: 3, emails: 5 };
const DELETE_BACKOFF = [10_000, 30_000];

async function process(job: Job) {
  const handler = HANDLERS[job.name as JobName] as Handler<JobName>;
  const last = (error: Error) => error instanceof PermanentFailure || job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
  const started = Date.now();
  try {
    await handler.run(job.data);
    log.info("job.done", { job: job.name, id: job.id, ms: Date.now() - started });
  } catch (cause) {
    const error = cause instanceof Error ? cause : new Error("Error desconocido");
    log.error("job.failed", error, { job: job.name, id: job.id, attempt: job.attemptsMade + 1 });
    if (last(error)) await handler.failed?.(job.data, error);
    // BullMQ guarda el mensaje: se reemplaza por uno sin datos, porque los errores de SQL incluyen valores.
    const { error: name, code } = errorFields(error);
    const message = [name, code].filter(Boolean).join(" ");
    const safe = error instanceof PermanentFailure ? new UnrecoverableError(message) : new Error(message);
    safe.stack = message;
    throw safe;
  }
}

export function startWorkers(): Worker[] {
  return QUEUES.map((name) => {
    const worker = new Worker(name, process, {
      prefix: QUEUE_PREFIX,
      connection: { url: env().REDIS_URL, maxRetriesPerRequest: null },
      concurrency: CONCURRENCY[name],
      lockDuration: 60_000,
      settings: { backoffStrategy: (attempt) => DELETE_BACKOFF[attempt - 1] ?? DELETE_BACKOFF.at(-1)! },
    });
    worker.on("error", (error) => log.error("worker.error", error, { queue: name }));
    // Proceso caído a mitad de un trabajo: no pasa por el catch de arriba.
    worker.on("failed", (job, error) => {
      if (job && error.message.includes("stalled")) void HANDLERS[job.name as JobName].failed?.(job.data as never, error).catch((failure) => log.error("job.failed-hook", failure));
    });
    return worker;
  });
}

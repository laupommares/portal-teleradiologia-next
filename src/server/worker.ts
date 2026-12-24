import { closeDb } from "./db";
import { env } from "./env";
import { startWorkers } from "./jobs";
import { log } from "./log";
import { closeQueues, JOBS, queue } from "./queue";
import { closeRedis } from "./redis";
import { ensureBucket } from "./storage";

async function main() {
  env();
  await ensureBucket();
  await queue(JOBS.cleanup.queue).upsertJobScheduler("cleanup-hourly", { pattern: "0 * * * *" }, { name: "cleanup", data: { hours: 2 }, opts: JOBS.cleanup.options });
  const workers = startWorkers();
  log.info("worker.ready");

  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    await Promise.all(workers.map((worker) => worker.close()));
    await closeQueues();
    await closeRedis();
    await closeDb();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

main().catch((error) => {
  log.error("worker.start", error);
  process.exit(1);
});

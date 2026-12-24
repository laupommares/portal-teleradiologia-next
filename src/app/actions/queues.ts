"use server";

import { runAction } from "@/server/guard";
import { queues } from "@/server/services";

export async function retryJob(id: string) {
  return runAction({ event: "queue.retry", error: "No se pudo reintentar el trabajo. Volver a intentarlo." }, (actor) => queues.retryJob(actor, String(id)));
}

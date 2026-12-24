import { Redis } from "ioredis";

import { env } from "./env";

const store = globalThis as unknown as { portalRedis?: Redis };

/** Conexión de la web: falla rápido si Redis no responde, en vez de dejar el pedido colgado. */
export function redis(): Redis {
  if (!store.portalRedis) {
    store.portalRedis = new Redis(env().REDIS_URL, { maxRetriesPerRequest: 2, connectTimeout: 5000 });
    store.portalRedis.on("error", () => undefined);
  }
  return store.portalRedis;
}

export async function closeRedis() {
  store.portalRedis?.disconnect();
  store.portalRedis = undefined;
}

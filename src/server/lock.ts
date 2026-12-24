import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

import { sha256 } from "./rate-limit";
import { redis } from "./redis";

const TTL_MS = 60_000;
const RELEASE = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0";

/** Serializa el trabajo sobre los mismos pacientes y estudios entre todos los procesos. */
export async function withLocks<T>(names: string[], run: () => Promise<T>, waitMs = 10 * 60_000): Promise<T> {
  const owner = randomUUID();
  // Orden fijo para que dos trabajos no se esperen mutuamente.
  const keys = [...new Set(names)].sort().map((name) => `lock:${sha256(name)}`);
  const held: string[] = [];
  const deadline = Date.now() + waitMs;
  const renew = setInterval(() => held.forEach((key) => void redis().pexpire(key, TTL_MS).catch(() => undefined)), TTL_MS / 3);
  try {
    for (const key of keys) {
      while ((await redis().set(key, owner, "PX", TTL_MS, "NX")) !== "OK") {
        if (Date.now() > deadline) throw new Error("Bloqueo no disponible");
        await sleep(500);
      }
      held.push(key);
    }
    return await run();
  } finally {
    clearInterval(renew);
    await Promise.all(held.map((key) => redis().eval(RELEASE, 1, key, owner).catch(() => undefined)));
  }
}

export const patientLock = (clinicId: number, patientId: string) => `patient:${clinicId}:${patientId}`;
export const studyLock = (instanceUid: string) => `study:${instanceUid}`;

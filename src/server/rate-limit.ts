import { createHash } from "node:crypto";

import { redis } from "./redis";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Cuenta un intento. Devuelve false cuando se supera el límite dentro de la ventana. */
export async function allow(scope: string, id: string, limit: number, seconds: number): Promise<boolean> {
  const key = `rate:${scope}:${sha256(id)}`;
  const result = await redis().multi().incr(key).expire(key, seconds, "NX").exec();
  return Number(result?.[0]?.[1] ?? 0) <= limit;
}

export async function resetLimit(scope: string, id: string) {
  await redis().del(`rate:${scope}:${sha256(id)}`);
}

import { spawn, spawnSync } from "node:child_process";

import { Redis } from "ioredis";
import { createConnection } from "mysql2/promise";

/** Base nueva con datos ficticios y worker propio, que termina junto con el servidor. */
async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/portal_e2e") throw new Error("Las pruebas solo corren contra la base local portal_e2e");
  url.pathname = "/";
  const connection = await createConnection(url.toString());
  await connection.query("DROP DATABASE IF EXISTS portal_e2e");
  await connection.query("CREATE DATABASE portal_e2e");
  await connection.end();
  const redis = new Redis(process.env.REDIS_URL!);
  await redis.flushdb();
  redis.disconnect();
  for (const script of ["migrate", "seed"]) {
    if (spawnSync("npx", ["tsx", `src/server/db/${script}.ts`], { stdio: "inherit" }).status) throw new Error(`Falló ${script}`);
  }
  spawn(process.execPath, ["--import", "tsx", "tests/support/e2e-worker.ts"], { stdio: "ignore", detached: true }).unref();
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});

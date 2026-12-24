import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2";

import { env } from "../env";
import * as schema from "./schema";

export * from "./schema";

type Database = MySql2Database<typeof schema>;
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Executor = Database | Tx;

const store = globalThis as unknown as { portalPool?: mysql.Pool; portalDb?: Database };

export function db(): Database {
  if (!store.portalDb) {
    const pool = mysql.createPool({ uri: env().DATABASE_URL, connectionLimit: 10, timezone: "Z", charset: "utf8mb4" });
    // Las fechas TIMESTAMP se leen y escriben en UTC; la zona horaria se aplica al mostrar.
    pool.on("connection", (connection) => connection.query("SET time_zone = '+00:00'"));
    store.portalPool = pool;
    store.portalDb = drizzle(pool, { schema, mode: "default" });
  }
  return store.portalDb;
}

export async function closeDb() {
  await store.portalPool?.promise().end();
  store.portalPool = store.portalDb = undefined;
}

/** Drizzle envuelve el error de MySQL en `cause`. */
export function isDuplicate(error: unknown): boolean {
  const codes = [error, (error as { cause?: unknown })?.cause].map((item) => (item as { code?: string } | undefined)?.code);
  return codes.includes("ER_DUP_ENTRY");
}

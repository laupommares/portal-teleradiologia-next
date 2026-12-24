import type { TestProject } from "vitest/node";
import { createConnection } from "mysql2/promise";
import { Redis } from "ioredis";

/** Base, Redis y almacenamiento propios de las pruebas: nunca toca los datos de desarrollo. */
export default async function setup(project: TestProject) {
  Object.assign(process.env, project.config.env);
  const url = new URL(process.env.DATABASE_URL!);
  const name = url.pathname.slice(1);
  if (url.hostname !== "127.0.0.1" || name !== "portal_test") throw new Error("Las pruebas solo corren contra la base local portal_test");
  url.pathname = "/";
  const connection = await createConnection(url.toString());
  await connection.query("DROP DATABASE IF EXISTS portal_test");
  await connection.query("CREATE DATABASE portal_test");
  await connection.end();
  const redis = new Redis(process.env.REDIS_URL!);
  await redis.flushdb();
  redis.disconnect();

  const { closeDb, db } = await import("../../src/server/db");
  const { migrate } = await import("drizzle-orm/mysql2/migrator");
  await migrate(db(), { migrationsFolder: "drizzle" });
  await closeDb();
  const { ensureBucket } = await import("../../src/server/storage");
  await ensureBucket();
}

import { sql } from "drizzle-orm";

import { db } from "@/server/db";
import { redis } from "@/server/redis";

export async function GET() {
  const [database, cache] = await Promise.allSettled([db().execute(sql`select 1`), redis().ping()]);
  const ok = database.status === "fulfilled" && cache.status === "fulfilled";
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}

import { randomBytes } from "node:crypto";

import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";

import type { Role } from "@/lib/types";

import { clinics, db, doctors, sessions, users } from "./db";
import { env } from "./env";
import { sha256 } from "./rate-limit";

/** Quién hace el pedido. Sale siempre de la sesión: nunca se arma con datos del cliente. */
export type Actor = { userId: number; role: Role; clinicId: number; doctorId: number | null };

const COOKIE = "session";
const IDLE_MS = 120 * 60_000;
const REMEMBER_MS = 30 * 24 * 3600_000;
const TOUCH_MS = 60_000;

export async function currentSessionId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? sha256(token) : null;
}

/** Empresa y rol del usuario, o null si la cuenta o la empresa están desactivadas. */
export async function loadActor(userId: number): Promise<Actor | null> {
  const [user] = await db().select({ role: users.role }).from(users).where(eq(users.id, userId));
  if (user?.role === "admin") {
    const [clinic] = await db().select({ id: clinics.id }).from(clinics).where(and(eq(clinics.userId, userId), eq(clinics.isActive, true)));
    return clinic ? { userId, role: "admin", clinicId: clinic.id, doctorId: null } : null;
  }
  if (user?.role === "medico") {
    const [doctor] = await db()
      .select({ id: doctors.id, clinicId: doctors.clinicId })
      .from(doctors)
      .innerJoin(clinics, and(eq(clinics.id, doctors.clinicId), eq(clinics.isActive, true)))
      .where(and(eq(doctors.userId, userId), eq(doctors.isActive, true)));
    return doctor ? { userId, role: "medico", clinicId: doctor.clinicId, doctorId: doctor.id } : null;
  }
  return null;
}

export const getActor = cache(async (): Promise<Actor | null> => {
  const id = await currentSessionId();
  if (!id) return null;
  const now = new Date();
  const [session] = await db().select().from(sessions).where(and(eq(sessions.id, id), gt(sessions.expiresAt, now)));
  if (!session) return null;
  if (now.getTime() - session.lastActivity.getTime() > TOUCH_MS) {
    await db()
      .update(sessions)
      .set({ lastActivity: now, ...(session.remember ? {} : { expiresAt: new Date(now.getTime() + IDLE_MS) }) })
      .where(eq(sessions.id, id));
  }
  return loadActor(session.userId);
});

export async function startSession(userId: number, remember: boolean) {
  const jar = await cookies();
  const previous = await currentSessionId();
  if (previous) await db().delete(sessions).where(eq(sessions.id, previous));
  const now = new Date();
  await db().delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, now)));
  const token = randomBytes(32).toString("base64url");
  const ttl = remember ? REMEMBER_MS : IDLE_MS;
  await db().insert(sessions).values({ id: sha256(token), userId, remember, lastActivity: now, expiresAt: new Date(now.getTime() + ttl) });
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: env().APP_URL.startsWith("https://"),
    ...(remember ? { maxAge: REMEMBER_MS / 1000 } : {}),
  });
}

export async function endSession() {
  const id = await currentSessionId();
  if (id) await db().delete(sessions).where(eq(sessions.id, id));
  (await cookies()).delete(COOKIE);
}

/** El encabezado solo vale si lo escribe un proxy propio; el último valor es el que agrega ese proxy. */
export async function clientIp(): Promise<string> {
  if (!env().TRUST_PROXY) return "directo";
  return (await headers()).get("x-forwarded-for")?.split(",").pop()?.trim() || "desconocida";
}

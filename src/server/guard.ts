import { refresh } from "next/cache";
import { notFound, redirect, unstable_rethrow } from "next/navigation";

import { fail, type ActionResult } from "@/lib/result";
import type { Role } from "@/lib/types";

import { log } from "./log";
import { getActor, type Actor } from "./session";

/** Para páginas y acciones: sin sesión va al login; con otro rol, al inicio. */
export async function requireActor(role?: Role): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/auth/login");
  if (role && actor.role !== role) redirect("/");
  return actor;
}

/** Para rutas que responden datos o archivos: 401 y 403 en vez de redirigir. */
export async function authorizeRoute(role?: Role): Promise<Actor | Response> {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "La sesión venció. Volver a iniciar sesión." }, { status: 401 });
  if (role && actor.role !== role) return Response.json({ error: "No se cuenta con permiso para esta acción." }, { status: 403 });
  return actor;
}

export function parseId(value: unknown): number {
  const id = typeof value === "number" ? value : typeof value === "string" && /^\d{1,15}$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  return id;
}

export const isId = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;

type Options = { role?: Role; event: string; error: string; refresh?: boolean };

/** Envoltorio de toda mutación: autoriza, ejecuta, registra la falla y refresca la pantalla. */
export async function runAction<T = undefined>(options: Options, run: (actor: Actor) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const actor = await requireActor(options.role);
  try {
    const result = await run(actor);
    if (result.ok && options.refresh !== false) refresh();
    return result;
  } catch (error) {
    unstable_rethrow(error);
    log.error(options.event, error, { userId: actor.userId, clinicId: actor.clinicId });
    return fail(options.error);
  }
}

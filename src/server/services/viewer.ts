import { randomBytes } from "node:crypto";

import { and, eq } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";

import { audit } from "../audit";
import { db, orthancStudies } from "../db";
import { env } from "../env";
import { sha256 } from "../rate-limit";
import { redis } from "../redis";
import { loadActor, type Actor } from "../session";
import { findStudy } from "./access";

const IDLE_SECONDS = 60 * 60;
const MAX_MS = 12 * 3600_000;
const key = (token: string) => `viewer:${sha256(token)}`;

export type ViewerGrant = { userId: number; clinicId: number; studyId: number; uids: string[]; expires: number };

/**
 * Enlace para Weasis. La referencia incluía la clave general del PACS y el documento del paciente;
 * acá va un permiso temporal que solo sirve para las imágenes de este estudio.
 */
export async function createViewerLink(actor: Actor, studyId: number): Promise<ActionResult<string>> {
  const study = await findStudy(db(), actor, studyId);
  if (!study || study.deletingAt) return fail("No se encontró el estudio.");
  const rows = await db().select({ uid: orthancStudies.studyInstanceUid }).from(orthancStudies).where(and(eq(orthancStudies.studyId, studyId), eq(orthancStudies.clinicId, actor.clinicId)));
  if (!rows.length) return fail("El estudio no tiene imágenes.");
  const token = randomBytes(32).toString("base64url");
  const grant: ViewerGrant = { userId: actor.userId, clinicId: actor.clinicId, studyId, uids: rows.map((row) => row.uid), expires: Date.now() + MAX_MS };
  await redis().set(key(token), JSON.stringify(grant), "EX", IDLE_SECONDS);
  await audit(db(), actor, { action: "viewer.open", entity: "study", entityId: studyId });
  const query = `$dicom:rs --url '${env().APP_URL}/visor/dicom-web' --header 'Token: ${token}' -r 'studyUID=${grant.uids.join(",")}'`;
  return { ok: true, data: `weasis://?${encodeURIComponent(query)}` };
}

/** Revalida la cuenta y la asignación en cada uso: al reasignar o desactivar, el enlace deja de servir. */
export async function resolveGrant(token: string): Promise<ViewerGrant | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const raw = await redis().getex(key(token), "EX", IDLE_SECONDS);
  if (!raw) return null;
  const grant = JSON.parse(raw) as ViewerGrant;
  if (grant.expires < Date.now()) return null;
  const actor = await loadActor(grant.userId);
  if (!actor || actor.clinicId !== grant.clinicId) return null;
  return (await findStudy(db(), actor, grant.studyId)) ? grant : null;
}

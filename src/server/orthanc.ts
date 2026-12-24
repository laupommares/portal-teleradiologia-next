import type { Readable } from "node:stream";

import { env } from "./env";
import { toWeb } from "./http";

const BAD_FILE_FORMAT = 15;
const TIMEOUT_MS = 60_000;

export class OrthancUnavailable extends Error {
  static readonly userMessage =
    "No se pudieron subir los estudios: el servidor de imágenes no responde. Volver a intentarlo en unos minutos; si el problema continúa, comunicarse con soporte.";
}

export type OrthancStudy = {
  ID: string;
  MainDicomTags: Record<string, string | undefined>;
  PatientMainDicomTags: Record<string, string | undefined>;
};

export async function orthancFetch(path: string, init: RequestInit & { duplex?: "half" } = {}): Promise<Response> {
  const { ORTHANC_URL, ORTHANC_USER, ORTHANC_PASSWORD } = env();
  const headers = new Headers(init.headers);
  if (ORTHANC_USER) headers.set("authorization", `Basic ${Buffer.from(`${ORTHANC_USER}:${ORTHANC_PASSWORD}`).toString("base64")}`);
  try {
    return await fetch(ORTHANC_URL + path, { redirect: "manual", ...init, headers });
  } catch (error) {
    if (init.signal?.aborted && init.signal.reason?.name !== "TimeoutError") throw error;
    throw new OrthancUnavailable("Orthanc no responde");
  }
}

const timeout = () => AbortSignal.timeout(TIMEOUT_MS);

/** Sube una instancia y devuelve el estudio de Orthanc, o null si el archivo no es DICOM válido. */
export async function storeInstance(body: Readable, size: number): Promise<string | null> {
  const response = await orthancFetch("/instances", {
    method: "POST",
    body: toWeb(body),
    duplex: "half",
    headers: { "content-type": "application/dicom", "content-length": String(size) },
    signal: AbortSignal.timeout(10 * TIMEOUT_MS),
  });
  const result = (await response.json().catch(() => null)) as { ParentStudy?: string; OrthancStatus?: number } | null;
  if (response.ok) return result?.ParentStudy ?? null;
  if (response.status === 400 && result?.OrthancStatus === BAD_FILE_FORMAT) return null;
  throw new OrthancUnavailable(`Orthanc respondió ${response.status} al subir`);
}

export async function getStudy(id: string): Promise<OrthancStudy> {
  const response = await orthancFetch(`/studies/${encodeURIComponent(id)}`, { signal: timeout() });
  if (!response.ok) throw new OrthancUnavailable(`Orthanc respondió ${response.status} al leer`);
  return (await response.json()) as OrthancStudy;
}

async function studyExists(instanceUid: string): Promise<boolean> {
  const response = await orthancFetch("/tools/lookup", { method: "POST", body: instanceUid, headers: { "content-type": "text/plain" }, signal: timeout() });
  if (!response.ok) throw new OrthancUnavailable(`Orthanc respondió ${response.status} al buscar`);
  return ((await response.json()) as { Type: string }[]).some((item) => item.Type === "Study");
}

/** Si ya no está en el PACS se da por eliminado; algunos permisos responden 403 en ese caso. */
export async function deleteOrthancStudy(uid: string, instanceUid: string) {
  const response = await orthancFetch(`/studies/${encodeURIComponent(uid)}`, { method: "DELETE", signal: timeout() });
  if (response.ok || response.status === 404) return;
  if (response.status === 403 && !(await studyExists(instanceUid))) return;
  throw new OrthancUnavailable(`Orthanc respondió ${response.status} al eliminar`);
}

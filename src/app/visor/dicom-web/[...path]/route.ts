import { env } from "@/server/env";
import { log } from "@/server/log";
import { orthancFetch } from "@/server/orthanc";
import { viewer } from "@/server/services";

const PASS = ["content-type", "content-length", "content-encoding", "etag", "last-modified"];
const STUDY_KEYS = new Set(["studyinstanceuid", "0020000d"]);

const deny = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/** Única salida de Orthanc: solo lectura y solo para los estudios incluidos en el permiso. */
export async function GET(request: Request, { params }: RouteContext<"/visor/dicom-web/[...path]">) {
  const grant = await viewer.resolveGrant(request.headers.get("token") ?? "");
  if (!grant) return deny(401);

  const { path } = await params;
  const url = new URL(request.url);
  if (path[0] !== "studies" || path.some((segment) => !/^[\w.-]+$/.test(segment) || /^\.+$/.test(segment))) return deny(404);
  const requested = path.length > 1 ? [path[1]!] : [...url.searchParams].filter(([name]) => STUDY_KEYS.has(name.toLowerCase())).flatMap(([, value]) => value.split(/[,\\]/));
  if (!requested.length || requested.some((uid) => !grant.uids.includes(uid))) return deny(403);

  const app = new URL(env().APP_URL);
  try {
    const response = await orthancFetch(`${env().ORTHANC_DICOMWEB_PATH}/${path.join("/")}${url.search}`, {
      headers: {
        accept: request.headers.get("accept") ?? "*/*",
        "accept-encoding": "identity",
        // Para que las direcciones que devuelve Orthanc apunten a este proxy y no a la red interna.
        forwarded: `host=${app.host};proto=${app.protocol.slice(0, -1)}`,
      },
      signal: request.signal,
    });
    const headers = new Headers({ "cache-control": "private, no-store", "x-accel-buffering": "no" });
    for (const name of PASS) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    if (!request.signal.aborted) log.error("viewer.proxy", error, { studyId: grant.studyId });
    return deny(502);
  }
}

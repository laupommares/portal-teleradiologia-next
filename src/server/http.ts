import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";

import { env } from "./env";

export const jsonError = (error: string, status: number) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

/** Las rutas que modifican datos solo aceptan pedidos de la propia aplicación. */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return site === "same-origin";
  if (origin === new URL(env().APP_URL).origin) return true;
  return process.env.NODE_ENV !== "production" && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

/** Nombre original en `filename*`; en `filename`, solo ASCII sin comillas ni saltos. */
export function contentDisposition(kind: "inline" | "attachment", name: string): string {
  const ascii = name.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\;%]/g, "_") || "archivo";
  const encoded = encodeURIComponent(name.toWellFormed()).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export function fileResponse(body: Readable | Buffer, type: string, disposition: string, size?: number): Response {
  const headers = new Headers({
    "content-type": type,
    "content-disposition": disposition,
    "cache-control": "private, no-store",
    "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "x-accel-buffering": "no",
  });
  if (size) headers.set("content-length", String(size));
  return new Response(body instanceof Readable ? toWeb(body) : new Uint8Array(body), { headers });
}

export const toWeb = (stream: Readable) => Readable.toWeb(stream) as unknown as ReadableStream;

export function fromWeb(body: ReadableStream | null): Readable | null {
  return body && Readable.fromWeb(body as unknown as NodeReadableStream);
}

export function decodeHeader(value: string | null): string | null {
  try {
    return value === null ? null : decodeURIComponent(value);
  } catch {
    return null;
  }
}

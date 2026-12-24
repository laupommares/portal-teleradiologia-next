import { NextResponse, type NextRequest } from "next/server";

/** Registro de accesos: método y ruta, sin parámetros, correo ni dirección. */
export function proxy(request: NextRequest) {
  const requestId = crypto.randomUUID();
  console.log(JSON.stringify({ time: new Date().toISOString(), level: "info", event: "request", requestId, method: request.method, path: request.nextUrl.pathname }));
  const headers = new Headers(request.headers);
  headers.set("x-request-id", requestId);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  // Sin las rutas de carga y del visor: el proxy copia los cuerpos en memoria y los recorta.
  matcher: ["/((?!_next/|upload/|visor/|study/[0-9]+/attachments$|up$|.*\\.(?:svg|txt|ico)$).*)"],
};

import { authorizeRoute, parseId } from "@/server/guard";
import { contentDisposition, fileResponse, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { renderReport } from "@/server/pdf";
import { reports } from "@/server/services";

export async function GET(request: Request, { params }: RouteContext<"/study/[id]/report/pdf">) {
  const actor = await authorizeRoute();
  // Se abre desde el correo y en otra pestaña: sin sesión corresponde el login, no un JSON.
  if (actor instanceof Response) return actor.status === 401 ? new Response(null, { status: 302, headers: { location: "/auth/login" } }) : actor;
  const studyId = parseId((await params).id);
  const report = await reports.getReport(actor, studyId);
  if (!report) return jsonError("No se encontró el informe.", 404);
  try {
    const download = new URL(request.url).searchParams.get("download") === "1";
    return fileResponse(await renderReport(report), "application/pdf", contentDisposition(download ? "attachment" : "inline", `${report.patientName}.pdf`));
  } catch (error) {
    log.error("report.pdf", error, { studyId });
    return jsonError("No se pudo generar el PDF. Volver a intentarlo en unos minutos.", 500);
  }
}

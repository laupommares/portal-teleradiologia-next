import { parseStudyQuery } from "@/lib/study";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { buildStudiesWorkbook, exportFileName } from "@/server/excel";
import { authorizeRoute } from "@/server/guard";
import { contentDisposition, fileResponse, jsonError } from "@/server/http";
import { log } from "@/server/log";
import { studies } from "@/server/services";

export async function GET(request: Request) {
  const actor = await authorizeRoute("admin");
  if (actor instanceof Response) return actor;
  try {
    const query = parseStudyQuery(Object.fromEntries(new URL(request.url).searchParams), true);
    const rows = await studies.listForExport(actor, query);
    await audit(db(), actor, { action: "study.export", details: { rows: rows.length } });
    return fileResponse(await buildStudiesWorkbook(rows), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", contentDisposition("attachment", exportFileName()));
  } catch (error) {
    log.error("study.export", error, { userId: actor.userId });
    return jsonError("No se pudo generar el archivo Excel. Volver a intentarlo en unos minutos.", 500);
  }
}

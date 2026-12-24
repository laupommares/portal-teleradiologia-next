import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReportEditor } from "@/components/reports/report-editor";
import { parseId, requireActor } from "@/server/guard";
import { reports, templates } from "@/server/services";

export const metadata: Metadata = { title: "Informe" };

export default async function CreateReportPage({ params }: PageProps<"/reports/create/[id]">) {
  const actor = await requireActor("medico");
  const [study, list] = await Promise.all([reports.getReportStudy(actor, parseId((await params).id)), templates.listTemplates(actor)]);
  if (!study) notFound();
  return <ReportEditor study={study} templates={list} />;
}

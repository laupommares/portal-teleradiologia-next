import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TemplateForm } from "@/components/templates/template-form";
import { parseId, requireActor } from "@/server/guard";
import { templates } from "@/server/services";

export const metadata: Metadata = { title: "Editar plantilla" };

export default async function EditTemplatePage({ params }: PageProps<"/admin/templates/edit/[id]">) {
  const actor = await requireActor("admin");
  const template = await templates.getTemplate(actor, parseId((await params).id));
  if (!template) notFound();
  return <TemplateForm title="Editar plantilla" template={template} />;
}

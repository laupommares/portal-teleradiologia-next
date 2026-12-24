import type { Metadata } from "next";

import { TemplateForm } from "@/components/templates/template-form";
import { requireActor } from "@/server/guard";

export const metadata: Metadata = { title: "Nueva plantilla" };

export default async function CreateTemplatePage() {
  await requireActor("admin");
  return <TemplateForm title="Nueva plantilla" />;
}

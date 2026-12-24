import type { Metadata } from "next";

import { SectionHeader } from "@/components/layout/section-header";
import { TemplatesView } from "@/components/templates/templates-view";
import { requireActor } from "@/server/guard";
import { templates } from "@/server/services";

export const metadata: Metadata = { title: "Plantillas" };

export default async function TemplatesPage() {
  const actor = await requireActor("admin");
  const list = await templates.listTemplates(actor);
  return (
    <>
      <SectionHeader section="templates" />
      <TemplatesView templates={list.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}

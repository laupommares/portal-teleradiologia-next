import type { Metadata } from "next";

import { SectionHeader } from "@/components/layout/section-header";
import { StudiesView } from "@/components/studies/studies-view";
import { parseStudyQuery } from "@/lib/study";
import { requireActor } from "@/server/guard";
import { studies } from "@/server/services";

export const metadata: Metadata = { title: "Estudios" };

export default async function DoctorStudiesPage({ searchParams }: PageProps<"/studies">) {
  const actor = await requireActor("medico");
  const query = parseStudyQuery(await searchParams, false);
  const list = await studies.listStudies(actor, query);
  return (
    <>
      <SectionHeader section="studies" />
      <StudiesView role="medico" query={{ ...query, page: list.page }} list={list} doctors={[]} />
    </>
  );
}

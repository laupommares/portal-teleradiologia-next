import type { Metadata } from "next";

import { SectionHeader } from "@/components/layout/section-header";
import { StudiesView } from "@/components/studies/studies-view";
import { parseStudyQuery } from "@/lib/study";
import { requireActor } from "@/server/guard";
import { doctors, studies } from "@/server/services";

export const metadata: Metadata = { title: "Estudios" };

export default async function AdminStudiesPage({ searchParams }: PageProps<"/admin/studies">) {
  const actor = await requireActor("admin");
  const query = parseStudyQuery(await searchParams, true);
  const [list, options] = await Promise.all([studies.listStudies(actor, query), doctors.listDoctorOptions(actor)]);
  return (
    <>
      <SectionHeader section="studies" />
      <StudiesView role="admin" query={{ ...query, page: list.page }} list={list} doctors={options} />
    </>
  );
}

import type { Metadata } from "next";

import { DoctorsView } from "@/components/doctors/doctors-view";
import { SectionHeader } from "@/components/layout/section-header";
import { requireActor } from "@/server/guard";
import { doctors } from "@/server/services";

export const metadata: Metadata = { title: "Médicos" };

export default async function DoctorsPage() {
  const actor = await requireActor("admin");
  return (
    <>
      <SectionHeader section="doctors" />
      <DoctorsView doctors={await doctors.listDoctors(actor)} />
    </>
  );
}

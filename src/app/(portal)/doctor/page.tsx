import type { Metadata } from "next";

import { Dashboard } from "@/components/dashboard";
import { SectionHeader } from "@/components/layout/section-header";
import { requireActor } from "@/server/guard";
import { dashboard } from "@/server/services";

export const metadata: Metadata = { title: "Resumen" };

export default async function DoctorDashboardPage() {
  const actor = await requireActor("medico");
  return (
    <>
      <SectionHeader section="dashboard" />
      <Dashboard role="medico" stats={await dashboard.getStats(actor)} />
    </>
  );
}

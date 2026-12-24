import type { Metadata } from "next";

import { Dashboard } from "@/components/dashboard";
import { SectionHeader } from "@/components/layout/section-header";
import { requireActor } from "@/server/guard";
import { dashboard } from "@/server/services";

export const metadata: Metadata = { title: "Resumen" };

export default async function AdminDashboardPage() {
  const actor = await requireActor("admin");
  return (
    <>
      <SectionHeader section="dashboard" />
      <Dashboard role="admin" stats={await dashboard.getStats(actor)} />
    </>
  );
}

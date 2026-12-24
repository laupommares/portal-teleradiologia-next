import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionHeader } from "@/components/layout/section-header";
import { BatchesSkeleton, BatchesView } from "@/components/uploads/batches-view";
import type { BatchPeriod } from "@/lib/types";
import { requireActor } from "@/server/guard";
import { batches } from "@/server/services";
import type { Actor } from "@/server/session";

export const metadata: Metadata = { title: "Estado de lotes" };

const PERIODS: BatchPeriod[] = ["day", "yesterday", "week"];

async function Batches({ actor, period }: { actor: Actor; period: BatchPeriod }) {
  return <BatchesView period={period} batches={await batches.listBatches(actor, period)} />;
}

export default async function BatchStatusPage({ searchParams }: PageProps<"/admin/batch-studies/status">) {
  const actor = await requireActor("admin");
  const { period: raw } = await searchParams;
  const period = PERIODS.find((option) => option === raw) ?? "day";
  return (
    <>
      <SectionHeader section="batches" />
      <Suspense fallback={<BatchesSkeleton />}>
        <Batches actor={actor} period={period} />
      </Suspense>
    </>
  );
}

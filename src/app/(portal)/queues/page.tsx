import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SectionHeader } from "@/components/layout/section-header";
import { RetryButton } from "@/components/queues/retry-button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { HEAD_ROW, ROW, TD, TH } from "@/components/ui/table";
import { requireActor } from "@/server/guard";
import { queues as service } from "@/server/services";

export const metadata: Metadata = { title: "Colas" };

const COLUMNS = [
  ["waiting", "En espera"],
  ["active", "En proceso"],
  ["delayed", "Programados"],
  ["completed", "Completados"],
  ["failed", "Fallidos"],
] as const;

export default async function QueuesPage() {
  const actor = await requireActor();
  if (!(await service.isOperator(actor))) notFound();
  const { queues, failed } = await service.getQueues();
  return (
    <>
      <SectionHeader section="queues" />
      <Card>
        <div className="scrollbar-soft overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={HEAD_ROW}>
                <th className={`${TH} rounded-tl-2xl`}>Cola</th>
                {COLUMNS.map(([key, label]) => (
                  <th key={key} className={`${TH} text-right last:rounded-tr-2xl`}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {queues.map((queue) => (
                <tr key={queue.name} className={ROW}>
                  <td className={`${TD} font-medium`}>{queue.name}</td>
                  {COLUMNS.map(([key]) => (
                    <td key={key} className={`${TD} text-right tabular-nums`}>
                      {queue[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <h2 className="border-b p-4 text-base font-semibold">Trabajos fallidos</h2>
        {failed.length === 0 && <EmptyState icon={CircleCheck} text="No hay trabajos fallidos." />}
        <div className="divide-y">
          {failed.map((job) => (
            <div key={`${job.queue}-${job.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">
                  {job.name} · {job.queue}
                </p>
                <p className="break-words text-muted-foreground">
                  {job.failedAt} · {job.attempts} {job.attempts === 1 ? "intento" : "intentos"} · {job.reason}
                </p>
              </div>
              {job.queue === "emails" && <RetryButton id={job.id} />}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

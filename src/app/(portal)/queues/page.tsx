import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SectionHeader } from "@/components/layout/section-header";
import { RetryButton } from "@/components/queues/retry-button";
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
      <div className="mx-8 my-4 space-y-6 text-sm max-md:mx-4">
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <thead className="border-b border-gray font-semibold">
              <tr>
                <th className="p-3">Cola</th>
                {COLUMNS.map(([key, label]) => (
                  <th key={key} className="p-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {queues.map((queue) => (
                <tr key={queue.name} className="border-b border-gray-100 last:border-0">
                  <td className="p-3">{queue.name}</td>
                  {COLUMNS.map(([key]) => (
                    <td key={key} className="p-3">
                      {queue[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2 className="text-base font-semibold">Trabajos fallidos</h2>
        {failed.length === 0 && <p className="italic text-gray-500">No hay trabajos fallidos.</p>}
        {failed.map((job) => (
          <div key={`${job.queue}-${job.id}`} className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-3">
            <div>
              <div className="font-semibold">
                {job.name} · {job.queue}
              </div>
              <div className="text-secondary">
                {job.failedAt} · {job.attempts} {job.attempts === 1 ? "intento" : "intentos"} · {job.reason}
              </div>
            </div>
            {job.queue === "emails" && <RetryButton id={job.id} />}
          </div>
        ))}
      </div>
    </>
  );
}

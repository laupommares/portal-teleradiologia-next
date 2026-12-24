"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Batch, BatchPeriod } from "@/lib/types";

const PERIODS: { value: BatchPeriod; label: string }[] = [
  { value: "day", label: "Hoy" },
  { value: "yesterday", label: "Ayer" },
  { value: "week", label: "Esta semana" },
];
const TH = "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-secondary";
const HEAD = "bg-white shadow-[inset_0_-1px_0_var(--color-gray)]";

export function BatchesSkeleton() {
  return (
    <div className="mx-8 my-4 max-md:mx-4">
      <div className="mt-9 overflow-hidden rounded-xl border border-gray bg-white">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex gap-1 rounded-control border border-gray bg-background p-1">
            {PERIODS.map(({ value }) => (
              <div key={value} className="h-control-sm w-20 animate-pulse rounded-control-sm bg-gray" />
            ))}
          </div>
          <div className="h-5 w-56 animate-pulse rounded bg-gray" />
        </div>
        <div className="space-y-3 border-t border-gray p-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded bg-background" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function BatchesView({ period, batches }: { period: BatchPeriod; batches: Batch[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = batches.find((batch) => batch.id === selectedId);
  const fileCount = batches.reduce((total, batch) => total + batch.items.length, 0);

  return (
    <div className="mx-8 my-4 max-md:mx-4">
      <p className="mb-4 text-sm text-secondary">Seleccionar un lote para ver el detalle de sus archivos.</p>
      <div className="overflow-hidden rounded-xl border border-gray bg-white">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap gap-1 rounded-control border border-gray bg-background p-1">
            {PERIODS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => router.push(`/admin/batch-studies/status?period=${value}`))}
                className={`h-control-sm cursor-pointer rounded-control-sm px-4 font-poppins text-sm font-medium transition-colors duration-200 disabled:cursor-progress ${period === value ? "bg-accent text-white" : "text-secondary hover:bg-accent-soft hover:text-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm text-secondary">
            <Icon name="folder" className="text-[18px]! text-accent" />
            <span>
              <span className="font-semibold text-primary">{batches.length}</span> {batches.length === 1 ? "lote" : "lotes"}
            </span>
            <span className="mx-1 h-4 w-px bg-gray" />
            <Icon name="description" className="text-[18px]! text-accent" />
            <span>
              <span className="font-semibold text-primary">{fileCount}</span> {fileCount === 1 ? "archivo" : "archivos"}
            </span>
          </div>
        </div>
        <div className="overflow-x-auto border-t border-gray">
          <table className="min-w-full">
            <thead className={HEAD}>
              <tr>
                {["Carpeta", "Estado", "Archivos", "Errores", "Fecha"].map((label) => (
                  <th key={label} className={TH}>
                    {label}
                  </th>
                ))}
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray bg-white">
              {batches.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-secondary">
                    No hay lotes en el período seleccionado.
                  </td>
                </tr>
              )}
              {batches.map((batch) => (
                <tr key={batch.id} data-batch={batch.uuid} onClick={() => setSelectedId(batch.id)} className="group cursor-pointer hover:bg-background">
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="text-sm font-medium text-primary">{batch.name}</div>
                    <div className="text-xs text-secondary">{batch.uuid}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={batch.status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-primary">{batch.files}</td>
                  <td className="px-4 py-3 text-sm">
                    {batch.error ? <span className="block max-w-md break-words font-medium text-error">{batch.error}</span> : <span className="text-secondary">Sin errores</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-secondary">{batch.createdAt}</td>
                  <td className="pr-3">
                    <Icon name="chevron_right" className="text-[20px]! leading-none text-gray-hover transition-colors group-hover:text-accent" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <Modal size="2xl" icon="folder" title={selected.name} subtitle={selected.uuid} onClose={() => setSelectedId(null)}>
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-sm text-primary">
            <Icon name="description" className="text-base!" />
            <span>
              {selected.items.length} {selected.items.length === 1 ? "archivo" : "archivos"}
            </span>
          </div>
          <div className="mt-4 rounded-control border border-gray">
            <table className="min-w-full">
              <thead className={`sticky top-0 z-10 ${HEAD}`}>
                <tr>
                  {["Archivo", "Paciente", "Estado", "Errores"].map((label) => (
                    <th key={label} className={TH}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray bg-white">
                {selected.items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-sm text-secondary">
                      No hay archivos para este lote.
                    </td>
                  </tr>
                )}
                {selected.items.map((file) => (
                  <tr key={file.id} className="hover:bg-background">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-primary">{file.fileName}</div>
                      <div className="text-xs text-secondary">{file.createdAt}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-primary">{file.patientName}</div>
                      <div className="text-xs text-secondary">{file.patientId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={file.status} />
                    </td>
                    <td className="px-4 py-3">
                      {file.error ? (
                        <div className="rounded-control-sm bg-error-soft px-3 py-2 text-xs text-error">{file.error}</div>
                      ) : (
                        <span className="text-sm text-secondary">Sin errores</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}

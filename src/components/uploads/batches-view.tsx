"use client";

import { ChevronRight, FileStack } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { HEAD_ROW, ROW, TD, TH } from "@/components/ui/table";
import type { Batch, BatchPeriod } from "@/lib/types";

const PERIODS: { value: BatchPeriod; label: string }[] = [
  { value: "day", label: "Hoy" },
  { value: "yesterday", label: "Ayer" },
  { value: "week", label: "Esta semana" },
];

export function BatchesSkeleton() {
  return (
    <Card>
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-11 animate-pulse rounded-lg bg-muted sm:w-72" />
        <div className="h-5 w-40 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="space-y-3 p-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-10 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    </Card>
  );
}

export function BatchesView({ period, batches }: { period: BatchPeriod; batches: Batch[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = batches.find((batch) => batch.id === selectedId);
  const fileCount = batches.reduce((total, batch) => total + batch.items.length, 0);

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              disabled={pending}
              onClick={() => startTransition(() => router.push(`/admin/batch-studies/status?period=${value}`))}
              className={`flex min-h-11 flex-auto cursor-pointer items-center justify-center rounded-md px-3 text-sm whitespace-nowrap transition-colors disabled:cursor-progress sm:min-h-9 ${period === value ? "bg-background font-semibold shadow-sm ring-1 ring-foreground/35" : "text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">{batches.length}</span> {batches.length === 1 ? "lote" : "lotes"}
          {" · "}
          <span className="font-semibold text-foreground tabular-nums">{fileCount}</span> {fileCount === 1 ? "archivo" : "archivos"}
        </p>
      </div>
      {batches.length === 0 ? (
        <EmptyState icon={FileStack} text="No hay lotes en el período seleccionado." />
      ) : (
        <>
          <p className="px-4 py-3 text-muted-foreground">Seleccionar un lote para ver el detalle de sus archivos.</p>
          <div className="scrollbar-soft overflow-x-auto border-t">
            <table className="w-full">
              <thead>
                <tr className={HEAD_ROW}>
                  {["Carpeta", "Estado", "Archivos", "Errores", "Fecha"].map((label) => (
                    <th key={label} className={TH}>
                      {label}
                    </th>
                  ))}
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {batches.map((batch) => (
                  <tr key={batch.id} data-batch={batch.uuid} onClick={() => setSelectedId(batch.id)} className={`cursor-pointer ${ROW}`}>
                    <td className={`${TD} whitespace-nowrap`}>
                      <p className="font-medium">{batch.name}</p>
                      <p className="text-xs text-muted-foreground">{batch.uuid}</p>
                    </td>
                    <td className={TD}>
                      <StatusBadge status={batch.status} />
                    </td>
                    <td className={`${TD} tabular-nums`}>{batch.files}</td>
                    <td className={TD}>
                      {batch.error ? <span className="block max-w-md min-w-48 break-words text-destructive">{batch.error}</span> : <span className="whitespace-nowrap text-muted-foreground">Sin errores</span>}
                    </td>
                    <td className={`${TD} whitespace-nowrap text-muted-foreground tabular-nums`}>{batch.createdAt}</td>
                    <td className="pr-3">
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected && (
        <Modal size="2xl" title={selected.name} subtitle={selected.uuid} onClose={() => setSelectedId(null)}>
          <p className="mb-3 text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{selected.items.length}</span> {selected.items.length === 1 ? "archivo" : "archivos"}
          </p>
          <div className="scrollbar-soft overflow-x-auto rounded-lg border">
            <table className="w-full">
              <thead>
                <tr className={HEAD_ROW}>
                  {["Archivo", "Paciente", "Estado", "Errores"].map((label) => (
                    <th key={label} className={TH}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {selected.items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                      No hay archivos para este lote.
                    </td>
                  </tr>
                )}
                {selected.items.map((file) => (
                  <tr key={file.id} className={ROW}>
                    <td className={TD}>
                      <p className="font-medium">{file.fileName}</p>
                      <p className="text-xs text-muted-foreground">{file.createdAt}</p>
                    </td>
                    <td className={TD}>
                      <p className="font-medium">{file.patientName}</p>
                      <p className="text-xs text-muted-foreground">{file.patientId}</p>
                    </td>
                    <td className={TD}>
                      <StatusBadge status={file.status} />
                    </td>
                    <td className={TD}>
                      {file.error ? <span className="block min-w-48 break-words text-destructive">{file.error}</span> : <span className="whitespace-nowrap text-muted-foreground">Sin errores</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </Card>
  );
}

import type { BatchStatus } from "@/lib/types";

const STATUSES: Record<BatchStatus, { className: string; label: string }> = {
  complete: { className: "bg-success-soft text-success", label: "Completado" },
  processing: { className: "bg-accent-soft text-accent", label: "En proceso" },
  pending: { className: "bg-warning-soft text-primary", label: "Pendiente" },
  fail: { className: "bg-error-soft text-error", label: "Con errores" },
};

export function StatusBadge({ status }: { status: BatchStatus }) {
  const { className, label } = STATUSES[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>{label}</span>;
}

import type { BatchStatus } from "@/lib/types";

import type { Tone } from "./tone-icon";

const STATUSES: Record<BatchStatus, { tone: Tone; label: string }> = {
  complete: { tone: "verde", label: "Completado" },
  processing: { tone: "azul", label: "En proceso" },
  pending: { tone: "amarillo", label: "Pendiente" },
  fail: { tone: "rosa", label: "Con errores" },
};

export function StatusBadge({ status }: { status: BatchStatus }) {
  const { tone, label } = STATUSES[status];
  return (
    <span data-tone={tone} className="inline-flex h-5 items-center rounded-full bg-tone px-2 text-xs font-semibold whitespace-nowrap text-tone-ink">
      {label}
    </span>
  );
}

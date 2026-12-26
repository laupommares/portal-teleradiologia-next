import { CircleAlert, CircleCheck, CircleX, ClipboardPen, type LucideIcon } from "lucide-react";

import type { Tone } from "@/components/ui/tone-icon";

/** Ícono y tono de cada estado, iguales en el resumen y en los filtros. */
export const STATUS_STYLE = {
  unassigned: { icon: CircleAlert, tone: "naranja" },
  uninformed: { icon: ClipboardPen, tone: "azul" },
  informed: { icon: CircleCheck, tone: "verde" },
  rejected: { icon: CircleX, tone: "rosa" },
} satisfies Record<string, { icon: LucideIcon; tone: Tone }>;

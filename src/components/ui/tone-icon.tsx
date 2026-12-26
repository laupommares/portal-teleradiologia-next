import type { LucideIcon } from "lucide-react";

export type Tone = "azul" | "verde" | "rosa" | "amarillo" | "naranja";

/** Acompaña siempre a una palabra que dice lo mismo que el color. */
export function ToneIcon({ icon: Icon, tone }: { icon: LucideIcon; tone?: Tone }) {
  return (
    <span data-tone={tone} className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-tone-border bg-tone text-tone-ink">
      <Icon className="size-5" />
    </span>
  );
}

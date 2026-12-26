/** Bloque con la cruz calada: una sola tinta, la del texto que la rodea. */
export function BrandMark({ name, compact = false, size = "md" }: { name: string; compact?: boolean; size?: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <svg viewBox="0 0 32 32" className={`shrink-0 ${large ? "size-10" : "size-8"}`}>
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M8 0h16a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8Zm6 7v7H7v4h7v7h4v-7h7v-4h-7V7Z"
        />
      </svg>
      <span className={compact ? "sr-only" : `truncate font-semibold tracking-tight ${large ? "text-xl" : "text-base"}`}>{name}</span>
    </span>
  );
}

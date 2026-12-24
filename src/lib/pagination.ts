export type PageItem = number | "…";

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** Mismas ventanas que el paginador de Laravel con onEachSide(1). */
export function pageItems(current: number, last: number): PageItem[] {
  if (last < 10) return range(1, last);
  if (current <= 5) return [...range(1, 6), "…", last - 1, last];
  if (current > last - 5) return [1, 2, "…", ...range(last - 5, last)];
  return [1, 2, "…", ...range(current - 1, current + 1), "…", last - 1, last];
}

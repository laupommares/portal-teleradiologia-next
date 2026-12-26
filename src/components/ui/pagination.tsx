import { ChevronLeft, ChevronRight } from "lucide-react";

import { pageItems } from "@/lib/pagination";

const ITEM = "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2.5 text-sm font-medium tabular-nums transition-colors sm:h-8 sm:min-w-8";
const IDLE = `${ITEM} cursor-pointer hover:bg-muted disabled:pointer-events-none disabled:opacity-50`;

export function Pagination({ page, lastPage, onPage }: { page: number; lastPage: number; onPage: (page: number) => void }) {
  if (lastPage <= 1) return null;
  return (
    <nav className="flex justify-center" data-pagination>
      <ul className="inline-flex flex-wrap items-center justify-center gap-1">
        <li>
          <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} className={IDLE}>
            <ChevronLeft className="size-4" />
            <span className="max-sm:sr-only">Anterior</span>
          </button>
        </li>
        {pageItems(page, lastPage).map((item, index) => (
          <li key={item === "…" ? `gap-${index}` : item}>
            {item === "…" ? (
              <span className="px-1 text-muted-foreground">…</span>
            ) : item === page ? (
              <span className={`${ITEM} bg-primary text-primary-foreground`}>{item}</span>
            ) : (
              <button type="button" onClick={() => onPage(item)} className={IDLE}>
                {item}
              </button>
            )}
          </li>
        ))}
        <li>
          <button type="button" disabled={page === lastPage} onClick={() => onPage(page + 1)} className={IDLE}>
            <span className="max-sm:sr-only">Siguiente</span>
            <ChevronRight className="size-4" />
          </button>
        </li>
      </ul>
    </nav>
  );
}

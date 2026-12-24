import { pageItems } from "@/lib/pagination";

const IDLE = "px-3 py-2 bg-white border border-gray-300 rounded hover:bg-accent hover:text-white transition cursor-pointer";
const OFF = "px-3 py-2 bg-gray-100 text-gray-400 rounded cursor-default";

export function Pagination({ page, lastPage, onPage }: { page: number; lastPage: number; onPage: (page: number) => void }) {
  if (lastPage <= 1) return null;
  return (
    <nav className="mt-6 flex justify-center" data-pagination>
      <ul className="inline-flex items-center space-x-1 text-sm">
        <li>
          <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} className={page === 1 ? OFF : IDLE}>
            « Anterior
          </button>
        </li>
        {pageItems(page, lastPage).map((item, index) => (
          <li key={item === "…" ? `gap-${index}` : item}>
            {item === "…" ? (
              <span className="px-3 py-2 text-gray-500">...</span>
            ) : item === page ? (
              <span className="rounded bg-accent px-3 py-2 font-semibold text-white">{item}</span>
            ) : (
              <button type="button" onClick={() => onPage(item)} className={IDLE}>
                {item}
              </button>
            )}
          </li>
        ))}
        <li>
          <button type="button" disabled={page === lastPage} onClick={() => onPage(page + 1)} className={page === lastPage ? OFF : IDLE}>
            Siguiente »
          </button>
        </li>
      </ul>
    </nav>
  );
}

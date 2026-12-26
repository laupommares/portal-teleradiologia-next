"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

const SIZES = { sm: "sm:max-w-sm", md: "sm:max-w-md", lg: "sm:max-w-xl", "2xl": "sm:max-w-5xl" };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const MODAL_FOOTER = "flex shrink-0 gap-2 *:flex-1 sm:justify-end sm:*:flex-none";

type Props = {
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: keyof typeof SIZES;
  footer?: ReactNode;
  children: ReactNode;
};

/** Se monta solo mientras está abierto: `{open && <Modal …/>}`. */
export function Modal({ onClose, title, subtitle, size = "md", footer, children }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const onKey = (event: globalThis.KeyboardEvent) => event.key === "Escape" && close.current();
    panel.current?.focus();
    window.addEventListener("keydown", onKey);
    // El margen compensa la barra de desplazamiento para que la página no se corra.
    root.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
    root.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = "";
      root.style.paddingRight = "";
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  function trapFocus(event: KeyboardEvent) {
    if (event.key !== "Tab" || !panel.current) return;
    const list = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    const first = list[0];
    const last = list.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade items-end justify-center bg-foreground/25 p-2 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={trapFocus}
    >
      <div
        ref={panel}
        tabIndex={-1}
        data-modal
        className={`relative flex max-h-[92dvh] w-full animate-pop flex-col gap-4 rounded-2xl bg-popover p-6 shadow-overlay focus-visible:ring-0 ${SIZES[size]}`}
      >
        <div className="flex shrink-0 flex-col gap-1.5 pr-8">
          <h2 className="text-lg leading-snug font-semibold break-words">{title}</h2>
          {subtitle && <p className="text-sm break-words text-muted-foreground">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors after:absolute after:-inset-2 hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
          <span className="sr-only">Cerrar</span>
        </button>
        <div className="scrollbar-soft -mx-6 -my-1 min-h-0 flex-1 overflow-y-auto px-6 py-1 text-sm">{children}</div>
        {footer && <div className={MODAL_FOOTER}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

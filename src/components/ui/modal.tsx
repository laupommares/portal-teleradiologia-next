"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { Icon } from "./icon";

const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-xl", xl: "max-w-3xl", "2xl": "max-w-5xl" };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Props = {
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: string;
  size?: keyof typeof SIZES;
  scroll?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

/** Se monta solo mientras está abierto: `{open && <Modal …/>}`. */
export function Modal({ onClose, title, subtitle, icon, size = "md", scroll = true, footer, children }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const scroller = document.querySelector("main");
    const onKey = (event: globalThis.KeyboardEvent) => event.key === "Escape" && close.current();
    panel.current?.focus();
    window.addEventListener("keydown", onKey);
    if (scroller) scroller.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      if (scroller) scroller.style.overflow = "";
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
      className="modal-focus fade-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-poppins text-primary"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={trapFocus}
    >
      <div ref={panel} tabIndex={-1} data-modal className={`modal-panel relative flex max-h-full w-full flex-col rounded-2xl bg-white p-6 shadow-xl ${SIZES[size]}`}>
        <button type="button" onClick={onClose} className="absolute right-4 top-4 flex cursor-pointer items-center rounded text-secondary transition-colors hover:text-primary">
          <Icon name="close" className="text-xl!" />
        </button>
        <div className="mb-4 flex shrink-0 items-center gap-3 pr-8">
          {icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
              <Icon name={icon} />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="break-words text-xl font-semibold text-primary">{title}</h2>
            {subtitle && <p className="text-sm text-secondary">{subtitle}</p>}
          </div>
        </div>
        <div className={`-mx-6 -my-1 min-h-0 flex-1 px-6 py-1 ${scroll ? "scroll-area overflow-y-auto" : ""}`}>{children}</div>
        {footer && <div className="mt-6 flex shrink-0 justify-end gap-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

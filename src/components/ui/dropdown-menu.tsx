"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { IconButton } from "./icon-button";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

export function DropdownMenu({ items, disabled = false }: { items: MenuItem[]; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector("button")?.focus();
    const onPointer = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function hide() {
    setOpen(false);
    trigger.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      hide();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (!open) return setOpen(true);
    const list = [...(panel.current?.querySelectorAll("button") ?? [])];
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    const target = { ArrowDown: (current + 1) % list.length, ArrowUp: (current - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[event.key]!;
    list[target]?.focus();
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <IconButton ref={trigger} icon="more_vert" size="sm" variant="bare" disabled={disabled} onClick={() => setOpen(!open)} data-row-menu />
      {open && !disabled && (
        <div ref={panel} className="fade-enter absolute right-0 top-full z-50 mt-2 max-h-64 w-44 overflow-auto rounded-control border border-gray-200 bg-white py-1 text-left shadow-lg">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onMouseEnter={(event) => event.currentTarget.focus()}
              onClick={() => {
                hide();
                item.onSelect();
              }}
              className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors focus:outline-none ${
                item.danger
                  ? "text-error hover:bg-error-soft focus:bg-error-soft"
                  : "text-secondary hover:bg-accent-soft hover:text-accent focus:bg-accent-soft focus:text-accent"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

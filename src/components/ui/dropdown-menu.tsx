"use client";

import { EllipsisVertical } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { IconButton } from "./icon-button";
import { useAnchored } from "./use-anchored";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

export function DropdownMenu({ items, disabled = false }: { items: MenuItem[]; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useAnchored(open && !disabled, trigger, panel, "end");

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
      <IconButton ref={trigger} icon={EllipsisVertical} label="Acciones" quiet disabled={disabled} onClick={() => setOpen(!open)} data-row-menu />
      {open && !disabled && (
        <div ref={panel} className="fixed z-50 max-h-64 w-48 animate-fade overflow-auto rounded-xl bg-popover p-1.5 text-left shadow-overlay">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onMouseEnter={(event) => event.currentTarget.focus()}
              onClick={() => {
                hide();
                item.onSelect();
              }}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors focus-visible:ring-0 sm:min-h-8 ${
                item.danger
                  ? "text-destructive hover:bg-destructive/10 focus:bg-destructive/10"
                  : "hover:bg-muted focus:bg-muted"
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

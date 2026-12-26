"use client";

import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import type { Tone } from "./tone-icon";
import { useAnchored } from "./use-anchored";

export type SelectOption<T> = { value: T; label: string; icon?: LucideIcon; tone?: Tone };

type Props<T> = {
  value: T | null | undefined;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  icon?: LucideIcon;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  name?: string;
};

export function SelectDropdown<T extends string | number | null>({ value, options, onChange, icon, placeholder = "Seleccionar", emptyText = "Sin opciones", disabled = false, name }: Props<T>) {
  const [active, setActive] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const open = active !== null;
  const current = options.find((option) => option.value === value);
  const CurrentIcon = current?.icon ?? icon;

  useAnchored(open, trigger, list, "stretch");

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setActive(null);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const show = () => setActive(Math.max(0, options.findIndex((option) => option.value === value)));

  function choose(index: number) {
    const option = options[index];
    setActive(null);
    trigger.current?.focus();
    if (option) onChange(option.value);
  }

  function onKeyDown(event: KeyboardEvent) {
    const count = options.length;
    const moves: Record<string, () => void> = {
      ArrowDown: () => (active === null ? show() : count && setActive((active + 1) % count)),
      ArrowUp: () => (active === null ? show() : count && setActive((active - 1 + count) % count)),
      Home: () => setActive(0),
      End: () => setActive(Math.max(0, count - 1)),
      Enter: () => (active === null ? show() : choose(active)),
      " ": () => (active === null ? show() : choose(active)),
    };
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.nativeEvent.stopImmediatePropagation();
      setActive(null);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown} data-select={name}>
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setActive(null) : show())}
        className={`flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border bg-card pr-2 pl-2.5 text-sm transition-colors focus-visible:border-ring disabled:cursor-default disabled:opacity-50 sm:h-9 ${open ? "border-ring" : "border-input hover:bg-muted/50"}`}
      >
        {CurrentIcon && <CurrentIcon data-tone={current?.tone} className="size-4 shrink-0 text-tone-solid" />}
        <span className={`flex-1 truncate text-left ${current ? "" : "text-muted-foreground"}`}>{current?.label ?? placeholder}</span>
        <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul ref={list} className="scrollbar-soft fixed z-50 max-h-64 animate-fade overflow-auto rounded-xl bg-popover p-1.5 text-left shadow-overlay">
          {options.map((option, index) => (
            <li
              key={String(option.value)}
              onClick={() => choose(index)}
              onMouseEnter={() => setActive(index)}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors sm:min-h-8 ${index === active ? "bg-accent text-accent-foreground" : ""} ${option.value === value ? "font-medium" : ""}`}
            >
              {option.icon && <option.icon data-tone={option.tone} className="size-4 shrink-0 text-tone-solid" />}
              <span className="flex-1 truncate">{option.label}</span>
              {option.value === value && <Check className="size-4 shrink-0" />}
            </li>
          ))}
          {options.length === 0 && <li className="px-2 py-1.5 text-sm text-muted-foreground">{emptyText}</li>}
        </ul>
      )}
    </div>
  );
}

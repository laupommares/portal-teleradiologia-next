"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Icon } from "./icon";

export type SelectOption<T> = { value: T; label: string; icon?: string; color?: string };

type Props<T> = {
  value: T | null | undefined;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  icon?: string;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  name?: string;
};

export function SelectDropdown<T extends string | number | null>({ value, options, onChange, icon, placeholder = "Seleccionar", emptyText = "Sin opciones", disabled = false, name }: Props<T>) {
  const [active, setActive] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const open = active !== null;
  const current = options.find((option) => option.value === value);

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
        className={`flex h-control w-full cursor-pointer items-center gap-2 rounded-control border bg-white pl-3 pr-2 text-sm shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:cursor-default disabled:opacity-50 disabled:shadow-none ${open ? "border-accent ring-2 ring-accent/15" : "border-gray-200 hover:border-gray-300"}`}
      >
        {(current?.icon ?? icon) && <Icon name={(current?.icon ?? icon)!} className={`text-[18px]! leading-none ${current?.icon ? current.color : "text-accent"}`} />}
        <span className={`flex-1 truncate text-left ${current ? "text-primary" : "text-gray-400"}`}>{current?.label ?? placeholder}</span>
        <Icon name="expand_more" className={`text-[20px]! leading-none text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul className="fade-enter absolute left-0 top-full z-30 mt-2 max-h-64 w-full overflow-auto rounded-control border border-gray-200 bg-white py-1 shadow-lg">
          {options.map((option, index) => (
            <li
              key={String(option.value)}
              onClick={() => choose(index)}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm transition-colors ${index === active ? "bg-accent-soft" : ""} ${option.value === value ? "font-medium text-accent" : "text-secondary"}`}
            >
              {option.icon && <Icon name={option.icon} className={`text-[18px]! leading-none ${option.color ?? ""}`} />}
              <span className="flex-1 truncate">{option.label}</span>
              {option.value === value && <Icon name="done" className="text-[16px]! leading-none text-accent" />}
            </li>
          ))}
          {options.length === 0 && <li className="px-3 py-2 text-sm italic text-gray-500">{emptyText}</li>}
        </ul>
      )}
    </div>
  );
}

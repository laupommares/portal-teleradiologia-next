"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { TOAST_STYLES, type AlertType } from "./alert-message";

const MAX_TOASTS = 4;
const EVENT = "portal:toast";

type Toast = { id: number; type: AlertType; message: string };

let nextId = 1;

export function toast(type: AlertType, message: string) {
  window.dispatchEvent(new CustomEvent<Toast>(EVENT, { detail: { id: nextId++, type, message } }));
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const onToast = (event: Event) => {
      const item = (event as CustomEvent<Toast>).detail;
      setToasts((list) => [...list.filter((other) => other.message !== item.message), item].slice(-MAX_TOASTS));
      const { timeout } = TOAST_STYLES[item.type];
      if (timeout > 0) timers.add(setTimeout(() => dismiss(item.id), timeout));
    };
    window.addEventListener(EVENT, onToast);
    return () => {
      window.removeEventListener(EVENT, onToast);
      timers.forEach(clearTimeout);
    };
  }, []);

  function dismiss(id: number) {
    setToasts((list) => list.filter((item) => item.id !== id));
  }

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[360px]">
      {toasts.map((item) => {
        const { icon: Icon, className } = TOAST_STYLES[item.type];
        return (
          <div key={item.id} data-toast={item.type} className="pointer-events-auto flex animate-rise items-center gap-3 rounded-xl bg-popover px-3 py-2 text-sm font-medium shadow-overlay">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${className}`}>
              <Icon className="size-4.5" />
            </span>
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
              <span className="sr-only">Cerrar aviso</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

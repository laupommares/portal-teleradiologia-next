"use client";

import { useEffect, useState } from "react";

import { ALERT_STYLES, type AlertType } from "./alert-message";
import { Icon } from "./icon";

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
      const { timeout } = ALERT_STYLES[item.type];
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
    <div className="pointer-events-none fixed inset-x-4 top-22 z-[60] flex flex-col gap-2 md:inset-x-auto md:right-6 md:w-[360px]">
      {toasts.map((item) => (
        <div
          key={item.id}
          data-toast={item.type}
          className={`toast-enter pointer-events-auto flex items-start gap-2.5 rounded-xl border border-l-[3px] border-gray bg-white py-3 pl-3 pr-2 text-sm text-primary shadow-lg ${ALERT_STYLES[item.type].border}`}
        >
          <Icon name={ALERT_STYLES[item.type].icon} className={`text-[18px]! leading-snug ${ALERT_STYLES[item.type].text}`} />
          <span className="flex-1 leading-snug">{item.message}</span>
          <button type="button" onClick={() => dismiss(item.id)} className="shrink-0 cursor-pointer text-secondary transition-colors hover:text-primary">
            <Icon name="close" className="text-[16px]!" />
          </button>
        </div>
      ))}
    </div>
  );
}

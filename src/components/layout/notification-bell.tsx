"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { deleteAllNotifications, deleteNotification, markNotificationsRead } from "@/app/actions/notifications";
import { Icon } from "@/components/ui/icon";
import { useAction } from "@/components/ui/use-action";
import type { NotificationItem } from "@/lib/types";

const STYLES = {
  info: { box: "bg-accent-soft border-accent", icon: "check_circle", color: "text-accent" },
  warning: { box: "bg-warning-soft border-warning", icon: "warning", color: "text-warning" },
  error: { box: "bg-error-soft border-error", icon: "error", color: "text-error" },
};

export function NotificationBell({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { run } = useAction();
  const unread = items.filter((item) => !item.read).length;

  // El marco no se vuelve a renderizar al navegar: la lista se pide en cada cambio de pantalla.
  useEffect(() => {
    const controller = new AbortController();
    fetch("/notifications", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((list: NotificationItem[] | null) => list && setItems(list))
      .catch(() => undefined);
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const update = (list?: NotificationItem[]) => list && setItems(list);

  function markRead() {
    const ids = items.filter((item) => !item.read).map((item) => item.id);
    if (!ids.length) return;
    setItems(items.map((item) => ({ ...item, read: true })));
    run(() => markNotificationsRead(ids), { onSuccess: update });
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        data-notifications
        onClick={() => setOpen(!open)}
        className="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-gray bg-white text-primary shadow-md transition-all hover:text-accent"
      >
        <Icon name="notifications" className="text-2xl" />
        {unread > 0 && (
          <span data-unread className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-error text-[11px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div
          onMouseEnter={markRead}
          onScrollCapture={markRead}
          className="absolute -right-28 z-50 mt-4 flex max-h-96 w-[320px] flex-col rounded-xl border border-gray bg-white shadow-xl sm:right-0"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray px-4 py-3 font-semibold text-primary">
            <span>Notificaciones</span>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => run(deleteAllNotifications, { onSuccess: update })}
                className="cursor-pointer text-xs font-medium text-secondary transition-colors hover:text-error"
              >
                Eliminar todas
              </button>
            )}
          </div>
          <ul className="flex-1 space-y-2 overflow-y-auto px-2 py-2">
            {items.map((item) => {
              const style = STYLES[item.type];
              return (
                <li
                  key={item.id}
                  className={`relative rounded-xl border-l-4 p-4 shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-lg ${style.box} ${item.read ? "opacity-50" : ""}`}
                >
                  <button type="button" onClick={() => run(() => deleteNotification(item.id), { onSuccess: update })} className="absolute right-2 top-2 cursor-pointer text-secondary hover:text-primary">
                    <Icon name="close" className="text-sm!" />
                  </button>
                  <div className="pr-4">
                    <div className="flex items-start gap-1">
                      <Icon name={style.icon} className={`text-base! leading-none ${style.color}`} />
                      <div className="text-sm font-semibold leading-tight">{item.title}</div>
                    </div>
                    <p className="mt-1 break-words text-xs text-secondary">{item.content}</p>
                    <span className="text-xs text-gray-400">{item.createdAt}</span>
                  </div>
                </li>
              );
            })}
            {items.length === 0 && <li className="rounded-xl bg-background px-4 py-6 text-center text-sm text-secondary">No hay notificaciones.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

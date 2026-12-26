"use client";

import { Bell, CircleCheck, CircleX, Trash2, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { deleteAllNotifications, deleteNotification, markNotificationsRead } from "@/app/actions/notifications";
import { ToneIcon, type Tone } from "@/components/ui/tone-icon";
import { useAction } from "@/components/ui/use-action";
import type { NotificationItem } from "@/lib/types";

const STYLES: Record<NotificationItem["type"], { icon: LucideIcon; tone: Tone }> = {
  info: { icon: CircleCheck, tone: "azul" },
  warning: { icon: TriangleAlert, tone: "naranja" },
  error: { icon: CircleX, tone: "rosa" },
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
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-foreground transition-colors hover:bg-accent/70 sm:size-9"
      >
        <Bell className="size-[18px]" />
        <span className="sr-only">Abrir notificaciones</span>
        {unread > 0 && (
          <span data-unread className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[10px] leading-none font-semibold text-white tabular-nums ring-2 ring-background">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div
          onMouseEnter={markRead}
          onScrollCapture={markRead}
          className="fixed inset-x-4 top-18 z-50 flex max-h-[min(32rem,75svh)] animate-fade flex-col rounded-xl bg-popover shadow-overlay sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <p className="shrink-0 px-4 pt-3 pb-2 text-base font-semibold">Notificaciones</p>
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 pt-4 pb-8 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Bell className="size-5" />
              </span>
              <p className="text-sm text-muted-foreground">No hay notificaciones.</p>
            </div>
          ) : (
            <ul className="scrollbar-soft flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2">
              {items.map((item) => {
                const { icon, tone } = STYLES[item.type];
                const support = item.read ? "text-muted-foreground" : "text-tone-ink";
                return (
                  <li key={item.id} data-tone={tone} className={`group relative flex gap-3 rounded-lg py-2.5 pr-11 pl-2 transition-colors ${item.read ? "hover:bg-muted" : "bg-tone/50 hover:bg-tone"}`}>
                    <ToneIcon icon={icon} tone={tone} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-snug break-words">{item.content}</p>
                      <p className={`mt-0.5 text-xs ${support}`}>{item.createdAt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => run(() => deleteNotification(item.id), { onSuccess: update })}
                      className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-popover text-muted-foreground shadow-soft transition-colors after:absolute after:-inset-2 hover:text-destructive"
                    >
                      <X className="size-3" />
                      <span className="sr-only">Eliminar</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {items.length > 1 && (
            <div className="flex shrink-0 justify-end border-t px-2 py-1.5">
              <button
                type="button"
                onClick={() => run(deleteAllNotifications, { onSuccess: update })}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive sm:h-7"
              >
                <Trash2 className="size-3.5" />
                Eliminar todas
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

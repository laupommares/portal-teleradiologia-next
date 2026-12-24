"use server";

import type { ActionResult } from "@/lib/result";
import type { NotificationItem } from "@/lib/types";
import { isId, runAction } from "@/server/guard";
import { notifications } from "@/server/services";
import type { Actor } from "@/server/session";

const OPTIONS = { event: "notifications", error: "No se pudieron actualizar las notificaciones. Volver a intentarlo.", refresh: false };

const update = (change: (actor: Actor) => Promise<void>): Promise<ActionResult<NotificationItem[]>> =>
  runAction(OPTIONS, async (actor) => {
    await change(actor);
    return { ok: true, data: await notifications.listNotifications(actor) };
  });

export async function markNotificationsRead(ids: number[]) {
  return update((actor) => notifications.markRead(actor, Array.isArray(ids) ? ids.filter(isId) : []));
}

export async function deleteNotification(id: number) {
  return update((actor) => notifications.deleteNotification(actor, isId(id) ? id : 0));
}

export async function deleteAllNotifications() {
  return update((actor) => notifications.deleteAll(actor));
}

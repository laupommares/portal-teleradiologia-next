import { and, desc, eq, inArray } from "drizzle-orm";

import type { NotificationItem } from "@/lib/types";

import { db, notifications, type Executor } from "../db";
import type { Actor } from "../session";
import { formatDateTime } from "../time";

const LIMIT = 15;

export async function push(tx: Executor, userId: number, type: NotificationItem["type"], title: string, content: string) {
  await tx.insert(notifications).values({ userId, type, title, content });
}

export async function listNotifications(actor: Actor): Promise<NotificationItem[]> {
  const rows = await db().select().from(notifications).where(eq(notifications.userId, actor.userId)).orderBy(desc(notifications.id)).limit(LIMIT);
  return rows.map(({ id, type, title, content, read, createdAt }) => ({ id, type, title, content, read, createdAt: formatDateTime(createdAt) }));
}

export async function markRead(actor: Actor, ids: number[]) {
  if (ids.length) await db().update(notifications).set({ read: true }).where(and(eq(notifications.userId, actor.userId), inArray(notifications.id, ids)));
}

export async function deleteNotification(actor: Actor, id: number) {
  await db().delete(notifications).where(and(eq(notifications.userId, actor.userId), eq(notifications.id, id)));
}

export async function deleteAll(actor: Actor) {
  await db().delete(notifications).where(eq(notifications.userId, actor.userId));
}

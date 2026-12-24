import { DateTime } from "luxon";

import type { BatchPeriod } from "@/lib/types";

import { env } from "./env";

export const local = (date: Date) => DateTime.fromJSDate(date, { zone: env().APP_TIMEZONE }).setLocale("es");

export const formatDate = (date: Date) => local(date).toFormat("dd/MM/yy");
export const formatShortDateTime = (date: Date) => local(date).toFormat("dd/MM/yy HH:mm");
export const formatDateTime = (date: Date) => local(date).toFormat("dd/MM/yyyy HH:mm");
export const formatTime = (date: Date) => local(date).toFormat("HH:mm");

function daysAgo(date: DateTime, now: Date) {
  return local(now).startOf("day").diff(date.startOf("day"), "days").days;
}

export function dayLabel(date: Date, now = new Date()): string {
  const day = local(date);
  const ago = Math.round(daysAgo(day, now));
  if (ago === 0) return "Hoy";
  if (ago === 1) return "Ayer";
  return day.toFormat(day.year === local(now).year ? "d 'de' MMMM" : "d 'de' MMMM 'de' yyyy");
}

export function seenLabel(readAt: Date | null, now = new Date()): string {
  if (!readAt) return "Enviado";
  const day = local(readAt);
  const ago = Math.round(daysAgo(day, now));
  const when = ago === 0 ? "hoy" : ago === 1 ? "ayer" : `el ${day.toFormat("dd/MM")}`;
  return `Visto ${when} a las ${day.toFormat("HH:mm")}`;
}

export function periodRange(period: BatchPeriod, now = new Date()): [Date, Date] {
  const today = local(now);
  const [base, unit] = period === "week" ? ([today, "week"] as const) : period === "yesterday" ? ([today.minus({ days: 1 }), "day"] as const) : ([today, "day"] as const);
  return [base.startOf(unit).toJSDate(), base.endOf(unit).toJSDate()];
}

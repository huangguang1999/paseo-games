import type { DailySchedule } from "../../../shared/daily";
import type { DailyText } from "./words";

/** How far a schedule is from its last run to its next, from 0 to 1. */
export function growthOf({ lastRunAt, createdAt, nextRunAt }: Pick<DailySchedule, "lastRunAt" | "createdAt" | "nextRunAt">, now: number): number {
  const start = Date.parse(lastRunAt ?? createdAt);
  const end = Date.parse(nextRunAt ?? "");
  return end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 0;
}

const two = (value: number) => String(value).padStart(2, "0");

export function clockText(at: string): string {
  const date = new Date(at);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** The nearer, the shorter: a time today or tomorrow, a day after that. */
export function whenText({ status, nextRunAt }: Pick<DailySchedule, "status" | "nextRunAt">, now: number, t: DailyText): string {
  if (status !== "active") return t(status);
  if (nextRunAt === null) return "";
  const next = new Date(nextRunAt);
  const day = new Date(now);
  if (next.toDateString() === day.toDateString()) return t("nextToday", { time: clockText(nextRunAt) });
  day.setDate(day.getDate() + 1);
  if (next.toDateString() === day.toDateString()) return t("nextTomorrow", { time: clockText(nextRunAt) });
  return t("nextDate", { date: `${next.getFullYear()}-${two(next.getMonth() + 1)}-${two(next.getDate())}` });
}

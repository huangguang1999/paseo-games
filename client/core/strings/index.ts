import type { PaseoArchiveWarning } from "../world/paseo";
import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";
import { en } from "./en";
import { zh } from "./zh";

/** The same keys as English, in any words. */
type Same<Text> = { readonly [Key in keyof Text]: Text[Key] extends string ? string : Same<Text[Key]> };
export type Translation = Same<typeof en>;

/** The core's words. A game keeps its own in its folder (`GameWords`). */
export const messages = defineTranslations({ resources: { en, zh } });

export type T = ReturnType<typeof useTranslation<typeof en>>["t"];
export const useText = (): T => useTranslation(messages).t;

const MINUTE = 60_000;
/** How long something has lasted, in its largest whole unit. Empty when the start is unknown. */
export function lasted(since: string | null, now: number, t: T): string {
  const start = since === null ? Number.NaN : Date.parse(since);
  if (Number.isNaN(start)) return "";
  const minutes = Math.floor((now - start) / MINUTE);
  if (minutes < 1) return t("lasted.now");
  if (minutes < 60) return t("lasted.minutes", { n: minutes });
  if (minutes < 60 * 24) return t("lasted.hours", { n: Math.floor(minutes / 60) });
  return t("lasted.days", { n: Math.floor(minutes / (60 * 24)) });
}

/** How long ago something was archived. */
export function archivedText(at: string, now: number, t: T): string {
  return now - Date.parse(at) < MINUTE ? t("archivedNow") : t("archivedAgo", { time: lasted(at, now, t) });
}

/** What an archive would lose. The losses Paseo names by code are worded here; a plugin's own and unknown ones stay as they came. */
export function lossText({ message, code, params = {}, plugin }: PaseoArchiveWarning, t: T): string {
  if (plugin) return `${plugin.name}: ${message}`;
  const count = (name: string) => (typeof params[name] === "number" ? params[name] : null);
  const [files, agents, entries] = [count("files"), count("count"), count("entries")];
  if (code === "worktree.uncommitted_changes" && files !== null) return t("losses.files", { files, additions: count("additions") ?? 0, deletions: count("deletions") ?? 0 });
  if (code === "agents.running" && agents !== null) return t("losses.agents", { agents });
  if (code === "directory.not_empty" && entries !== null) return t("losses.entries", { entries });
  return message;
}

const KEY = "paseo-games.news-seen";
const DAY = 86_400_000;
/** Phones keep nothing for a plugin; there it lasts as long as the app runs. */
let kept: number | null = null;

/** The device's last reading time. Without a place to keep it, the one of this run. A missing or unreadable value opens on the last day. */
export function readSeen(now = Date.now()): number {
  try {
    const value = localStorage.getItem(KEY);
    if (value === null) return now - DAY;
    const seen = Date.parse(value);
    return Number.isNaN(seen) ? now - DAY : seen;
  } catch {
    return kept ?? now - DAY;
  }
}

export function writeSeen(at: number): void {
  kept = at;
  try {
    localStorage.setItem(KEY, new Date(at).toISOString());
  } catch {}
}

import type { Season, Time } from "../game";

/** What is kept on this device alone, and what the copies of this plugin on one page agree on. */

/** One choice of a few, kept on this device. The first one stands until the reader picks, and where nothing can be kept. */
function kept<Value extends string>(name: string, values: readonly [Value, ...Value[]]) {
  const key = `paseo-games.${name}`;
  return {
    read(): Value {
      try {
        const stored = localStorage.getItem(key);
        return values.find((value) => value === stored) ?? values[0];
      } catch {
        return values[0];
      }
    },
    write(value: Value): void {
      try {
        localStorage.setItem(key, value);
      } catch {}
      // The browser tells the other windows only; this tells the other copies in this one as well.
      dispatchEvent(new StorageEvent("storage", { key }));
    },
    subscribe(listener: () => void): () => void {
      const heard = (event: StorageEvent) => { if (event.key === key) listener(); };
      addEventListener("storage", heard);
      return () => removeEventListener("storage", heard);
    },
  };
}

export const keptSounds = kept("sounds", ["off", "on"]);
export const keptMode = kept("mode", ["standard", "lite", "full"]);
export const keptTime = kept("time", ["day", "night", "clock"]);
export const keptSeason = kept("season", ["calendar", "spring", "summer", "autumn", "winter"]);
export const keptFont = kept("font", ["pixel", "system"]);
export const keptReader = kept("reader", ["on", "off"]);

const [SUNRISE, SUNSET] = [6, 18];
/** Day or night as picked, or by this device's clock. */
export function timeAt(now: Date): Time {
  const picked = keptTime.read();
  if (picked !== "clock") return picked;
  return now.getHours() >= SUNRISE && now.getHours() < SUNSET ? "day" : "night";
}

const SEASONS = ["winter", "spring", "summer", "autumn"] as const;
/** The season as picked, or by the calendar of the northern half of the world. */
export function seasonAt(now: Date): Season {
  const picked = keptSeason.read();
  return picked === "calendar" ? SEASONS[Math.floor(((now.getMonth() + 1) % 12) / 3)]! : picked;
}

/** Every connected host brings its own copy of this plugin; this is what they share. */
const page = globalThis as { __paseoGamesRingers?: object[]; __paseoGamesWay?: { key: string; left: number; arrived: number | null } };

/** Each copy hears every host's agents. Only the first one on the page rings. */
const ringers = (): object[] => (page.__paseoGamesRingers ??= []);

export function joinRingers(me: object): () => void {
  ringers().push(me);
  return () => { ringers().splice(ringers().indexOf(me), 1); };
}

export function mayRing(me: object): boolean {
  return ringers()[0] === me && keptSounds.read() === "on";
}

/** A place that has not opened by then was not opened from the map. */
const WAY_MS = 5_000;

/** The reader leaves the map for a place. */
export function setOut(key: string): void {
  page.__paseoGamesWay = { key, left: Date.now(), arrived: null };
}

/**
 * When the reader who came from the map arrived in this place: the first time
 * a strip asks. Null for one who came another way. Kept, for a strip is taken
 * down and put up again while its workspace opens.
 */
export function arrivedAt(key: string): number | null {
  const way = page.__paseoGamesWay;
  if (way?.key !== key) return null;
  const now = Date.now();
  if (way.arrived === null && now - way.left < WAY_MS) way.arrived = now;
  return way.arrived;
}

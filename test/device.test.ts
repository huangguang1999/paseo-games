import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arrivedAt, keptFont, keptMode, keptReader, keptSeason, keptSounds, keptTime, seasonAt, setOut, timeAt } from "../client/core/web/device";
import { readSeen, writeSeen } from "../client/core/web/seen";

describe("what is kept on this device", () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    stored.clear();
    const page = new EventTarget();
    vi.stubGlobal("localStorage", { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value) });
    vi.stubGlobal("StorageEvent", function (type: string, { key }: { key: string }) { return Object.assign(new Event(type), { key }); });
    for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"] as const) vi.stubGlobal(name, page[name].bind(page));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("starts in standard mode, by day, in the pixel font, with a figure of the reader and without sounds", () => {
    expect([keptMode.read(), keptTime.read(), keptFont.read(), keptReader.read(), keptSounds.read()]).toEqual(["standard", "day", "pixel", "on", "off"]);
    stored.set("paseo-games.mode", "gone");
    expect(keptMode.read()).toBe("standard");
  });

  it("tells every copy on the page of its own changes only", () => {
    const [mode, time] = [vi.fn(), vi.fn()];
    const stop = keptMode.subscribe(mode);
    keptTime.subscribe(time);
    keptMode.write("lite");
    expect(keptMode.read()).toBe("lite");
    expect([mode.mock.calls.length, time.mock.calls.length]).toEqual([1, 0]);
    stop();
    keptMode.write("full");
    expect(mode).toHaveBeenCalledTimes(1);
  });

  it("goes by the clock only when asked to", () => {
    const at = (hour: number) => timeAt(new Date(2026, 5, 1, hour, 59));
    expect([at(5), at(12)]).toEqual(["day", "day"]);
    keptTime.write("clock");
    expect([0, 5, 6, 17, 18, 23].map(at)).toEqual(["night", "night", "day", "day", "night", "night"]);
    keptTime.write("night");
    expect(at(12)).toBe("night");
  });

  it("goes by the month until a season is picked", () => {
    const at = (month: number) => seasonAt(new Date(2026, month - 1, 28));
    expect([12, 1, 2, 3, 5, 6, 8, 9, 11].map(at)).toEqual(["winter", "winter", "winter", "spring", "spring", "summer", "summer", "autumn", "autumn"]);
    keptSeason.write("summer");
    expect(at(1)).toBe("summer");
  });

  it("keeps the first choice where nothing can be kept", () => {
    vi.stubGlobal("localStorage", undefined);
    keptMode.write("full");
    expect(keptMode.read()).toBe("standard");
  });

  it("knows when the news was last read, for this run only where nothing can be kept", () => {
    const [now, day] = [Date.UTC(2026, 0, 2), 86_400_000];
    expect(readSeen(now)).toBe(now - day);
    writeSeen(now - 5);
    expect(readSeen(now)).toBe(now - 5);
    stored.set("paseo-games.news-seen", "gone");
    expect(readSeen(now)).toBe(now - day);
    vi.stubGlobal("localStorage", undefined);
    expect(readSeen(now)).toBe(now - 5);
  });
});

describe("the way from the map", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("leads to the one place that was opened, and is walked once", () => {
    setOut("a");
    vi.advanceTimersByTime(300);
    const arrived = Date.now();
    expect([arrivedAt("b"), arrivedAt("a")]).toEqual([null, arrived]);
    // The strip put up again, and the place opened from elsewhere later.
    vi.advanceTimersByTime(60_000);
    expect(arrivedAt("a")).toBe(arrived);
    setOut("a");
    expect(arrivedAt("a")).toBe(Date.now());
  });

  it("is forgotten when the place does not open", () => {
    setOut("a");
    vi.advanceTimersByTime(60_000);
    expect(arrivedAt("a")).toBeNull();
  });
});

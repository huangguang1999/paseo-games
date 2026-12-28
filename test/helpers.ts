import { createInstance } from "i18next";
import { plotHeight, plotRows, plotSpan, plotWidth } from "../client/core/game";
import { createRaster, type Raster } from "../client/core/picture/raster";
import type { Place, Worker } from "../client/core/world/place";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast of two hex colours. */
export function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export const aWorker = (id: string, fields: Partial<Worker> = {}): Worker => ({ id, kind: "claude", stage: "working", open: true, action: null, stamina: null, asleep: false, machines: 0, tasks: null, queued: 0, failures: 0, ...fields });
export const aPlace = (fields: Partial<Place> = {}): Place => ({
  seed: 7, family: 11, state: "running", wait: 0, worktree: false, pinned: false, workers: [], errands: { out: 0, home: 0 }, setup: null, water: null, heartbeats: 0, ...fields,
});

/** An empty picture as large as this place needs on a map with room for three side by side. */
export function plotRaster({ workers }: Place): Raster {
  const span = plotSpan(workers.length, 3);
  return createRaster(plotWidth(span), plotHeight(plotRows(workers.length, span)));
}

/** Words as Paseo's own engine (i18next) reads them. */
export function speak<Say>({ resources }: { resources: object }, lng: string): Say {
  const engine = createInstance();
  void engine.init({ lng, fallbackLng: "en", initAsync: false, interpolation: { escapeValue: false }, resources: Object.fromEntries(Object.entries(resources).map(([key, translation]) => [key, { translation }])) });
  return ((key: string, options?: object) => engine.t(key, options as never)) as unknown as Say;
}

import type { Raster } from "../../../core/picture/raster";
import type { Place } from "../../../core/world/place";
import { CROPS, INKS, OUTLINE, RIPE } from "../sprites";

export const FIELD = { x: 42, y: 24, columns: 5, rows: 3, cell: 10 } as const;

export function crop(raster: Raster, plot: Place, x: number, bottom: number, at: number): void {
  if (plot.state === "done") return;
  const ripe = RIPE[(plot.family >>> 3) % RIPE.length]!;
  if (plot.state === "attention") return raster.sprite(ripe.rows, x, bottom - ripe.rows.length, { ...INKS, ...ripe.inks }, { outline: OUTLINE });
  const rows = plot.state === "failed" ? CROPS.withered : at % 3 === 0 ? CROPS.sprout : CROPS.grown;
  raster.sprite(rows, x, bottom - rows.length, INKS);
}

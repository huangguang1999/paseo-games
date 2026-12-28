import { PACK_STEPS, type Season, type Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import type { Place } from "../../../core/world/place";
import { shippingCrate } from "./crate";
import { paintPlot } from "./plot";

export function packPlot(raster: Raster, plot: Place, step: number, time: Time, season: Season): void {
  if (step < PACK_STEPS - 1) {
    paintPlot(raster, plot, step, time, season, false, step);
    return;
  }
  raster.clear();
  shippingCrate(raster, plot, step);
  if (time === "night") raster.night();
}

import { LINK, type Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { DOOR, path } from "./path";

export function paintLink(raster: Raster, time: Time): void {
  raster.clear();
  const steps = Math.ceil(LINK.width / DOOR.step);
  path(raster, LINK.width, -steps, 0);
  if (time === "night") raster.night();
}

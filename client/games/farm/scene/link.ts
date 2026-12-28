import { LINK, type Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";

/** Three boards laid across the way between two fields. */
export function paintLink(raster: Raster, time: Time): void {
  raster.clear();
  const middle = LINK.height - 14;
  raster.rect(0, middle - 1, LINK.width, 11, OUTLINE);
  for (let board = 0; board < 3; board += 1) {
    raster.rect(0, middle + board * 3, LINK.width, 2, "#c98a4b");
    raster.rect(0, middle + board * 3, LINK.width, 1, "#e8bd80");
  }
  if (time === "night") raster.night();
}

import type { Raster } from "../../../core/picture/raster";
import type { Errands } from "../../../core/world/place";
import { INKS, OUTLINE } from "../sprites";

const PERCHED = [
  "...SS...",
  "..SSSSo.",
  ".SSSSSS.",
  "SSSSSSS.",
  ".SSSSS..",
  "S..s.s..",
  "...s.s..",
];
const WINGS_UP = [
  "....S.....",
  "...SSS....",
  "..SSSS....",
  "SSSSSSSSo.",
  ".SSSSSS...",
  "..S.......",
  "..........",
];
const WINGS_DOWN = [
  "..........",
  "..........",
  "....S.....",
  "SSSSSSSSo.",
  ".SSSSSS...",
  "...SSS....",
  "....S.....",
];

function coop(raster: Raster, x: number, y: number): void {
  raster.rect(x + 2, y + 7, 1, 2, OUTLINE);
  raster.rect(x + 7, y + 7, 1, 2, OUTLINE);
  raster.rect(x + 3, y, 4, 1, OUTLINE);
  raster.rect(x + 1, y + 1, 8, 1, OUTLINE);
  raster.rect(x, y + 2, 10, 6, OUTLINE);
  raster.rect(x + 2, y + 1, 6, 1, "#a8652f");
  raster.rect(x + 1, y + 3, 8, 4, "#e8bd80");
  raster.rect(x + 2, y + 4, 2, 2, "#6b3a1f");
  raster.rect(x + 6, y + 4, 2, 2, "#6b3a1f");
  raster.rect(x + 1, y + 6, 8, 1, "#a8652f");
}

function flying(raster: Raster, x: number, y: number, travel: number, tick: number): void {
  const phase = tick % (travel * 2);
  const offset = phase <= travel ? phase : travel * 2 - phase;
  raster.sprite(tick % 2 === 0 ? WINGS_UP : WINGS_DOWN, x + offset, y + (Math.floor(tick / 4) % 2), INKS, { outline: OUTLINE, flip: phase > travel });
}

export function pigeons(raster: Raster, errands: Errands, view: "plot" | "strip", tick: number): void {
  if (errands.out + errands.home <= 0) return;
  const [x, y] = view === "plot" ? [raster.width - 30, 5] : [39, 23];
  coop(raster, x, y);
  if (errands.home > 0) raster.sprite(PERCHED, x - 3, y - 6, INKS, { outline: OUTLINE, flip: true });
  if (errands.home > 1) raster.sprite(PERCHED, x + 4, y - 6, INKS, { outline: OUTLINE });
  if (errands.out > 0) {
    if (view === "plot") flying(raster, 14, 2, 14, tick);
    else flying(raster, 32, 3, 10, tick);
  }
}

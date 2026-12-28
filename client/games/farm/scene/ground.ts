import { GROUND_TILE, HOME, PLOT, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { farmhouse } from "../backdrop/buildings";
import { pine, tree } from "../backdrop/nature";
import { BUSH, FLOWERS, INKS, OUTLINE, ROCK, STUMP } from "../sprites";

export const GRASS = "#8fce5e";

export function paintGrass(raster: Raster, time: Time): void {
  raster.rect(0, 0, GROUND_TILE, GROUND_TILE, GRASS);
  const roll = dice(20261228);
  for (let at = 0; at < 26; at += 1) {
    const x = roll(GROUND_TILE);
    const y = roll(GROUND_TILE);
    const color = at % 3 === 0 ? "#a4dc72" : "#7dbf4f";
    for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot((x + dx) % GROUND_TILE, (y + dy) % GROUND_TILE, color);
  }
  if (time === "night") raster.night();
}

export const EARTH: Readonly<Record<Time, string>> = { day: "#d9bd86", night: "#463d55" };

export function paintEarth(raster: Raster, time: Time): void {
  raster.rect(0, 0, GROUND_TILE, GROUND_TILE, EARTH[time]);
  const roll = dice(20261229);
  const [dark, light] = time === "day" ? ["#c9a76b", "#e8d3a4"] : ["#3b3349", "#544a66"];
  for (let at = 0; at < 88; at += 1) raster.dot(roll(GROUND_TILE), roll(GROUND_TILE), at % 2 ? dark! : light!);
}

/** A meadow with a few trees, where the next field may be dug. */
export function paintFree(raster: Raster, seed: number, time: Time): void {
  raster.clear();
  const { width, height } = raster;
  const top = PLOT.head;
  raster.rect(1, top, width - 2, height - top, "#6fae45");
  raster.rect(0, top + 1, width, height - top - 2, "#6fae45");
  raster.rect(1, top + 1, width - 2, height - top - 2, GRASS);
  const roll = dice(seed);
  for (let at = 0; at < (width * (height - top)) / 70; at += 1) {
    const [x, y] = [2 + roll(width - 6), top + 2 + roll(height - top - 5)];
    for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot(x + dx, y + dy, at % 3 ? "#7dbf4f" : "#a4dc72");
  }
  for (let x = 18 + roll(10); x < width - 16; x += 34 + roll(26)) {
    if (roll(3) === 0) pine(raster, x, height - 5, 18, seed + x);
    else tree(raster, x, height - 5, 9 + roll(3), seed + x);
    const [thing, dy] = [[BUSH, 9], [ROCK, 7], [STUMP, 8], [FLOWERS[roll(4)]!, 6]][roll(4)] as [typeof BUSH, number];
    raster.sprite(thing, Math.min(x + 12, width - 13), height - dy, INKS, thing.length > 2 ? { outline: OUTLINE } : {});
  }
  if (time === "night") raster.night();
}

export function paintHome(raster: Raster, time: Time): void {
  raster.clear();
  pine(raster, 112, HOME.height - 5, 26, 9);
  farmhouse(raster, 8, HOME.height - 5, time === "night");
  if (time === "night") raster.night();
}

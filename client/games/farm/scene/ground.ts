import { GROUND_TILE, HOME, PLOT, type Season, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { farmhouse } from "../backdrop/buildings";
import { pine, snowOnRock, snowOnStump, tree } from "../backdrop/nature";
import { crownOf, SEASONS } from "../seasons";
import { BUSH, FLOWERS, INKS, OUTLINE, ROCK, STUMP } from "../sprites";

export const GRASS = SEASONS.summer.grass;

export function paintGrass(raster: Raster, time: Time, season: Season = "summer"): void {
  const s = SEASONS[season];
  raster.rect(0, 0, GROUND_TILE, GROUND_TILE, s.grass);
  const roll = dice(20261228);
  const specks = season === "winter";
  for (let at = 0; at < 26; at += 1) {
    const x = roll(GROUND_TILE);
    const y = roll(GROUND_TILE);
    const color = at % 3 === 0 ? s.tuftLight : s.tuftDark;
    if (specks) {
      raster.dot(x, y, color);
      if (at % 5 === 0) raster.dot((x + 1) % GROUND_TILE, y, color);
    } else {
      for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot((x + dx) % GROUND_TILE, (y + dy) % GROUND_TILE, color);
    }
  }
  if (s.fallenLeaves.length > 0) {
    for (let at = 0; at < 3; at += 1) {
      raster.dot(roll(GROUND_TILE), roll(GROUND_TILE), s.fallenLeaves[roll(s.fallenLeaves.length)]!);
    }
  }
  if (time === "night") raster.night();
}

export const EARTH: Readonly<Record<Time, string>> = { day: "#d9bd86", night: "#463d55" };

export function paintEarth(raster: Raster, time: Time, season: Season = "summer"): void {
  raster.rect(0, 0, GROUND_TILE, GROUND_TILE, EARTH[time]);
  const roll = dice(20261229);
  const [dark, light] = time === "day" ? ["#c9a76b", "#e8d3a4"] : ["#3b3349", "#544a66"];
  for (let at = 0; at < 88; at += 1) raster.dot(roll(GROUND_TILE), roll(GROUND_TILE), at % 2 ? dark! : light!);
  const frost = SEASONS[season].earthFrost;
  if (frost) for (let at = 0; at < 14; at += 1) raster.dot(roll(GROUND_TILE), roll(GROUND_TILE), frost[time]);
}

/** A meadow with a few trees, where the next field may be dug. */
export function paintFree(raster: Raster, seed: number, time: Time, season: Season = "summer"): void {
  const s = SEASONS[season];
  raster.clear();
  const { width, height } = raster;
  const top = PLOT.head;
  raster.rect(1, top, width - 2, height - top, s.grassEdge);
  raster.rect(0, top + 1, width, height - top - 2, s.grassEdge);
  raster.rect(1, top + 1, width - 2, height - top - 2, s.grass);
  const roll = dice(seed);
  const specks = season === "winter";
  for (let at = 0; at < (width * (height - top)) / 70; at += 1) {
    const [x, y] = [2 + roll(width - 6), top + 2 + roll(height - top - 5)];
    const color = at % 3 ? s.tuftDark : s.tuftLight;
    if (specks) {
      raster.dot(x, y, color);
      if (at % 4 === 0) raster.dot(x + 1, y, color);
    } else {
      for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot(x + dx, y + dy, color);
    }
  }
  for (let x = 18 + roll(10); x < width - 16; x += 34 + roll(26)) {
    if (roll(3) === 0) pine(raster, x, height - 5, 18, seed + x, season);
    else tree(raster, x, height - 5, 9 + roll(3), seed + x, crownOf(s, seed + x), undefined, season);
    const flower = FLOWERS[roll(4)]!;
    const pick = roll(4);
    const [thing, dy] = [[BUSH, 9], [ROCK, 7], [STUMP, 8], [flower, 6]][pick] as [typeof BUSH, number];
    const [px, py] = [Math.min(x + 12, width - 13), height - dy];
    if (pick < 3 || s.flowerScale > 0) {
      raster.sprite(thing, px, py, pick === 0 ? { ...INKS, ...s.bushInks } : INKS, thing.length > 2 ? { outline: OUTLINE } : {});
      if (season === "winter" && pick === 1) snowOnRock(raster, px, py, s.snow);
      if (season === "winter" && pick === 2) snowOnStump(raster, px, py, s.snow);
    }
  }
  if (s.flowerScale > 1) {
    for (let at = 0; at < Math.max(3, Math.round(width / 24)); at += 1) {
      raster.sprite(FLOWERS[roll(4)]!, 4 + roll(width - 10), top + 4 + roll(height - top - 11), INKS);
    }
  } else if (s.fallenLeaves.length > 0) {
    for (let at = 0; at < Math.max(3, Math.round(width / 26)); at += 1) {
      raster.rect(4 + roll(width - 10), top + 4 + roll(height - top - 9), 2, 1, s.fallenLeaves[roll(s.fallenLeaves.length)]!);
    }
  }
  if (time === "night") raster.night();
}

export function paintHome(raster: Raster, time: Time, season: Season = "summer"): void {
  raster.clear();
  pine(raster, 112, HOME.height - 5, 26, 9, season);
  farmhouse(raster, 8, HOME.height - 5, time === "night", season);
  if (time === "night") raster.night();
}

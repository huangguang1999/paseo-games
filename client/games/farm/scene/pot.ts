import type { Pot, Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { INKS, OUTLINE, RIPE } from "../sprites";

const SPROUT = [
  ".GG..GG.",
  "GGGggGGG",
  ".GGggGG.",
  "...gg...",
  "...gg...",
];
const YOUNG = [
  "...GG..GG...",
  "..GGGggGGG..",
  "...GGggGG...",
  ".GG..gg..GG.",
  "GGGG.gg.GGGG",
  ".GGGGggGGGG.",
  "...GGggGG...",
  ".....gg.....",
  ".....gg.....",
];
const BUSH = [
  ".....GGGGGG.....",
  "...GGGGGGGGGG...",
  "..GGGgGGGGgGGG..",
  ".GGGgGGGGGGgGGG.",
  ".GGGGGGgGGGGGGG.",
  "GGGGGGGGgGGGGGGG",
  "GGgGGGGGGGGGgGGG",
  "GGGgGGGGGGGgGGGG",
  ".GGGGGgGGGGGGGg.",
  ".gGGGGGgGGGGGgg.",
  "..ggGGGGGGGggg..",
  "....gggggggg....",
  "......gggg......",
];
const WILTED = [
  "......BB..BB......",
  "....ByyyBByyyB....",
  "...ByyB.bb.ByyB...",
  "..ByyB..bb..ByyB..",
  "..ByB...bb...ByB..",
  ".ByyB...bb...ByyB.",
  ".ByB....bb....ByB.",
  ".yyB....bb....Byy.",
  ".yB.....bb.....By.",
  "........bb........",
  "........bb........",
];

function growing(raster: Raster, { seed, grown }: Pot): void {
  const stage = Math.min(3, Math.floor(Math.max(0, grown) * 4));
  if (stage === 0) return raster.sprite(SPROUT, 8, 12, INKS, { outline: OUTLINE });
  if (stage === 1) return raster.sprite(YOUNG, 6, 8, INKS, { outline: OUTLINE });
  raster.sprite(BUSH, 4, 4, INKS, { outline: OUTLINE });
  const ripe = RIPE[(seed >>> 0) % RIPE.length]!;
  if (stage === 3) return raster.sprite(ripe.rows, 8, 8, { ...INKS, ...ripe.inks }, { outline: OUTLINE });
  for (const [x, y] of [[8, 7], [14, 8], [10, 12]] as const) raster.rect(x, y, 2, 2, ripe.inks.V ?? "#ffe07a");
}

export function paintPot(raster: Raster, pot: Pot, tick: number, time: Time): void {
  raster.clear();
  if (pot.paused) raster.sprite(WILTED, 3, 6, INKS, { outline: OUTLINE });
  else {
    growing(raster, pot);
    if (tick % 24 < 8) raster.dot(12, 1 + tick % 24, "#7cc3ec");
  }
  raster.rect(4, 17, 16, 4, OUTLINE);
  raster.rect(5, 18, 14, 2, pot.paused ? "#a8652f" : "#6b431f");
  raster.rect(5, 20, 14, 1, "#d9772a");
  if (pot.paused) {
    for (const [x, y] of [[7, 18], [8, 19], [9, 18], [14, 19], [15, 18], [16, 19]] as const) raster.dot(x, y, OUTLINE);
  }
  raster.rect(6, 21, 12, 7, OUTLINE);
  raster.rect(7, 22, 10, 5, "#a8652f");
  raster.rect(8, 22, 2, 4, "#d9772a");
  raster.rect(8, 27, 8, 1, "#6b3a1f");
  if (time === "night") raster.night();
}

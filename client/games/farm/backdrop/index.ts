import type { Season, Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { bushCrownOf, crownOf, SEASONS } from "../seasons";
import { CLOTHES, CROPS, INKS, MAILBOX, OUTLINE, PERSON, RIPE, ROCK, STUMP, TOOLS } from "../sprites";
import { bridge, farmhouse, plume, rails, windmill } from "./buildings";
import { bush, cloud, farTree, flowers, meadow, pine, ridge, river, sky, snowOnRock, snowOnStump, stars, trail, tree, wave, type River } from "./nature";

const LINED = { outline: OUTLINE } as const;
const HORIZON = 92;
const BED = { columns: 6, rows: 3, cell: 12, row: 13 } as const;
/** What grows in each bed, by its number in `RIPE`; null is still green. */
const BEDS: ReadonlyArray<readonly [number | null, number]> = [[2, null], [4, 0], [1, 5], [3, 2]].map(([upper, lower]) => [upper!, lower!] as const);

const SCARECROW = [
  "....BBBB....", "...BBBBBB...", "..bbbbbbbb..", "....wwww....", "....wkwk....", "....wwww....", "wB.RRRRRR.Bw",
  "BBRRYRRYRRBB", "...RRRRRR...", "...RRYYRR...", "....RRRR....", ".....Bb.....", ".....Bb.....", ".....Bb.....",
];

function bed(raster: Raster, x: number, y: number, ripe: number | null): void {
  const [width, height] = [BED.columns * BED.cell + 6, BED.rows * BED.row + 6];
  raster.rect(x - 1, y - 1, width + 2, height + 2, "#5b3a1c");
  raster.rect(x, y, width, height, "#8d5c33");
  for (let row = 0; row < BED.rows; row += 1) {
    const bottom = y + 12 + row * BED.row;
    raster.rect(x + 2, bottom - 3, width - 4, 5, "#744a26");
    raster.rect(x + 2, bottom - 3, width - 4, 1, "#a87544");
    for (let column = 0; column < BED.columns; column += 1) {
      const left = x + 5 + column * BED.cell;
      if (ripe === null) {
        const rows = (row * BED.columns + column) % 3 === 0 ? CROPS.sprout : CROPS.grown;
        raster.sprite(rows, left, bottom - rows.length + 1, INKS, LINED);
      } else {
        const { rows, inks } = RIPE[ripe]!;
        raster.sprite(rows, left, bottom - rows.length, { ...INKS, ...inks }, LINED);
      }
    }
  }
}

function farmhand(raster: Raster, who: keyof typeof CLOTHES, pose: keyof typeof PERSON, x: number, y: number, tool?: keyof typeof TOOLS): void {
  raster.sprite(PERSON[pose], x, y, { ...INKS, ...CLOTHES[who] }, LINED);
  if (tool) raster.sprite(TOOLS[tool], x + 9, y + 1, INKS, LINED);
}

const STREAM: River = {
  from: 95,
  to: 268,
  middle: (y) => 520 + 158 * ((y - HORIZON) / 150) ** 1.7 + 12 * Math.sin((y - HORIZON) / 24),
  width: (y) => 7 + 40 * ((y - HORIZON) / 150) ** 0.9,
};
const CROSSING = 160;

/**
 * The farm in its valley. The page crops it: a square window loses 90 pixels at
 * either side, a header shows only the top 20 rows, and the middle lies under the
 * form of a new workspace. So the house and the beds stand low and well inside.
 */
export function paintBackdrop(raster: Raster, time: Time, season: Season = "summer"): void {
  const s = SEASONS[season];
  raster.clear();
  sky(raster, 74, ["#6fb9e8", "#8fcdf0", "#b5e0f2", "#dcecdc", "#fbe3b4", "#fbd49a"]);
  if (time === "night") stars(raster, 44, 5);
  for (const [x, y, width, seed] of [[40, 15, 62, 3], [178, 25, 44, 8], [300, 12, 74, 5], [452, 22, 50, 11], [566, 14, 60, 4]] as const) cloud(raster, x, y, width, seed);
  ridge(raster, { base: 70, height: 40, step: 46, seed: 31, bottom: HORIZON, sharp: 1.5, shade: s.farRidge[0], light: s.farRidge[1] });
  ridge(raster, { base: 78, height: 24, step: 34, seed: 12, bottom: 96, shade: s.midRidge[0], light: s.midRidge[1] });
  const hills = ridge(raster, { base: 84, height: 14, step: 60, seed: 77, bottom: 110, shade: s.hills[0], light: s.hills[1] });
  for (let at = 0; at < 46; at += 1) {
    const x = 6 + at * 14 + (at * 7) % 9;
    // The river comes out here.
    if (x <= 470 || x >= 520) farTree(raster, x, hills(x) + 4 + (at * 5) % 7, at, season);
  }
  windmill(raster, 412, 84, season);
  const edge = wave(4, 80);
  meadow(raster, (x) => Math.round(HORIZON + edge(x) * 8), 9, season);

  river(raster, STREAM, 3, season);
  const [left, span] = [Math.round(STREAM.middle(CROSSING) - STREAM.width(CROSSING) / 2) - 9, Math.round(STREAM.width(CROSSING)) + 18];
  trail(raster, [[146, 326], [176, 344], [250, 352], [330, 362]], 9, 6, season);
  trail(raster, [[left + 4, 168], [470, 184], [436, 206], [428, 268]], 7, 8, season);
  trail(raster, [[left + 46, 168], [610, 160], [650, 166]], 7, 9, season);
  bridge(raster, left, CROSSING, span, season);
  if (s.flowerScale > 1) {
    for (const [x, y, width, height, count, seed] of [
      [18, 174, 150, 56, 14, 31], [210, 118, 220, 110, 22, 32], [22, 268, 72, 48, 11, 33], [216, 250, 110, 72, 14, 34], [464, 192, 140, 44, 12, 35],
    ] as const) flowers(raster, x, y, width, height, count, seed, season);
  }

  for (const [x, y, size, seed] of [
    [20, 116, 15, 1], [66, 112, 14, 2], [110, 116, 14, 3], [152, 112, 13, 4], [188, 140, 14, 13], [146, 148, 16, 8], [6, 150, 18, 5], [52, 152, 18, 6], [100, 152, 17, 7],
  ] as const) tree(raster, x, y, size, seed, crownOf(s, seed), s.fruit, season);
  rails(raster, -4, 160, 176, season);
  for (const [x, y, size, seed] of [[470, 116, 20, 1], [488, 124, 24, 2], [604, 120, 26, 3], [628, 132, 30, 4]] as const) pine(raster, x, y, size, seed, season);
  tree(raster, 78, 236, 15, 23, crownOf(s, 23), undefined, season);
  tree(raster, 40, 256, 19, 22, crownOf(s, 22, true), undefined, season);

  farmhouse(raster, 102, 322, time === "night", season);
  plume(raster, 171, 236);
  raster.sprite(MAILBOX, 204, 326, INKS, LINED);
  raster.sprite(STUMP, 246, 330, INKS, LINED);
  raster.sprite(ROCK, 300, 336, INKS, LINED);
  if (season === "winter") {
    snowOnStump(raster, 246, 330, s.snow);
    snowOnRock(raster, 300, 336, s.snow);
  }
  bush(raster, 94, 326, 10, 4, bushCrownOf(s, 4), s.fruit);
  bush(raster, 198, 318, 8, 5, bushCrownOf(s, 5, true));
  for (const [x, y, width, height, count, seed] of [
    [104, 330, 34, 8, 10, 3], [20, 270, 60, 30, 9, 21], [200, 300, 60, 40, 8, 12], [470, 200, 50, 30, 9, 15], [250, 120, 160, 60, 10, 18],
  ] as const) flowers(raster, x, y, width, height, count, seed, season);

  rails(raster, 358, 244, 56, season);
  rails(raster, 442, 244, 204, season);
  BEDS.forEach((crops, column) => crops.forEach((ripe, row) => bed(raster, 366 + column * 86, 262 + row * 50, ripe)));
  raster.sprite(SCARECROW, 336, 290, INKS, LINED);
  farmhand(raster, "claude", "stand", 384, 292, "can");
  farmhand(raster, "gemini", "raise", 492, 290, "hoe");
  farmhand(raster, "kimi", "walk1", 222, 330);

  tree(raster, 8, 346, 26, 41, crownOf(s, 41), undefined, season);
  bush(raster, 62, 364, 15, 44, bushCrownOf(s, 44, true), s.fruit);
  bush(raster, 238, 366, 12, 43, bushCrownOf(s, 43));
  if (time === "night") raster.night();
}

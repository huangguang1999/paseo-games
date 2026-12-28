// Paints assets/icon.png, the plugin's own icon, from the farm's drawings: `npm run icon`.

import { writeFileSync } from "node:fs";
import { pngUri } from "../client/core/picture/png";
import { createRaster } from "../client/core/picture/raster";
import { farmhouse } from "../client/games/farm/backdrop/buildings";
import { oval, tree } from "../client/games/farm/backdrop/nature";
import { SEASONS } from "../client/games/farm/seasons";
import { INKS, OUTLINE, RIPE } from "../client/games/farm/sprites";

const SIZE = 128;
const SCALE = 4;
const ROUND = 24;
const FRAME = 5;

const raster = createRaster(SIZE, SIZE);
raster.rect(0, 0, SIZE, 35, "#8fcdf0");
raster.rect(0, 35, SIZE, 23, "#b5e0f2");
raster.rect(0, 58, SIZE, 1, "#b6e486");
raster.rect(0, 59, SIZE, 69, "#8fce5e");
oval(raster, 24, 64, 36, 14, "#8bbf6a");
oval(raster, 104, 66, 40, 16, "#7bb648");
raster.rect(0, 64, SIZE, 64, "#8fce5e");
for (const [x, y] of [[14, 22], [86, 16]] as const) {
  raster.rect(x, y, 26, 4, "#fffdf6");
  raster.rect(x + 5, y - 3, 14, 3, "#fffdf6");
  raster.rect(x, y + 4, 26, 1, "#dfeaf2");
}
tree(raster, 106, 78, 17, 3, SEASONS.summer.leaf, SEASONS.summer.fruit, "summer");
farmhouse(raster, 12, 92, false, "summer");
raster.rect(0, 99, SIZE, 1, "#5b3a1c");
raster.rect(0, 100, SIZE, 12, "#8d5c33");
raster.rect(0, 112, SIZE, 1, "#a87544");
raster.rect(0, 113, SIZE, 15, "#744a26");
for (let at = 0; at < 8; at += 1) {
  const { rows, inks } = RIPE[[0, 1, 4, 2][at % 4]!]!;
  raster.sprite(rows, 17 + at * 12, 105, { ...INKS, ...inks }, { outline: OUTLINE });
}

/** Inside the icon's round shape, `inset` pixels from its edge. */
function inside(x: number, y: number, inset: number): boolean {
  const [across, down] = [Math.min(x, SIZE - 1 - x) - inset, Math.min(y, SIZE - 1 - y) - inset];
  const round = ROUND - inset;
  if (across < 0 || down < 0) return false;
  return across >= round || down >= round || (round - across - 0.5) ** 2 + (round - down - 0.5) ** 2 <= round ** 2;
}
for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
  if (inside(x, y, FRAME + 2)) continue;
  if (!inside(x, y, 0)) raster.data.fill(0, (y * SIZE + x) * 4, (y * SIZE + x + 1) * 4);
  else if (!inside(x, y, 1) || inside(x, y, FRAME + 1)) raster.dot(x, y, "#3a2010");
  else raster.dot(x, y, inside(x, y, 2) ? "#9a5a28" : x + y < SIZE ? "#dba05c" : "#74401c");
}
writeFileSync("assets/icon.png", Buffer.from(pngUri(raster, SCALE).split(",")[1]!, "base64"));

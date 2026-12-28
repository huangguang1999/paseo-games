import { GROUND_TILE, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";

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

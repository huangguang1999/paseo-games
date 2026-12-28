import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";

/** Clouds by where they hang, each a row of puffs on one flat base: left end, base, and the puffs' heights. */
const CLOUDS = [[1, 41, [4, 7, 9, 6]], [42, 33, [5, 8, 6, 9, 4]], [22, 60, [4, 8, 10, 7, 4]]] as const;

/** Mist over a farm whose host is away: its colours fade and clouds hang before it, all inside the picture. */
export function mist(raster: Raster, seed: number): void {
  const { data, width, height } = raster;
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3] === 0) continue;
    data[at] = data[at]! * 0.55 + 100;
    data[at + 1] = data[at + 1]! * 0.55 + 105;
    data[at + 2] = data[at + 2]! * 0.55 + 107;
  }
  const roll = dice(seed);
  for (const [left, bottom, puffs] of CLOUDS) {
    const covered = new Set<number>();
    const [shiftX, shiftY] = [roll(5), roll(4)];
    let x = left + shiftX;
    for (const high of puffs) {
      for (let dy = 0; dy < high; dy += 1) {
        const half = Math.round(Math.sqrt(high * high - dy * dy)) + 1;
        for (let dx = -half; dx <= half; dx += 1) {
          const [px, py] = [x + half + dx, bottom + shiftY - dy];
          if (px > 0 && py > 0 && px < width - 1 && py < height - 1) covered.add(py * width + px);
        }
      }
      x += high + 2;
    }
    for (const at of covered) {
      const [px, py] = [at % width, Math.floor(at / width)];
      const edge = !covered.has(at - 1) || !covered.has(at + 1) || !covered.has(at - width) || !covered.has(at + width);
      raster.dot(px, py, edge ? "#a9bcc6" : !covered.has(at + 3 * width) ? "#d3e0e6" : "#f7fafa");
    }
  }
}

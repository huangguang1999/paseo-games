import type { Raster } from "../../../core/picture/raster";
import { INKS, OUTLINE, SMOKE } from "../sprites";

export const ROOFS = [["#e2573c", "#a8321f"], ["#4f86c9", "#2f5a94"], ["#5fa84f", "#3a7432"], ["#d99a35", "#a56b1a"], ["#a46bc0", "#734288"], ["#cf6f8f", "#94435f"]] as const;

export function house(raster: Raster, x: number, y: number, family: number, lit: boolean): void {
  const [light, dark] = ROOFS[family % ROOFS.length]!;
  raster.rect(x + 20, y, 5, 8, OUTLINE);
  raster.rect(x + 21, y + 1, 3, 7, "#a7a2b0");
  raster.rect(x + 3, y + 11, 24, 13, OUTLINE);
  raster.rect(x + 4, y + 12, 22, 11, "#d9a566");
  for (let row = y + 14; row < y + 23; row += 3) raster.rect(x + 4, row, 22, 1, "#bd8346");
  for (let row = 0; row < 11; row += 1) {
    const half = Math.min(15, 9 + row);
    raster.rect(x + 15 - half, y + 2 + row, half * 2, 1, row === 0 || row === 10 ? OUTLINE : row % 3 === 0 ? dark : light);
    raster.dot(x + 15 - half, y + 2 + row, OUTLINE);
    raster.dot(x + 14 + half, y + 2 + row, OUTLINE);
  }
  raster.rect(x + 12, y + 15, 7, 9, OUTLINE);
  raster.rect(x + 13, y + 16, 5, 8, "#8a4f28");
  raster.dot(x + 16, y + 20, "#ffd76a");
  for (const window of [x + 6, x + 21]) {
    raster.rect(window - 1, y + 14, 5, 6, OUTLINE);
    raster.rect(window, y + 15, 3, 4, lit ? "#ffd873" : "#9ed6f2", lit);
  }
}

export function smoke(raster: Raster, x: number, y: number, tick: number): void {
  for (let puff = 0; puff < 3; puff += 1) {
    const age = (tick + puff * 5) % 15;
    const rows = SMOKE[Math.min(2, Math.floor(age / 5))]!;
    raster.sprite(rows, x + (age % 10 < 5 ? 0 : 1) - (rows[0]!.length >> 1), y - Math.floor(age / 1.5), INKS);
  }
}

export function fence(raster: Raster, x: number, y: number, width: number): void {
  raster.rect(x, y + 1, width, 1, "#d9a05c");
  raster.rect(x, y + 3, width, 1, "#b9783a");
  for (let post = x; post < x + width; post += 8) {
    raster.rect(post, y - 1, 2, 6, "#8a5426");
    raster.dot(post, y - 1, "#e8bd80");
  }
}

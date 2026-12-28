import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";

const DIGITS: Readonly<Record<string, readonly string[]>> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["110", "001", "010", "100", "111"],
  "3": ["110", "001", "010", "001", "110"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "110", "001", "110"],
  "6": ["011", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "110"],
  "+": ["000", "010", "111", "010", "000"],
};

export function countBadgeAt(raster: Raster, count: number, left: number, y: number): void {
  if (count > 1) badge(raster, count > 9 ? "9+" : String(count), left, y);
}

/** Digits and a plus on a small dark plate. */
export function badge(raster: Raster, value: string, left: number, y: number): void {
  const width = value.length * 4 + 1;
  raster.rect(left, y, width, 7, OUTLINE);
  raster.rect(left + 1, y + 1, width - 2, 5, "#3a3550");
  [...value].forEach((digit, index) => DIGITS[digit]!.forEach((row, dy) => {
    for (let dx = 0; dx < 3; dx += 1) if (row[dx] === "1") raster.dot(left + 1 + index * 4 + dx, y + 1 + dy, "#ffe07a");
  }));
}

export function countBadge(raster: Raster, count: number, center: number, y: number): void {
  const width = (count > 9 ? 2 : 1) * 4 + 1;
  countBadgeAt(raster, count, Math.round(center - width / 2), y);
}

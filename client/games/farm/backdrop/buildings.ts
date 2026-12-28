import type { Season } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { SEASONS } from "../seasons";
import { OUTLINE } from "../sprites";
import { oval } from "./nature";

const PLANK = { light: "#dba05c", body: "#a8652f", dark: "#74401c" } as const;

function pane(raster: Raster, x: number, y: number, width: number, height: number, lit: boolean): void {
  raster.rect(x - 1, y - 1, width + 2, height + 2, OUTLINE);
  raster.rect(x, y, width, height, lit ? "#ffd873" : "#8fd0f0", lit);
  if (!lit) {
    raster.rect(x, y, width, 2, "#6fb4de");
    raster.rect(x + 1, y + 3, 2, 3, "#d8f1fb");
  }
  raster.rect(x + (width >> 1), y, 1, height, "#8a4f28");
  raster.rect(x, y + (height >> 1), width, 1, "#8a4f28");
}

/** The big house, 88 wide and 80 high; its lower left corner stands on (`x`, `y`). */
export function farmhouse(raster: Raster, x: number, y: number, lit: boolean, season: Season = "summer"): void {
  const s = SEASONS[season];
  const snowed = season === "winter";
  oval(raster, x + 46, y, 50, 6, s.shadow);

  // Chimney.
  raster.rect(x + 63, y - 78, 13, 26, OUTLINE);
  for (let row = 0; row < 24; row += 4) for (let stone = 0; stone < 11; stone += 4) {
    raster.rect(x + 64 + stone, y - 77 + row, 3, 3, (row + stone) % 8 ? "#a7a2b0" : "#8d8899");
    raster.dot(x + 64 + stone, y - 77 + row, "#c9c6d2");
  }
  raster.rect(x + 61, y - 80, 17, 4, OUTLINE);
  raster.rect(x + 62, y - 79, 15, 2, "#c9c6d2");
  if (snowed) {
    raster.rect(x + 61, y - 81, 17, 1, OUTLINE);
    raster.rect(x + 62, y - 80, 11, 2, s.snow[2]);
    raster.rect(x + 73, y - 80, 4, 2, s.snow[1]);
  }

  // Walls of planks on a row of stones.
  raster.rect(x + 6, y - 36, 76, 37, OUTLINE);
  for (let row = 0; row < 35; row += 1) raster.rect(x + 7, y - 35 + row, 74, 1, row % 5 === 4 ? "#c48c4e" : row % 5 === 0 ? "#e8bd80" : "#d9a566");
  raster.rect(x + 7, y - 5, 74, 1, OUTLINE);
  raster.rect(x + 7, y - 4, 74, 4, "#8d8899");
  for (let stone = 0; stone < 74; stone += 7) raster.rect(x + 7 + stone, y - 4, 1, 4, "#6d6878");
  for (const post of [7, 77]) {
    raster.rect(x + post, y - 35, 4, 30, "#8a4f28");
    raster.rect(x + post, y - 35, 1, 30, "#b9783a");
  }

  // Shingles.
  for (let row = 0; row < 34; row += 1) {
    const inset = Math.max(0, Math.round((33 - row) * 0.62));
    const [left, width, line] = [x + inset, 88 - inset * 2, row % 5];
    if (snowed) {
      for (let col = 2; col < width - 2; col += 1) {
        const shade = row === 33 || line === 4 || col > width * 0.72;
        raster.dot(left + col, y - 68 + row, row === 33 && ((col >> 2) & 1) ? s.snow[0] : shade ? s.snow[1] : s.snow[2]);
      }
    } else {
      raster.rect(left, y - 68 + row, width, 1, line === 4 ? "#a8321f" : line === 0 ? "#ee6c4a" : "#d2492f");
      if (line !== 4) for (let joint = (Math.floor(row / 5) % 2) * 4 + 3; joint < width; joint += 8) raster.dot(left + joint, y - 68 + row, "#a8321f");
    }
    raster.rect(left, y - 68 + row, 2, 1, OUTLINE);
    raster.rect(left + width - 2, y - 68 + row, 2, 1, OUTLINE);
  }
  raster.rect(x + 20, y - 70, 48, 2, OUTLINE);
  if (snowed) raster.rect(x + 21, y - 69, 46, 1, s.snow[2]);
  raster.rect(x, y - 35, 88, 2, OUTLINE);
  raster.rect(x + 1, y - 34, 86, 1, "#6b3a1f");

  // The window in the roof.
  for (let row = 0; row < 12; row += 1) {
    const half = Math.min(12, 2 + row);
    raster.rect(x + 30 - half, y - 62 + row, half * 2, 1, OUTLINE);
    if (row >= 2) raster.rect(x + 31 - half, y - 62 + row, half * 2 - 2, 1, s.dormerGable);
    if (snowed && row >= 1) {
      if (row <= 4) raster.rect(x + 31 - half, y - 62 + row, half * 2 - 2, 1, s.snow[2]);
      else {
        raster.rect(x + 31 - half, y - 62 + row, 4, 1, s.snow[2]);
        raster.rect(x + 25 + half, y - 62 + row, 4, 1, s.snow[1]);
      }
    }
  }
  raster.rect(x + 21, y - 51, 18, 13, OUTLINE);
  raster.rect(x + 22, y - 51, 16, 12, "#d9a566");
  pane(raster, x + 26, y - 50, 8, 9, lit);

  // Door and step.
  raster.rect(x + 37, y - 27, 16, 28, OUTLINE);
  raster.rect(x + 38, y - 26, 14, 26, "#8a4f28");
  for (const joint of [41, 45, 49]) raster.rect(x + joint, y - 26, 1, 26, "#6b3a1f");
  raster.rect(x + 39, y - 26, 12, 1, "#b9783a");
  raster.dot(x + 38, y - 26, OUTLINE);
  raster.dot(x + 51, y - 26, OUTLINE);
  raster.rect(x + 49, y - 13, 2, 2, "#ffd76a");
  raster.rect(x + 42, y - 22, 6, 5, OUTLINE);
  raster.rect(x + 43, y - 21, 4, 3, lit ? "#ffd873" : "#9ed6f2", lit);
  raster.rect(x + 34, y, 22, 3, OUTLINE);
  raster.rect(x + 35, y, 20, 2, "#a7a2b0");

  // Windows with shutters and flowers.
  for (const left of [x + 15, x + 60]) {
    for (const shutter of [left - 4, left + 15]) {
      raster.rect(shutter, y - 28, 3, 13, OUTLINE);
      raster.rect(shutter === left - 4 ? shutter + 1 : shutter, y - 27, 2, 11, "#4f86c9");
    }
    pane(raster, left, y - 28, 14, 13, lit);
    raster.rect(left - 2, y - 14, 18, 5, OUTLINE);
    raster.rect(left - 1, y - 13, 16, 3, "#8a4f28");
    if (s.windowFlowers) {
      for (let flower = 0; flower < 5; flower += 1) {
        raster.rect(left + flower * 3, y - 16, 2, 2, s.windowFlowers[flower % 3]!);
        raster.dot(left + 2 + flower * 3, y - 15, "#3d7d2f");
      }
    } else if (snowed) {
      raster.rect(left - 1, y - 14, 11, 1, s.snow[2]);
      raster.rect(left + 10, y - 14, 5, 1, s.snow[1]);
    }
  }
}

/** Smoke that stands still, over the big house's chimney. */
export function plume(raster: Raster, x: number, y: number): void {
  for (const [dx, dy, radius] of [[0, 0, 2.5], [3, -7, 3.4], [1, -15, 4.2], [6, -24, 5]] as const) {
    for (let row = -5; row <= 5; row += 1) for (let column = -5; column <= 5; column += 1) {
      if (column ** 2 + row ** 2 < radius ** 2) raster.dot(x + dx + column, y + dy + row, row > radius * 0.3 ? "#cfd8e2" : "#f1f4f6");
    }
  }
}

export function windmill(raster: Raster, x: number, y: number, season: Season = "summer"): void {
  const s = SEASONS[season];
  for (let row = 0; row < 26; row += 1) {
    const half = 4 + Math.round(row * 0.16);
    raster.rect(x - half - 1, y - 26 + row, half * 2 + 2, 1, OUTLINE);
    raster.rect(x - half, y - 26 + row, half * 2, 1, row % 6 === 5 ? "#d8c7a0" : "#f4e6c9");
    raster.rect(x + half - 2, y - 26 + row, 2, 1, "#cbb68a");
  }
  for (let row = 0; row < 6; row += 1) raster.rect(x - 1 - row, y - 32 + row, 2 + row * 2, 1, row === 0 ? OUTLINE : "#a8321f");
  if (season === "winter") {
    for (let row = 1; row < 5; row += 1) {
      raster.dot(x - 1 - row, y - 32 + row, OUTLINE);
      raster.dot(x + row, y - 32 + row, OUTLINE);
      raster.rect(x - row, y - 32 + row, row + 1, 1, s.snow[2]);
      if (row > 1) raster.rect(x + 1, y - 32 + row, row - 1, 1, s.snow[1]);
    }
  }
  raster.rect(x - 2, y - 6, 4, 6, "#6b3a1f");
  for (const [dx, dy] of [[1, -1], [-1, -1], [1, 1], [-1, 1]] as const) for (let far = 2; far < 15; far += 1) {
    raster.dot(x + dx * far, y - 24 + dy * far, OUTLINE);
    if (far <= 4) continue;
    raster.dot(x + dx * far + 1, y - 24 + dy * far, "#fffaf0");
    raster.dot(x + dx * far + 2, y - 24 + dy * far, "#e8bd80");
  }
}

function post(raster: Raster, x: number, y: number, width: number, height: number): void {
  raster.rect(x - 1, y - 1, width + 2, height + 2, OUTLINE);
  raster.rect(x, y, width, height, PLANK.body);
  raster.rect(x, y, 1, height, PLANK.light);
  raster.rect(x, y, width, 1, "#e8bd80");
}

export function rails(raster: Raster, x: number, y: number, width: number, season: Season = "summer"): void {
  const s = SEASONS[season];
  const snowed = season === "winter";
  for (const [row, color] of [[2, "#c98a48"], [7, PLANK.body]] as const) {
    raster.rect(x, y + row, width, 4, OUTLINE);
    raster.rect(x, y + row + 1, width, 2, color);
  }
  if (snowed) {
    raster.rect(x, y + 1, width, 1, OUTLINE);
    raster.rect(x, y + 2, width, 1, s.snow[2]);
    raster.rect(x, y + 3, width, 1, s.snow[1]);
  }
  for (let at = x; at <= x + width; at += 14) {
    post(raster, at, y - 1, 4, 14);
    if (snowed) {
      raster.rect(at, y - 2, 4, 1, OUTLINE);
      raster.rect(at, y - 1, 4, 1, s.snow[2]);
      raster.rect(at, y, 3, 1, s.snow[2]);
      raster.dot(at + 3, y, s.snow[1]);
    }
  }
}

export function bridge(raster: Raster, x: number, y: number, width: number, season: Season = "summer"): void {
  const s = SEASONS[season];
  const snowed = season === "winter";
  raster.rect(x, y + 14, width, 4, s.river.bridgeShadow);
  raster.rect(x - 2, y - 1, width + 4, 16, OUTLINE);
  for (let plank = 0; plank < width; plank += 5) {
    raster.rect(x + plank, y, 5, 14, PLANK.dark);
    raster.rect(x + plank, y, 4, 14, "#b9783a");
    raster.rect(x + plank, y, 1, 14, PLANK.light);
  }
  for (const row of [-5, 11]) {
    raster.rect(x - 3, y + row, width + 6, 4, OUTLINE);
    raster.rect(x - 3, y + row + 1, width + 6, 2, "#c98a48");
    if (snowed) raster.rect(x - 2, y + row + 1, width + 4, 1, s.snow[2]);
    for (let at = x - 3; at < x + width + 4; at += 12) {
      post(raster, at + 1, y + row - 2, 3, 8);
      if (snowed) raster.rect(at + 1, y + row - 2, 3, 1, s.snow[2]);
    }
  }
}

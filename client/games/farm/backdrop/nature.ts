import { BACKDROP } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";

/** Four greens (or other leaves), from the shade to the light. */
export type Tones = readonly [string, string, string, string];
export const LEAF: Tones = ["#2f6b2c", "#43873a", "#62a944", "#8fce5e"];
export const YOUNG_LEAF: Tones = ["#3b7030", "#558f38", "#7bb648", "#a9da68"];
const NEEDLE: Tones = ["#25584a", "#35735a", "#4f946a", "#7fbf82"];
const FAR_LEAF: Tones = ["#3f7a48", "#4f8f4d", "#6aa85a", "#86c06a"];
const SHADOW = "#6fae45";
const BARK = "#7a4a26";

/** A steady, smooth line of values between 0 and 1 that turns every `step` pixels. */
export function wave(seed: number, step: number): (x: number) => number {
  const roll = dice(seed);
  const knots = Array.from({ length: 400 }, () => roll(1000) / 1000);
  return (x) => {
    const at = x / step + 40;
    const knot = Math.floor(at);
    const between = at - knot;
    const eased = between * between * (3 - 2 * between);
    return knots[knot % 400]! * (1 - eased) + knots[(knot + 1) % 400]! * eased;
  };
}

/** Dots in a fixed order stand for the colours in between. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function sky(raster: Raster, bottom: number, colors: readonly string[]): void {
  for (let y = 0; y < bottom; y += 1) {
    const value = (Math.floor(y / 3) * 3) / bottom * (colors.length - 1);
    const upper = Math.floor(value);
    for (let x = 0; x < BACKDROP.width; x += 1) {
      const next = value - upper > (ORDER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;
      raster.dot(x, y, colors[next ? upper + 1 : upper]!);
    }
  }
}

export function stars(raster: Raster, bottom: number, seed: number): void {
  const roll = dice(seed);
  for (let star = 0; star < 90; star += 1) {
    const x = roll(BACKDROP.width);
    const y = roll(bottom);
    raster.dot(x, y, star % 5 ? "#cfd6ff" : "#fff6d0", true);
    if (star % 11 === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) raster.dot(x + dx, y + dy, "#8f95d8", true);
  }
}

/** Flat below, puffs above; `y` is its lower edge. */
export function cloud(raster: Raster, x: number, y: number, width: number, seed: number): void {
  const roll = dice(seed);
  const count = Math.max(3, Math.round(width / 9));
  const puffs = Array.from({ length: count }, (_, puff) => {
    const at = (puff + 0.5) / count;
    return { x: x + at * width, radius: 3 + Math.sin(at * Math.PI) * width * 0.11 + roll(3) };
  });
  const inside = (px: number, py: number) => puffs.some((puff) => (px - puff.x) ** 2 + ((py - y + 1) * 1.25) ** 2 < puff.radius ** 2);
  for (let py = y - 20; py <= y; py += 1) for (let px = x - 6; px < x + width + 6; px += 1) {
    if (inside(px, py)) raster.dot(px, py, py > y - 3 ? "#dfeaf2" : "#fffdf6");
  }
}

interface Ridge { base: number; height: number; step: number; seed: number; bottom: number; sharp?: number; shade: string; light: string }
/** A line of mountains, lit from the left. Returns where its top is. */
export function ridge(raster: Raster, { base, height, step, seed, bottom, sharp = 1, shade, light }: Ridge): (x: number) => number {
  const peaks = wave(seed, step);
  const edge = wave(seed + 9, step / 5);
  const rock = wave(seed + 4, 9);
  const top = (x: number) => Math.round(base - height * peaks(x) ** sharp - edge(x) * height * 0.14);
  for (let x = 0; x < BACKDROP.width; x += 1) for (let y = top(x); y < bottom; y += 1) {
    const at = x + (y - top(x)) * 0.35 + (rock(y * 2 + x * 0.2) - 0.5) * 7;
    const climbs = peaks(at + 5) > peaks(at - 5) + 0.012;
    raster.dot(x, y, climbs && y < base - height * 0.05 ? light : shade);
  }
  return top;
}

export function meadow(raster: Raster, top: (x: number) => number, seed: number): void {
  for (let x = 0; x < BACKDROP.width; x += 1) {
    raster.rect(x, top(x), 1, BACKDROP.height - top(x), "#8fce5e");
    raster.dot(x, top(x), "#b6e486");
    raster.dot(x, top(x) + 1, "#a4dc72");
  }
  const roll = dice(seed);
  for (let tuft = 0; tuft < 2560; tuft += 1) {
    const x = roll(BACKDROP.width);
    const y = roll(BACKDROP.height);
    if (y < top(x) + 3) continue;
    for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot(x + dx, y + dy, tuft % 3 === 0 ? "#a4dc72" : "#7dbf4f");
  }
}

export function oval(raster: Raster, x: number, y: number, wide: number, high: number, color: string): void {
  for (let dy = -high; dy <= high; dy += 1) for (let dx = -wide; dx <= wide; dx += 1) {
    if ((dx / wide) ** 2 + (dy / high) ** 2 <= 1) raster.dot(Math.round(x + dx), Math.round(y + dy), color);
  }
}

type Circle = readonly [x: number, y: number, radius: number];
/** Leaves over a few circles laid on each other, lit from the top left, with a ragged edge. */
function leaves(raster: Raster, circles: readonly Circle[], tones: Tones, seed: number, outline: string = OUTLINE): void {
  const roll = dice(seed);
  const ragged = Array.from({ length: 64 }, () => roll(100) / 100);
  const inside = (x: number, y: number) => circles.some(([cx, cy, radius]) => {
    const turn = Math.floor((Math.atan2(y - cy, x - cx) / Math.PI + 1) * radius * 0.9);
    return Math.hypot(x - cx, y - cy) < radius - 0.9 * ragged[turn & 63]!;
  });
  const lit = (x: number, y: number) => Math.max(...circles.map(([cx, cy, radius]) => {
    const [dx, dy] = [(x - cx) / radius, (y - cy) / radius];
    const far = Math.hypot(dx, dy);
    return far < 1 ? -dx * 0.45 - dy * 0.75 + (1 - far) * 0.25 : -9;
  }));
  const [left, right] = [Math.min(...circles.map(([x, , radius]) => x - radius)) - 2, Math.max(...circles.map(([x, , radius]) => x + radius)) + 2];
  const [top, bottom] = [Math.min(...circles.map(([, y, radius]) => y - radius)) - 2, Math.max(...circles.map(([, y, radius]) => y + radius)) + 2];
  for (let y = Math.floor(top); y <= bottom; y += 1) for (let x = Math.floor(left); x <= right; x += 1) {
    if (inside(x, y)) {
      const light = lit(x, y) + ((x * 7 + y * 13 + (x * y) % 5) % 9) / 41 - 0.11;
      raster.dot(x, y, tones[light > 0.52 ? 3 : light > 0.16 ? 2 : light > -0.26 ? 1 : 0]);
    } else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) raster.dot(x, y, outline);
  }
}

/** A leafy tree; its trunk stands on (`x`, `y`). */
export function tree(raster: Raster, x: number, y: number, size: number, seed: number, tones: Tones = LEAF, fruit?: string): void {
  const roll = dice(seed);
  const sway = () => roll(3) - 1;
  oval(raster, x + 2, y, Math.round(size * 0.95), Math.max(2, Math.round(size * 0.26)), SHADOW);
  const width = Math.max(3, Math.round(size * 0.24));
  const height = Math.round(size * 0.8);
  const left = x - (width >> 1);
  raster.rect(left - 1, y - height, width + 2, height + 1, OUTLINE);
  raster.rect(left, y - height, width, height, BARK);
  raster.rect(left, y - height, 1, height, "#a8652f");
  raster.rect(left - 2, y - 1, width + 4, 2, OUTLINE);
  raster.rect(left - 1, y - 1, width + 2, 1, BARK);
  const middle = y - height - size * 0.55;
  leaves(raster, [
    [x + sway(), middle - size * 0.35, size * 0.68], [x - size * 0.52, middle + size * 0.12 + sway(), size * 0.58],
    [x + size * 0.52, middle + size * 0.1 + sway(), size * 0.58], [x + sway(), middle + size * 0.3, size * 0.66],
  ], tones, seed);
  if (!fruit) return;
  for (let at = 0; at < Math.round(size * 0.55); at += 1) {
    const turn = roll(628) / 100;
    const far = Math.sqrt(roll(100) / 100) * size * 0.82;
    const [fx, fy] = [Math.round(x + Math.cos(turn) * far), Math.round(middle + Math.sin(turn) * far * 0.8)];
    raster.rect(fx, fy, 2, 2, fruit);
    raster.dot(fx, fy, "#ffb3a0");
    raster.dot(fx + 1, fy + 2, tones[0]);
  }
}

/** Trees on the horizon, too far for a trunk. */
export function farTree(raster: Raster, x: number, y: number, seed: number): void {
  leaves(raster, [[x, y - 4, 4 + seed % 3], [x + 4, y - 3, 3.5]], FAR_LEAF, seed + 3, "#3a6a42");
}

export function bush(raster: Raster, x: number, y: number, size: number, seed: number, tones: Tones = LEAF, berries?: string): void {
  leaves(raster, [[x - size * 0.7, y - size * 0.45, size * 0.55], [x, y - size * 0.7, size * 0.72], [x + size * 0.7, y - size * 0.45, size * 0.55], [x, y - size * 0.35, size * 0.5]], tones, seed);
  const roll = dice(seed);
  if (berries) for (let at = 0; at < 4; at += 1) raster.dot(Math.round(x - size * 0.8 + roll(Math.round(size * 1.6))), Math.round(y - size * 0.3 - roll(Math.round(size * 0.7))), berries);
}

export function pine(raster: Raster, x: number, y: number, size: number, seed: number): void {
  const fringe = dice(seed);
  oval(raster, x + 2, y, Math.round(size * 0.55), Math.max(2, Math.round(size * 0.16)), SHADOW);
  raster.rect(x - 2, y - 5, 5, 6, OUTLINE);
  raster.rect(x - 1, y - 5, 3, 5, BARK);
  const layers = 4;
  const high = Math.round(size * 1.5 / layers);
  const lift = Math.round(high * 0.72);
  for (let layer = 0; layer < layers; layer += 1) for (let row = 0; row < high; row += 1) {
    const at = y - 4 - layer * lift - row;
    const half = Math.max(0, Math.round(size * 0.52 * (1 - layer * 0.2) * (1 - row / high)) - (row === 0 ? 1 : 0));
    raster.dot(x - half - 1, at, OUTLINE);
    raster.dot(x + half + 1, at, OUTLINE);
    for (let dx = -half; dx <= half; dx += 1) {
      if (row === 0 && (dx + 90) % 4 === fringe(2)) raster.dot(x + dx, at + 1, OUTLINE);
      const light = -dx / (half + 1) * 0.6 + row / high * 0.35 + ((x + dx) * 5 + at * 11) % 7 / 35 - 0.15;
      raster.dot(x + dx, at, NEEDLE[row < 2 ? 0 : light > 0.42 ? 3 : light > 0.1 ? 2 : light > -0.25 ? 1 : 0]);
    }
  }
  raster.dot(x, y - 4 - (layers - 1) * lift - high, OUTLINE);
}

const PETALS = ["#e4573f", "#ffe07a", "#ec8fb4", "#fffaf0", "#8fb0f0"];
export function flowers(raster: Raster, x: number, y: number, width: number, height: number, count: number, seed: number): void {
  const roll = dice(seed);
  for (let flower = 0; flower < count; flower += 1) {
    const [fx, fy] = [x + roll(width), y + roll(height)];
    const petal = PETALS[roll(PETALS.length)]!;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]] as const) raster.dot(fx + dx, fy + dy, petal);
    raster.dot(fx, fy, "#eea82c");
    raster.dot(fx, fy + 1, "#3d7d2f");
  }
}

export interface River { from: number; to: number; middle(y: number): number; width(y: number): number }
export function river(raster: Raster, { from, to, middle, width }: River, seed: number): void {
  for (let y = from; y < to; y += 1) {
    const left = Math.round(middle(y) - width(y) / 2);
    const right = Math.round(middle(y) + width(y) / 2);
    raster.rect(left - 3, y, right - left + 6, 1, "#5f9c3e");
    raster.rect(left - 2, y, 2, 1, "#d9bd86");
    raster.rect(right, y, 2, 1, "#c9a76b");
    raster.rect(left, y, right - left, 1, "#4a90cf");
    raster.rect(left, y, 2, 1, "#2f64a6");
  }
  const roll = dice(seed);
  for (let ripple = 0; ripple < (to - from) * 1.1; ripple += 1) {
    const y = from + roll(to - from);
    const x = Math.round(middle(y) - width(y) / 2 + 3 + roll(Math.max(1, Math.round(width(y) - 9))));
    const length = 2 + roll(Math.max(2, Math.round(width(y) / 9)));
    if (x + length < middle(y) + width(y) / 2 - 1) raster.rect(x, y, length, 1, ripple % 4 === 0 ? "#c4ecf8" : ripple % 4 === 1 ? "#3b7dbd" : "#7cc3ec");
  }
}

export function trail(raster: Raster, corners: ReadonlyArray<readonly [number, number]>, wide: number, seed: number): void {
  const steps = corners.slice(1).flatMap(([toX, toY], index) => {
    const [x, y] = corners[index]!;
    const count = Math.ceil(Math.hypot(toX - x, toY - y));
    return Array.from({ length: count + 1 }, (_, step) => [x + (toX - x) * step / count, y + (toY - y) * step / count] as const);
  });
  const high = Math.max(2, Math.round(wide * 0.6));
  for (const [x, y] of steps) oval(raster, x, y, wide + 1, high + 1, "#b08d52");
  for (const [x, y] of steps) oval(raster, x, y, wide, high, "#d9bd86");
  const roll = dice(seed);
  for (let at = 0; at < steps.length; at += 5) {
    const [x, y] = steps[at]!;
    const [px, py] = [Math.round(x + roll(wide * 2 - 2) - wide + 1), Math.round(y + roll(wide) - wide / 2)];
    raster.rect(px, py, 3, 2, "#c9a76b");
    raster.dot(px, py, "#ead7a6");
  }
}

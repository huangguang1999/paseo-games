import { BACKDROP, type Season } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { farCrownOf, SEASONS, type SeasonColors, type Tones } from "../seasons";
import { OUTLINE } from "../sprites";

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

type Holds = (x: number, y: number) => boolean;
/** Fills a shape inside a box and may draw a line round it. `color` may ask what else the shape holds. */
export function shape(raster: Raster, [left, top, right, bottom]: readonly [number, number, number, number], inside: Holds, color: (x: number, y: number, holds: Holds) => string, outline?: string): void {
  const wide = right - left + 3;
  const held = new Uint8Array(wide * (bottom - top + 3));
  const at = (x: number, y: number) => (y - top + 1) * wide + x - left + 1;
  for (let y = top; y <= bottom; y += 1) for (let x = left; x <= right; x += 1) if (inside(x, y)) held[at(x, y)] = 1;
  const holds: Holds = (x, y) => held[at(x, y)] === 1;
  for (let y = top; y <= bottom; y += 1) for (let x = left; x <= right; x += 1) {
    const here = at(x, y);
    if (held[here]) raster.dot(x, y, color(x, y, holds));
    else if (outline && (held[here - 1] || held[here + 1] || held[here - wide] || held[here + wide])) raster.dot(x, y, outline);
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
  shape(raster, [x - 6, y - 20, x + width + 5, y], (px, py) => puffs.some((puff) => (px - puff.x) ** 2 + ((py - y + 1) * 1.25) ** 2 < puff.radius ** 2), (_, py) => py > y - 3 ? "#dfeaf2" : "#fffdf6");
}

interface Ridge { base: number; height: number; step: number; seed: number; bottom: number; sharp?: number; shade: string; light: string }
/** A line of mountains, lit from the left. Returns where its top is. */
export function ridge(raster: Raster, { base, height, step, seed, bottom, sharp = 1, shade, light }: Ridge): (x: number) => number {
  const peaks = wave(seed, step);
  const edge = wave(seed + 9, step / 5);
  const rock = wave(seed + 4, 9);
  const top = (x: number) => Math.round(base - height * peaks(x) ** sharp - edge(x) * height * 0.14);
  for (let x = 0; x < BACKDROP.width; x += 1) {
    const high = top(x);
    for (let y = high; y < bottom; y += 1) {
      const at = x + (y - high) * 0.35 + (rock(y * 2 + x * 0.2) - 0.5) * 7;
      raster.dot(x, y, y < base - height * 0.05 && peaks(at + 5) > peaks(at - 5) + 0.012 ? light : shade);
    }
  }
  return top;
}

export function meadow(raster: Raster, top: (x: number) => number, seed: number, season: Season): void {
  const s = SEASONS[season];
  for (let x = 0; x < BACKDROP.width; x += 1) {
    raster.rect(x, top(x), 1, BACKDROP.height - top(x), s.grass);
    raster.dot(x, top(x), s.horizonLight);
    raster.dot(x, top(x) + 1, s.tuftLight);
  }
  const roll = dice(seed);
  const specks = season === "winter";
  for (let tuft = 0; tuft < 2560; tuft += 1) {
    const x = roll(BACKDROP.width);
    const y = roll(BACKDROP.height);
    if (y < top(x) + 3) continue;
    const color = tuft % 3 === 0 ? s.tuftLight : s.tuftDark;
    if (specks) {
      if (tuft % 2 === 0) raster.dot(x, y, color);
      if (tuft % 8 === 0) raster.dot(x + 1, y, color);
    } else {
      for (const [dx, dy] of [[0, 0], [2, 0], [1, 1]] as const) raster.dot(x + dx, y + dy, color);
    }
  }
  if (s.fallenLeaves.length > 0) {
    for (let leaf = 0; leaf < 54; leaf += 1) {
      const [x, y] = [roll(BACKDROP.width), roll(BACKDROP.height)];
      if (y < top(x) + 5) continue;
      const color = s.fallenLeaves[roll(s.fallenLeaves.length)]!;
      raster.dot(x, y, color);
      if (leaf % 2 === 0) raster.dot(x + 1, y, color);
    }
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
    const far = Math.hypot(x - cx, y - cy);
    return far < radius && far < radius - 0.9 * ragged[Math.floor((Math.atan2(y - cy, x - cx) / Math.PI + 1) * radius * 0.9) & 63]!;
  });
  const lit = (x: number, y: number) => Math.max(...circles.map(([cx, cy, radius]) => {
    const [dx, dy] = [(x - cx) / radius, (y - cy) / radius];
    const far = Math.hypot(dx, dy);
    return far < 1 ? -dx * 0.45 - dy * 0.75 + (1 - far) * 0.25 : -9;
  }));
  const [left, right] = [Math.min(...circles.map(([x, , radius]) => x - radius)) - 2, Math.max(...circles.map(([x, , radius]) => x + radius)) + 2];
  const [top, bottom] = [Math.min(...circles.map(([, y, radius]) => y - radius)) - 2, Math.max(...circles.map(([, y, radius]) => y + radius)) + 2];
  shape(raster, [Math.floor(left), Math.floor(top), Math.floor(right), Math.floor(bottom)], inside, (x, y) => {
    const light = lit(x, y) + ((x * 7 + y * 13 + (x * y) % 5) % 9) / 41 - 0.11;
    return tones[light > 0.52 ? 3 : light > 0.16 ? 2 : light > -0.26 ? 1 : 0];
  }, outline);
}

type Limb = readonly [x0: number, y0: number, x1: number, y1: number, radius: number];

function bareTree(raster: Raster, x: number, y: number, size: number, seed: number, s: SeasonColors): void {
  const roll = dice(seed);
  oval(raster, x + 2, y, Math.round(size * 0.7), Math.max(2, Math.round(size * 0.2)), s.shadow);
  const side = roll(2) === 0 ? -1 : 1;
  const width = Math.max(3, Math.round(size * 0.24));
  const height = Math.round(size * (0.76 + roll(3) * 0.05));
  const low = y - Math.round(height * 0.68);
  const fork = y - height + 1;
  const top = x - side * (1 + roll(2));
  const [ax, ay] = [x + side * (Math.round(size * 0.66) + roll(3) - 1), low - Math.round(size * (0.48 + roll(3) * 0.06))];
  const [bx, by] = [top - side * (Math.round(size * 0.62) + roll(3) - 1), fork - Math.round(size * (0.52 + roll(3) * 0.06))];
  const [cx, cy] = [top + (roll(3) - 1), fork - Math.round(size * (0.88 + roll(3) * 0.06))];
  const main = Math.max(0.84, size * 0.072);
  const limbs: readonly Limb[] = [
    [x, y - 1, x, low, Math.max(1.1, width * 0.48)],
    [x, low, top, fork, Math.max(0.95, width * 0.38)],
    [x - (width >> 1) - 1, y - 1, x + (width >> 1) + 1, y - 1, 0.75],
    [x, low, ax, ay, main],
    [ax, ay, ax + side * Math.round(size * 0.22), ay - Math.round(size * 0.22), 0.74],
    [(x + ax) / 2, (low + ay) / 2, ax - side * Math.round(size * 0.06), ay - Math.round(size * 0.34), 0.74],
    [top, fork, bx, by, main],
    [bx, by, bx - side * Math.round(size * 0.22), by - Math.round(size * 0.24), 0.74],
    [(top + bx) / 2, (fork + by) / 2, bx + side * Math.round(size * 0.1), by - Math.round(size * 0.32), 0.74],
    [top, fork, cx, cy, Math.max(0.8, size * 0.068)],
    [cx, (fork + cy) / 2, cx + side * Math.round(size * 0.28), cy - Math.round(size * 0.14), 0.74],
    [cx, cy, cx - side * Math.round(size * 0.2), cy - Math.round(size * 0.2), 0.74],
  ];
  const inside = (px: number, py: number) => limbs.some(([x0, y0, x1, y1, radius]) => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const span = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / span));
    return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy)) <= radius;
  });
  const [left, right] = [Math.floor(x - size * 1.15) - 2, Math.ceil(x + size * 1.15) + 2];
  const [high, bottom] = [Math.floor(cy - size * 0.35) - 2, y + 1];
  shape(raster, [left, high, right, bottom], inside, (px, py, holds) => {
    const snowed = py <= low && !holds(px, py - 1) && (px + py + seed) % 3 !== 0;
    return snowed ? s.snow[2] : holds(px - 1, py) ? BARK : "#a8652f";
  }, OUTLINE);
}

/** A leafy tree; its trunk stands on (`x`, `y`). */
export function tree(raster: Raster, x: number, y: number, size: number, seed: number, tones: Tones, fruit: string | undefined, season: Season): void {
  const s = SEASONS[season];
  if (season === "winter") {
    bareTree(raster, x, y, size, seed, s);
    return;
  }
  const roll = dice(seed);
  const sway = () => roll(3) - 1;
  oval(raster, x + 2, y, Math.round(size * 0.95), Math.max(2, Math.round(size * 0.26)), s.shadow);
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
  if (fruit) {
    for (let at = 0; at < Math.round(size * 0.55); at += 1) {
      const turn = roll(628) / 100;
      const far = Math.sqrt(roll(100) / 100) * size * 0.82;
      const [fx, fy] = [Math.round(x + Math.cos(turn) * far), Math.round(middle + Math.sin(turn) * far * 0.8)];
      raster.rect(fx, fy, 2, 2, fruit);
      raster.dot(fx, fy, s.fruitLight);
      raster.dot(fx + 1, fy + 2, tones[0]);
    }
  }
  if (s.fallenLeaves.length > 0) {
    for (let at = 0; at < 4; at += 1) {
      const [lx, ly] = [x - Math.round(size * 0.8) + roll(Math.max(2, Math.round(size * 1.7))), y - 1 + roll(4)];
      raster.rect(lx, ly, 2, 1, s.fallenLeaves[roll(s.fallenLeaves.length)]!);
    }
  } else if (season === "spring" && s.crowns.includes(tones)) {
    for (let at = 0; at < 4; at += 1) {
      raster.dot(x - Math.round(size * 0.7) + roll(Math.max(2, Math.round(size * 1.5))), y - 1 + roll(4), tones[3]);
    }
  }
}

/** Trees on the horizon, too far for a trunk. */
export function farTree(raster: Raster, x: number, y: number, seed: number, season: Season): void {
  const s = SEASONS[season];
  leaves(raster, [[x, y - 4, 4 + seed % 3], [x + 4, y - 3, 3.5]], farCrownOf(s, seed), seed + 3, s.farOutline);
}

export function bush(raster: Raster, x: number, y: number, size: number, seed: number, tones: Tones, berries?: string): void {
  leaves(raster, [[x - size * 0.7, y - size * 0.45, size * 0.55], [x, y - size * 0.7, size * 0.72], [x + size * 0.7, y - size * 0.45, size * 0.55], [x, y - size * 0.35, size * 0.5]], tones, seed);
  const roll = dice(seed);
  if (berries) for (let at = 0; at < 4; at += 1) raster.dot(Math.round(x - size * 0.8 + roll(Math.round(size * 1.6))), Math.round(y - size * 0.3 - roll(Math.round(size * 0.7))), berries);
}

export function pine(raster: Raster, x: number, y: number, size: number, seed: number, season: Season): void {
  const s = SEASONS[season];
  const fringe = dice(seed);
  oval(raster, x + 2, y, Math.round(size * 0.55), Math.max(2, Math.round(size * 0.16)), s.shadow);
  raster.rect(x - 2, y - 5, 5, 6, OUTLINE);
  raster.rect(x - 1, y - 5, 3, 5, BARK);
  const layers = 4;
  const high = Math.round(size * 1.5 / layers);
  const lift = Math.round(high * 0.72);
  const snowed = season === "winter";
  for (let layer = 0; layer < layers; layer += 1) for (let row = 0; row < high; row += 1) {
    const at = y - 4 - layer * lift - row;
    const half = Math.max(0, Math.round(size * 0.52 * (1 - layer * 0.2) * (1 - row / high)) - (row === 0 ? 1 : 0));
    raster.dot(x - half - 1, at, OUTLINE);
    raster.dot(x + half + 1, at, OUTLINE);
    for (let dx = -half; dx <= half; dx += 1) {
      if (row === 0 && (dx + 90) % 4 === fringe(2)) raster.dot(x + dx, at + 1, OUTLINE);
      const light = -dx / (half + 1) * 0.6 + row / high * 0.35 + ((x + dx) * 5 + at * 11) % 7 / 35 - 0.15;
      const cap = snowed && (
        (layer === layers - 1 && row >= Math.ceil(high * 0.58))
        || (half >= 2 && row >= 2 && (Math.abs(dx) >= half - 1 || (dx < 0 && Math.abs(dx) >= half - 2 && row >= 3)))
      );
      if (cap) raster.dot(x + dx, at, dx <= 0 ? s.snow[2] : s.snow[1]);
      else raster.dot(x + dx, at, s.needle[row < 2 ? 0 : light > 0.42 ? 3 : light > 0.1 ? 2 : light > -0.25 ? 1 : 0]);
    }
  }
  raster.dot(x, y - 4 - (layers - 1) * lift - high, OUTLINE);
}

export function flowers(raster: Raster, x: number, y: number, width: number, height: number, count: number, seed: number, season: Season): void {
  const s = SEASONS[season];
  if (s.flowers === "none") return;
  const roll = dice(seed);
  for (let flower = 0; flower < count; flower += 1) {
    const [fx, fy] = [x + roll(width), y + roll(height)];
    const petal = s.petals[roll(s.petals.length)]!;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]] as const) raster.dot(fx + dx, fy + dy, petal);
    raster.dot(fx, fy, "#eea82c");
    raster.dot(fx, fy + 1, "#3d7d2f");
  }
}

export interface River { from: number; to: number; middle(y: number): number; width(y: number): number }
export function river(raster: Raster, { from, to, middle, width }: River, seed: number, season: Season): void {
  const r = SEASONS[season].river;
  for (let y = from; y < to; y += 1) {
    const left = Math.round(middle(y) - width(y) / 2);
    const right = Math.round(middle(y) + width(y) / 2);
    raster.rect(left - 3, y, right - left + 6, 1, r.verge);
    raster.rect(left - 2, y, 2, 1, r.bankLight);
    raster.rect(right, y, 2, 1, r.bankShade);
    raster.rect(left, y, right - left, 1, r.water);
    raster.rect(left, y, 2, 1, r.waterEdge);
  }
  const roll = dice(seed);
  for (let ripple = 0; ripple < (to - from) * 1.1; ripple += 1) {
    const y = from + roll(to - from);
    const x = Math.round(middle(y) - width(y) / 2 + 3 + roll(Math.max(1, Math.round(width(y) - 9))));
    const length = 2 + roll(Math.max(2, Math.round(width(y) / 9)));
    if (x + length < middle(y) + width(y) / 2 - 1) raster.rect(x, y, length, 1, ripple % 4 === 0 ? r.ripples[0] : ripple % 4 === 1 ? r.ripples[1] : r.ripples[2]);
  }
}

export function trail(raster: Raster, corners: ReadonlyArray<readonly [number, number]>, wide: number, seed: number, season: Season): void {
  const t = SEASONS[season].trail;
  const steps = corners.slice(1).flatMap(([toX, toY], index) => {
    const [x, y] = corners[index]!;
    const count = Math.ceil(Math.hypot(toX - x, toY - y));
    return Array.from({ length: count + 1 }, (_, step) => [x + (toX - x) * step / count, y + (toY - y) * step / count] as const);
  });
  const high = Math.max(2, Math.round(wide * 0.6));
  for (const [x, y] of steps) oval(raster, x, y, wide + 1, high + 1, t.edge);
  for (const [x, y] of steps) oval(raster, x, y, wide, high, t.fill);
  const roll = dice(seed);
  for (let at = 0; at < steps.length; at += 5) {
    const [x, y] = steps[at]!;
    const [px, py] = [Math.round(x + roll(wide * 2 - 2) - wide + 1), Math.round(y + roll(wide) - wide / 2)];
    raster.rect(px, py, 3, 2, t.stone);
    raster.dot(px, py, t.light);
  }
}

export function snowOnBush(raster: Raster, x: number, y: number, snow: SeasonColors["snow"]): void {
  raster.rect(x + 3, y, 4, 1, snow[2]);
  raster.rect(x + 1, y + 1, 7, 1, snow[2]);
  raster.dot(x + 8, y + 1, snow[1]);
  raster.rect(x, y + 2, 3, 1, snow[2]);
  raster.rect(x + 5, y + 2, 2, 1, snow[1]);
  raster.dot(x + 9, y + 2, snow[1]);
}

export function snowOnRock(raster: Raster, x: number, y: number, snow: SeasonColors["snow"]): void {
  raster.rect(x + 2, y, 3, 1, snow[2]);
  raster.dot(x + 5, y, snow[1]);
  raster.rect(x + 1, y + 1, 3, 1, snow[2]);
  raster.rect(x + 4, y + 1, 2, 1, snow[1]);
  raster.dot(x + 1, y + 2, snow[1]);
}

export function snowOnStump(raster: Raster, x: number, y: number, snow: SeasonColors["snow"]): void {
  raster.rect(x + 1, y, 4, 1, snow[2]);
  raster.rect(x + 5, y, 2, 1, snow[1]);
  raster.rect(x + 1, y + 1, 3, 1, snow[2]);
  raster.rect(x + 4, y + 1, 3, 1, snow[1]);
  raster.dot(x + 2, y + 2, snow[1]);
}

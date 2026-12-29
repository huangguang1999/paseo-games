import { STRIP, type Pastime, type Season, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { FISH, someFish, type Fish } from "../fish";
import { SEASONS } from "../seasons";
import { ALERT, BUCKET, FLOAT, INKS, OUTLINE } from "../sprites";
import { badge } from "./counter";
import { person } from "./people";

/** The strip as a pond: the float goes under, a press then lands the fish, and the bucket counts them. */

type State = "waiting" | "biting" | "landed" | "missed";
/** How long each state lasts, in seconds; a wait is somewhere between two. */
const LASTS = { biting: 0.85, landed: 0.95, missed: 0.7 } as const;
const [SOONEST, LATEST] = [1.6, 5];
const NIBBLE = 0.22;

/** The far bank falls two dots a row to the picture's end, the slope the strip's low end is cut to. */
const BANK = { top: 4, fall: 2 } as const;
const SURFACE = 23;
const WATER = { x: 72, y: SURFACE, end: STRIP.width - BANK.top - (STRIP.height - 1 - SURFACE) * BANK.fall } as const;
const FLOAT_X = 128;
const BUCKET_AT = { x: 27, y: 25 } as const;
const READER = { x: 46, y: 10 } as const;
/** The rod's end is up as the fish comes out, and bends as one bites. */
const TIP = { waiting: 5, biting: 7, landed: 2, missed: 5 } as const;
const DEPTHS = ["#5aa7d6", "#4a93c6", "#3b7fb3", "#306c9f"] as const;
/** Fish that only swim by, and between where. */
const SHADE = "#2b6496";
const SWIM = { from: WATER.x + 10, to: WATER.end - 18 } as const;
const PACE = 6;

function line(raster: Raster, x0: number, y0: number, x1: number, y1: number, color: string, sag = 0): void {
  const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let at = 0; at <= steps; at += 1) {
    const share = at / steps;
    raster.dot(Math.round(x0 + (x1 - x0) * share), Math.round(y0 + (y1 - y0) * share + sag * 4 * share * (1 - share)), color);
  }
}

function water(raster: Raster, tick: number): void {
  const [width, height] = [WATER.end - WATER.x, STRIP.height - WATER.y];
  for (let row = 0; row < height; row += 1) {
    // Dithered from one shade into the next.
    const depth = (row / height) * (DEPTHS.length - 1);
    const shade = Math.floor(depth);
    for (let x = 0; x < width; x += 1) raster.dot(WATER.x + x, WATER.y + row, DEPTHS[depth - shade > ((x & 1) + (row & 1) * 2 + 0.5) / 4 ? shade + 1 : shade]!);
  }
  raster.rect(WATER.x, WATER.y, width, 1, "#cdeefb");
  const roll = dice(77);
  for (let at = 0; at < width / 9; at += 1) {
    const x = (roll(width) + Math.floor(tick / 2) * (at % 2 ? 1 : -1) + width * tick) % width;
    raster.rect(WATER.x + x, WATER.y + 2 + roll(5), Math.min(3, width - x), 1, "#8fd0f0");
  }
}

function dock(raster: Raster): void {
  const [x, y, width] = [40, 25, 40];
  for (const post of [x + width - 5, x + width / 2]) {
    raster.rect(post - 1, y, 4, STRIP.height - y, OUTLINE);
    raster.rect(post, y, 2, STRIP.height - y, "#74401c");
  }
  raster.rect(x, y, width, 5, OUTLINE);
  raster.rect(x, y + 1, width - 1, 3, "#a8652f");
  raster.rect(x, y + 1, width - 1, 1, "#dba05c");
  for (let gap = x + 6; gap < x + width - 2; gap += 8) raster.rect(gap, y + 1, 1, 3, "#74401c");
}

function swimming(raster: Raster, { rows }: Fish, x: number, y: number, color: string, flip = false): void {
  raster.sprite(rows, Math.round(x), Math.round(y), Object.fromEntries([...new Set(rows.join(""))].filter((letter) => letter !== ".").map((letter) => [letter, color])), { flip });
}

export function goFishing(seed: number): Pastime {
  const roll = dice(seed);
  const between = (from: number, to: number) => from + (to - from) * roll(1000) / 1000;
  const passing = [0, 1, 2].map((at) => ({ fish: FISH[at]!, x: SWIM.from + 14 + at * 32, y: 26 + (at % 2) * 3, speed: at % 2 ? -7 : 6 }));
  let [state, left, nibble, clock, caught]: [State, number, number, number, number] = ["waiting", between(SOONEST, LATEST), 0, 0, 0];
  let fish = someFish(roll);

  const turn = (next: State) => {
    state = next;
    left = next === "waiting" ? between(SOONEST, LATEST) : LASTS[next];
    if (next === "waiting") fish = someFish(roll);
    if (next === "landed") caught += 1;
  };

  return {
    figure: { x: BUCKET_AT.x - 1, width: 54 },
    step(seconds, pressed) {
      clock += seconds;
      left -= seconds;
      nibble = Math.max(0, nibble - seconds);
      for (const each of passing) {
        // A line pulled out of the water for nothing scares them.
        each.x = Math.max(SWIM.from, Math.min(SWIM.to, each.x + each.speed * seconds * (state === "missed" ? 6 : 1)));
        if (each.x === SWIM.to) each.speed = -Math.abs(each.speed);
        if (each.x === SWIM.from) each.speed = Math.abs(each.speed);
      }
      if (state === "waiting") {
        if (pressed) turn("missed");
        else if (left <= 0) turn("biting");
        else if (left > 0.5 && nibble === 0 && roll(1000) < seconds * 500) nibble = NIBBLE;
      } else if (state === "biting" && pressed) turn("landed");
      else if (left <= 0) turn(state === "biting" ? "missed" : "waiting");
    },
    paint(raster, time, season) {
      const tick = Math.floor(clock * PACE);
      paintPond(raster, tick, season);
      for (const { fish: shade, x, y, speed } of passing) swimming(raster, shade, x, y, SHADE, speed < 0);
      const wide = fish.rows[0]!.length;
      if (state === "biting") swimming(raster, fish, FLOAT_X - wide + 2, 27, "#1f4b77");
      const tip = { x: READER.x + 36, y: TIP[state] };
      person(raster, { kind: "reader" }, "sit", READER.x, READER.y);
      line(raster, READER.x + 9, 21, tip.x, tip.y + 1, OUTLINE);
      line(raster, READER.x + 9, 20, tip.x, tip.y, "#a8652f");
      raster.sprite(BUCKET, BUCKET_AT.x, BUCKET_AT.y, INKS, { outline: OUTLINE });
      if (caught > 0) badge(raster, caught > 99 ? "99+" : String(caught), caught > 9 ? BUCKET_AT.x : BUCKET_AT.x + 2, BUCKET_AT.y - 10);
      if (state === "landed") {
        // In an arc from the float to the bucket.
        const way = 1 - left / LASTS.landed;
        const x = Math.round(FLOAT_X + (BUCKET_AT.x + 3 - FLOAT_X) * way);
        const y = Math.max(1, Math.round(WATER.y + way - 83 * way * (1 - way)));
        line(raster, tip.x, tip.y, x + 6, y + 3, "#fffaf0");
        raster.sprite(fish.rows, x, y, fish.inks, { flip: true, outline: OUTLINE });
        if (way < 0.3) for (const [dx, dy] of [[-4, -2], [4, -3], [0, -4], [7, -1]] as const) raster.dot(FLOAT_X + dx, WATER.y + dy, "#cdeefb");
      } else {
        const under = state === "biting" ? 3 : nibble > 0 ? 1 : 0;
        const top = WATER.y - 3 + under;
        line(raster, tip.x, tip.y, FLOAT_X + 1, top, "#e9eef2", 2);
        raster.sprite(FLOAT.slice(0, FLOAT.length - under), FLOAT_X, top, INKS);
        raster.rect(FLOAT_X - (under > 0 ? 4 : 2), WATER.y + 1, under > 0 ? 11 : 7, 1, "#cdeefb");
        if (state === "biting") raster.sprite(ALERT, FLOAT_X - 2, WATER.y - 16 + (tick % 2), INKS, { outline: OUTLINE, glow: true });
      }
      if (time === "night") raster.night();
    },
  };
}

function paintPond(raster: Raster, tick: number, season: Season): void {
  const s = SEASONS[season];
  raster.clear();
  for (let row = 0; row < 4; row += 1) raster.rect(22 - row * 2, STRIP.height - 4 + row, 56 + row * 2, 1, row === 0 ? s.stripTop : s.grass);
  water(raster, tick);
  raster.rect(WATER.x - 2, WATER.y + 1, 2, STRIP.height - WATER.y - 1, "#6b431f");
  for (let y = WATER.y; y < STRIP.height; y += 1) {
    const width = BANK.top + (y - WATER.y) * BANK.fall;
    raster.rect(WATER.end, y, width, 1, s.grass);
    raster.rect(WATER.end + width - BANK.top, y, BANK.top, 1, s.stripTop);
  }
  raster.rect(WATER.end, WATER.y + 1, 2, STRIP.height - WATER.y - 1, "#6b431f");
  dock(raster);
}

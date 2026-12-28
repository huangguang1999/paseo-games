import { PLOT, type Season, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { machinesOf, works, type Place } from "../../../core/world/place";
import { FLAG, INKS, OUTLINE } from "../sprites";
import { mist } from "./extras";
import { countBadgeAt } from "./counter";
import { shippingCrate } from "./crate";
import { paintRow, visitors } from "./crew";
import { fence } from "./fence";
import { CELL, growth, pitchOf, SOIL, weed, wet, wetSoil, type Square } from "./field";
import { machine as paintMachine } from "./machine";
import { pigeons } from "./pigeons";
import { construction, setupSign } from "./setup";
import { sprinkler } from "./sprinkler";
import { plotRowWater, plotWater } from "./water";

const WEEDS_PER_SQUARE = [0, 0, 0.8, 1.8, 3.5] as const;

/** Where each agent's plant stands: in rows from the left, and in the middle when it has the field to itself. */
function squares(raster: Raster, { workers }: Place): Square[] {
  const room = raster.width - 4;
  const pitch = pitchOf(workers.length, room);
  const columns = Math.floor(room / pitch);
  const rows = (raster.height - PLOT.head - PLOT.foot) / PLOT.row;
  const used = Math.max(1, Math.ceil(workers.length / columns));
  // A single plant stands in the middle, and its agent beside that.
  const left = (raster.width - (workers.length === 1 ? CELL : Math.min(workers.length, columns) * pitch)) >> 1;
  const top = PLOT.head + (((rows - used) * PLOT.row) >> 1);
  return workers.map((worker, at) => ({
    worker, beside: pitch > CELL,
    x: (used > 1 ? (raster.width - columns * pitch) >> 1 : left) + (at % columns) * pitch,
    bottom: top + (Math.floor(at / columns) + 1) * PLOT.row + 1,
  }));
}

function soil(raster: Raster, plot: Place, tick: number): void {
  const [width, height] = [raster.width, raster.height - PLOT.head];
  // A terminal at work and no agent: nobody waters one plant, so the whole field is wet.
  const all = plot.state === "running" && !plot.workers.some(works);
  raster.rect(1, PLOT.head, width - 2, height, SOIL.edge);
  raster.rect(0, PLOT.head + 1, width, height - 2, SOIL.edge);
  raster.rect(1, PLOT.head + 1, width - 2, height - 3, all ? SOIL.wet : SOIL.dry);
  raster.rect(2, PLOT.head + 1, width - 4, 1, all ? SOIL.line : SOIL.light);
  for (let bottom = PLOT.head + PLOT.row + 2; bottom < raster.height - 3; bottom += PLOT.row) {
    for (const up of [0, 5, 10, 15]) for (let x = up % 2 ? 5 : 3; x < width - 5; x += 7) raster.rect(x, bottom - up, 4, 1, all ? SOIL.wetLine : SOIL.line);
    if (plot.water === "field") plotRowWater(raster, 2, bottom, width - 4, tick);
  }
}

/** One field, seen from above, on a clear ground: behind it stands what belongs to the whole workspace. */
export function paintPlot(raster: Raster, plot: Place, tick: number, time: Time, season: Season, away: boolean, packing = -1): void {
  raster.clear();
  const { width, height } = raster;
  if (plot.worktree) fence(raster, 0, PLOT.head - 6, width, season);
  if (packing < 4) soil(raster, plot, tick);

  const placed = squares(raster, plot);
  const roll = dice(plot.seed);
  const weeds = plot.state === "attention" ? Math.round(WEEDS_PER_SQUARE[plot.wait] * (width / CELL) * ((height - PLOT.head) / (PLOT.row + PLOT.foot))) : 0;
  if (packing < 4) for (let at = 0; at < weeds; at += 1) weed(raster, roll(3), 2 + roll(width - 10), PLOT.head + 4 + roll(height - PLOT.head - 13));

  const machines = machinesOf(plot);
  if (machines > 0) {
    paintMachine(raster, width - 13, 2, tick);
    countBadgeAt(raster, machines, width - 13 - (machines > 9 ? 10 : 6), 5);
  }
  if (plot.pinned) raster.sprite(FLAG, 1, 1, INKS, { outline: OUTLINE });
  if (plot.setup === "blocked") setupSign(raster, 10, PLOT.head - 10);
  else if (plot.setup) construction(raster, plot.setup, 2, PLOT.head - 6, 35, tick, season);
  if (plot.heartbeats > 0) sprinkler(raster, plot.heartbeats, 14, 6, tick);
  pigeons(raster, plot.errands, "plot", tick);

  if (packing < 2) {
    const kept = packing === 1 ? placed.filter((_, at) => at % 2 === 1) : placed;
    for (const square of kept) if (wet(square)) wetSoil(raster, square);
    for (const bottom of new Set(kept.map((square) => square.bottom))) paintRow(raster, plot, kept.filter((square) => square.bottom === bottom), tick);
    visitors(raster, plot, kept, { x: width - 2, bottom: height - PLOT.foot + 1 }, tick);
  }
  if (plot.water) plotWater(raster, plot.water, tick);
  if (packing >= 0) shippingCrate(raster, plot, packing);
  if (away) mist(raster, plot.seed);
  if (time === "night") raster.night();
}

/** What one agent there has grown, with its weeds, for a row in a list. */
export function paintPlant(raster: Raster, plot: Place, time: Time): void {
  raster.clear();
  const ground = raster.height - 3;
  raster.rect(1, ground, raster.width - 2, 3, SOIL.edge);
  raster.rect(2, ground, raster.width - 4, 1, SOIL.dry);
  const worker = plot.workers.find(({ stage }) => stage === "ready") ?? plot.workers[0];
  if (worker) growth(raster, worker, 2, ground);
  const roll = dice(plot.seed);
  for (let at = 0; at < [0, 0, 2, 4, 8][plot.wait]!; at += 1) weed(raster, roll(3), roll(raster.width - 6), ground - 4 + roll(3));
  if (time === "night") raster.night();
}

import { STRIP, type Lane, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import { countBadge } from "./counter";
import type { Raster } from "../../../core/picture/raster";
import { crewOf, machinesOf, type Place } from "../../../core/world/place";
import { FLAG, INKS, MAILBOX, OUTLINE, RAVEN, RAVEN_INKS, SPARKLE, WEEDS } from "../sprites";
import { crop } from "./field";
import { GRASS } from "./ground";
import { fence, house, smoke } from "./house";
import { machine as paintMachine } from "./machine";
import { beats, person, postman, restPose, sleeping, working } from "./people";
import { pigeons } from "./pigeons";
import { construction, setupSign } from "./setup";
import { sprinkler } from "./sprinkler";
import { stripWater } from "./water";

export const GROUND = STRIP.height - 4;
export const ROW = { x: 68, columns: 9, cell: 9 } as const;

/** Who works where along the strip, in picture pixels: each gets an equal share of the field. */
export function stripLanes(plot: Place): readonly Lane[] {
  const { busy } = crewOf(plot);
  const share = (ROW.columns * ROW.cell) / Math.max(1, busy.length);
  const workers = busy.map((worker, index) => ({ id: worker.id, x: Math.round(ROW.x - 1 + index * share), width: Math.floor(share) }));
  const owner = plot.workers.find((worker) => worker.machines > 0);
  return owner ? [...workers, { id: owner.id, x: 170, width: 13 }] : workers;
}

function staminaBar(raster: Raster, value: number, x: number, y: number): void {
  const color = value >= 0.5 ? "#7cc04a" : value >= 0.2 ? "#eea82c" : "#e4573f";
  raster.rect(x - 1, y - 6, 12, 4, OUTLINE);
  raster.rect(x, y - 5, 10, 2, "#3a3550");
  const filled = Math.round(Math.max(0, Math.min(1, value)) * 10);
  if (filled > 0) raster.rect(x, y - 5, filled, 2, color);
}

/** The current farm from the side: house, field and fence on one line of grass. */
export function paintStrip(raster: Raster, plot: Place, tick: number, time: Time): void {
  raster.clear();
  for (let row = 0; row < 4; row += 1) {
    raster.rect(6 - row * 2, GROUND + row, STRIP.width, 1, row === 0 ? "#9ad968" : GRASS);
  }
  house(raster, 8, GROUND - 24, plot.family, time === "night");
  if (plot.pinned) raster.sprite(FLAG, 2, GROUND - 9, INKS, { outline: OUTLINE });
  raster.sprite(MAILBOX, 41, GROUND - 8, INKS, { outline: OUTLINE });
  if (plot.state === "running" || plot.state === "waiting") smoke(raster, 31, GROUND - 25, tick);
  const machines = machinesOf(plot);
  if (machines > 0) {
    paintMachine(raster, 171, 21, tick);
    countBadge(raster, machines, 176, 14);
  }

  const field = ROW;
  raster.rect(field.x - 2, GROUND - 1, field.columns * field.cell + 4, 4, "#6b431f");
  raster.rect(field.x - 1, GROUND - 1, field.columns * field.cell + 2, 2, plot.state === "running" ? "#7d4f2a" : "#96653a");
  for (let column = 0; column < field.columns; column += 1) crop(raster, plot, field.x + column * field.cell, GROUND - 1, column);
  if (plot.state === "attention") {
    const roll = dice(plot.seed);
    for (let weed = 0; weed < [0, 0, 5, 14, 30][plot.wait]!; weed += 1) raster.sprite(WEEDS[roll(WEEDS.length)]!, field.x + roll(field.columns * field.cell - 6), GROUND - 4, { ...INKS, g: "#35702a", G: "#69ad3e" });
    if (plot.wait === 0 && tick % 12 < 6) raster.sprite(SPARKLE, field.x + 6 + ((tick / 12) | 0) % 6 * 13, GROUND - 14, INKS);
  }
  if (!plot.setup || plot.setup === "blocked") fence(raster, STRIP.width - 32, GROUND - 5, machines > 0 ? 19 : 32);
  if (plot.state === "failed") raster.sprite(RAVEN[tick % 14 < 9 ? "stand" : "peck"], STRIP.width - 24, GROUND - 13, { ...INKS, ...RAVEN_INKS }, { outline: "#8d86ad" });
  if (plot.water) stripWater(raster, plot.water, tick);
  if (plot.heartbeats > 0) sprinkler(raster, plot.heartbeats, 140, 25, 18, tick);

  const { busy, resting } = crewOf(plot);
  const ways = beats(busy.length, field.x - 1, field.columns * field.cell, field.cell, () => GROUND - 14);
  busy.forEach((worker, index) => {
    const at = working(raster, worker, index, tick, ways[index]!);
    if (worker.stamina !== null && !worker.asleep) staminaBar(raster, worker.stamina, at.x, at.y);
  });
  resting.slice(0, 1).forEach((worker) => {
    if (worker.asleep) sleeping(raster, worker, 53, GROUND - 14, tick);
    else person(raster, worker, restPose(plot, tick), 53, GROUND - 14);
  });
  if (plot.state === "needs_input") postman(raster, 41, GROUND - 14, tick);
  if (plot.setup === "blocked") setupSign(raster, 157, 18);
  else if (plot.setup) construction(raster, plot.setup, 153, 28, 17, tick);
  pigeons(raster, plot.errands, "strip", tick);
  if (time === "night") raster.night();
}

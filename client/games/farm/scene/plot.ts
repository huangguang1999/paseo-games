import { PLOT, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { crewOf, machinesOf, type Place } from "../../../core/world/place";
import { BUSH, FLAG, FLOWERS, INKS, MAILBOX, OUTLINE, PINE, RAVEN, RAVEN_INKS, ROCK, SPARKLE, STUMP, TREE, WEEDS } from "../sprites";
import { mist } from "./extras";
import { countBadgeAt } from "./counter";
import { shippingCrate } from "./crate";
import { crop, FIELD } from "./field";
import { fence, house, smoke } from "./house";
import { machine as paintMachine } from "./machine";
import { beats, person, postman, restPose, sleeping, working } from "./people";
import { DOOR, path } from "./path";
import { pigeons } from "./pigeons";
import { construction, setupSign } from "./setup";
import { sprinkler } from "./sprinkler";
import { plotRowWater, plotWater } from "./water";

const WEED_COUNT = [0, 0, 9, 28, 72] as const;

/** One farm, seen from above, on a clear ground: the map lays the grass under it. */
export function paintPlot(raster: Raster, plot: Place, tick: number, time: Time, away: boolean, packing = -1): void {
  raster.clear();
  const roll = dice(plot.seed);
  if (plot.worktree) fence(raster, 0, 3, PLOT.width);
  raster.sprite(roll(2) ? TREE : PINE, 78 + roll(4), 5 + roll(3), INKS, { outline: OUTLINE });
  const shrub = roll(2);
  const shrubX = 3 + roll(6);
  const shrubY = 50 + roll(4);
  if (!plot.setup) raster.sprite(shrub ? BUSH : ROCK, shrubX, shrubY, INKS, { outline: OUTLINE });
  if (roll(2)) {
    const stumpX = 24 + roll(5);
    if (!plot.setup) raster.sprite(STUMP, stumpX, 54, INKS, { outline: OUTLINE });
  }
  for (let flower = 0; flower < 5; flower += 1) raster.sprite(FLOWERS[roll(FLOWERS.length)]!, 2 + roll(PLOT.width - 6), 36 + roll(28), INKS);

  // The path from the door to the field.
  path(raster, DOOR.x, 0, 7);
  if (packing !== 4) {
    house(raster, 4, 8, plot.family, time === "night" && plot.state !== "done");
    if (plot.pinned) raster.sprite(FLAG, 37, 6, INKS, { outline: OUTLINE });
  }

  const width = FIELD.columns * FIELD.cell + 2;
  const height = FIELD.rows * FIELD.cell + 4;
  raster.rect(FIELD.x - 1, FIELD.y - 1, width + 2, height + 2, "#6b431f");
  raster.rect(FIELD.x, FIELD.y, width, height, plot.state === "running" ? "#7d4f2a" : "#96653a");
  for (let row = 0; row < FIELD.rows; row += 1) {
    const bottom = FIELD.y + 1 + (row + 1) * FIELD.cell;
    raster.rect(FIELD.x + 1, bottom, width - 2, 1, "#6b431f");
    if (plot.water === "field") plotRowWater(raster, FIELD.x + 1, bottom, width - 2, tick);
    for (let column = 0; column < FIELD.columns; column += 1) {
      const at = row * FIELD.columns + column;
      if (packing < 2 && (packing !== 1 || at % 2 === 0)) crop(raster, plot, FIELD.x + 2 + column * FIELD.cell, bottom, at);
    }
  }
  if (plot.state === "attention" && plot.wait === 0 && tick % 12 < 6) {
    raster.sprite(SPARKLE, FIELD.x + 4 + ((tick / 12) | 0) % 4 * 11, FIELD.y - 2 + ((tick / 12) | 0) % 3 * 9, INKS);
  }

  const weeds = plot.state === "attention" ? WEED_COUNT[plot.wait] : 0;
  for (let weed = 0; weed < weeds; weed += 1) {
    const inField = weed % 3 !== 0;
    const x = inField ? FIELD.x + roll(width - 6) : 2 + roll(PLOT.width - 10);
    const y = inField ? FIELD.y + 3 + roll(height - 6) : 34 + roll(26);
    raster.sprite(WEEDS[roll(WEEDS.length)]!, x, y, { ...INKS, g: "#35702a", G: "#69ad3e" });
  }

  raster.sprite(MAILBOX, 31, 25, INKS, { outline: OUTLINE });
  const machines = machinesOf(plot);
  if (machines > 0) {
    paintMachine(raster, 46, 11, tick);
    countBadgeAt(raster, machines, 58, 15);
  }
  if (plot.heartbeats > 0) sprinkler(raster, plot.heartbeats, 55, 34, 27, tick);
  if (packing !== 4 && (plot.state === "running" || plot.state === "waiting")) smoke(raster, 27, 6, tick);
  if (plot.state === "failed") raster.sprite(RAVEN[tick % 14 < 9 ? "stand" : "peck"], plot.heartbeats > 0 ? 70 : FIELD.x + 20, plot.heartbeats > 0 ? 16 : FIELD.y + 6, { ...INKS, ...RAVEN_INKS }, { outline: "#8d86ad" });

  if (packing < 3) {
    const { busy, resting } = crewOf(plot);
    resting.slice(0, 2).forEach((worker, index) => {
      const x = 4 + index * 12;
      if (worker.asleep) sleeping(raster, worker, x, 33, tick);
      else person(raster, worker, restPose(plot, tick), x, 33);
    });
    // Neighbours stand a row apart; the nearer row is drawn last.
    const ways = beats(busy.length, FIELD.x, width, FIELD.cell, (index) => FIELD.y + 7 + (index % 2) * FIELD.cell);
    for (const row of [0, 1]) busy.forEach((worker, index) => { if (index % 2 === row) working(raster, worker, index, tick, ways[index]!); });
    if (plot.state === "needs_input") postman(raster, 27, 38, tick);
  }
  if (plot.worktree) fence(raster, 0, PLOT.height - 5, PLOT.width);
  if (plot.water) plotWater(raster, plot.water, tick);
  if (plot.setup === "blocked") setupSign(raster, 29, 52);
  else if (plot.setup) construction(raster, plot.setup, 1, 55, 35, tick);
  if (packing >= 0) shippingCrate(raster, plot, packing);
  if (packing !== 4) pigeons(raster, plot.errands, "plot", tick);
  if (away) mist(raster, plot.seed);
  if (time === "night") raster.night();
}

/** One plant with its weeds, for a row in a list. */
export function paintPlant(raster: Raster, plot: Place, time: Time): void {
  raster.clear();
  raster.rect(1, 13, 18, 3, "#6b431f");
  raster.rect(2, 13, 16, 1, "#96653a");
  crop(raster, plot, 6, 13, 1);
  const roll = dice(plot.seed);
  for (let weed = 0; weed < [0, 0, 2, 4, 8][plot.wait]!; weed += 1) {
    raster.sprite(WEEDS[roll(WEEDS.length)]!, roll(14), 9 + roll(3), { ...INKS, g: "#35702a", G: "#69ad3e" });
  }
  if (time === "night") raster.night();
}

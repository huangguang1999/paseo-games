import { STRIP, type Lane, type Season, type Time } from "../../../core/game";
import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { machinesOf, queuedOf, stuck, tasksOf, works, type Place, type Stage, type Worker } from "../../../core/world/place";
import { SEASONS } from "../seasons";
import { FLAG, INKS, OUTLINE } from "../sprites";
import { badge, countBadge } from "./counter";
import { paintRow, visitors } from "./crew";
import { fence } from "./fence";
import { BED, CELL, pitchOf, SOIL, weed, wet, widthOf, type Square } from "./field";
import { machine as paintMachine } from "./machine";
import { mine } from "./mine";
import { pigeons } from "./pigeons";
import { reader } from "./reader";
import { construction, setupSign } from "./setup";
import { sprinkler } from "./sprinkler";
import { stripWater } from "./water";
import { BOARD, MAIL, mailbox, noticeBoard, YARD } from "./yard";

export const GROUND = STRIP.height - 4;
const MACHINE = { x: 201, y: 21 } as const;
/** Where snow lies a little higher, on the grass either side of the bed. */
const DRIFTS = [[YARD + 9, 5], [YARD + 16, 4], [BED.x + BED.width + 4, 6], [BED.x + BED.width + 13, 4]] as const;

/** Who has a place in the strip when not everybody fits. */
const FIRST: readonly Stage[] = ["asking", "failed", "starting", "new", "working", "ready", "seen"];
const rank = ({ stage, open }: Worker) => FIRST.indexOf(stage) + Number(!open) / 2;

/** The plants of the strip in the order the agents came, and how many more there are. */
function squares({ workers }: Place): { shown: readonly Square[]; more: number } {
  const pitch = pitchOf(workers.length, BED.width);
  const room = Math.floor(BED.width / pitch);
  // The last square says how many are left out.
  const count = workers.length > room ? room - 1 : workers.length;
  const chosen = new Set([...workers].sort((a, b) => rank(a) - rank(b)).slice(0, count));
  const shown = workers.filter((worker) => chosen.has(worker)).map((worker, at) => ({ worker, x: BED.x + at * pitch, bottom: GROUND, beside: pitch > CELL }));
  return { shown, more: workers.length - count };
}

/** Which stretch of the strip belongs to which agent. */
export function stripLanes(plot: Place): readonly Lane[] {
  const lanes: Lane[] = squares(plot).shown.map((square) => ({ id: square.worker.id, of: "worker", x: square.x, width: widthOf(square) }));
  const add = (of: Lane["of"], owner: Worker | undefined, place: { x: number; width: number }) => { if (owner) lanes.push({ id: owner.id, of, ...place }); };
  add("queued", plot.workers.find(({ queued }) => queued > 0), MAIL);
  add("tasks", plot.workers.find(({ tasks }) => tasks), BOARD);
  add("machines", plot.workers.find(({ machines }) => machines > 0), { x: MACHINE.x - 1, width: 13 });
  return lanes;
}

function staminaBar(raster: Raster, value: number, x: number, y: number): void {
  const color = value >= 0.5 ? "#7cc04a" : value >= 0.2 ? "#eea82c" : "#e4573f";
  raster.rect(x - 1, y - 6, 12, 4, OUTLINE);
  raster.rect(x, y - 5, 10, 2, "#3a3550");
  const filled = Math.round(Math.max(0, Math.min(1, value)) * 10);
  if (filled > 0) raster.rect(x, y - 5, filled, 2, color);
}

/** The field in front from the side, one plant for each agent, on one line of grass. */
export function paintStrip(raster: Raster, plot: Place, tick: number, time: Time, season: Season, walked: number | null): void {
  const s = SEASONS[season];
  raster.clear();
  const [tasks, queued] = [tasksOf(plot), queuedOf(plot)];
  const left = queued > 0 ? 2 : tasks ? BOARD.x + 1 : YARD + 6;
  for (let row = 0; row < 4; row += 1) raster.rect(left - row * 2, GROUND + row, STRIP.width, 1, row === 0 ? s.stripTop : s.grass);
  if (queued > 0) mailbox(raster, queued);
  if (tasks) noticeBoard(raster, tasks);
  const machines = machinesOf(plot);
  if (!plot.setup || plot.setup === "blocked") fence(raster, STRIP.width - 32, GROUND - 5, machines > 0 ? 17 : 32, season);
  if (season === "winter") for (const [x, width] of DRIFTS) raster.rect(x, GROUND - 1, width, 1, s.snow[2]);
  if (machines > 0) {
    paintMachine(raster, MACHINE.x, MACHINE.y, tick);
    countBadge(raster, machines, MACHINE.x + 5, MACHINE.y - 7);
  }
  if (plot.pinned) raster.sprite(FLAG, YARD + 2, GROUND - 9, INKS, { outline: OUTLINE });
  pigeons(raster, plot.errands, "strip", tick);

  const blows = Math.max(0, ...plot.workers.filter(stuck).map(({ failures }) => failures));
  if (blows > 0) mine(raster, plot.seed, blows, GROUND);
  raster.rect(BED.x - 2, GROUND - 1, BED.width + 4, 4, SOIL.edge);
  raster.rect(BED.x - 1, GROUND - 1, BED.width + 2, 2, plot.state === "running" && !plot.workers.some(works) ? SOIL.wet : SOIL.dry);
  const { shown, more } = squares(plot);
  if (plot.state === "attention") {
    const roll = dice(plot.seed);
    for (let at = 0; at < [0, 0, 5, 14, 30][plot.wait]!; at += 1) weed(raster, roll(3), BED.x + roll(BED.width - 6), GROUND - 4);
  }
  for (const square of shown) if (wet(square)) raster.rect(square.x, GROUND - 1, widthOf(square), 2, SOIL.wet);
  paintRow(raster, plot, shown, tick, ({ stamina }, at) => { if (stamina !== null) staminaBar(raster, stamina, at.x, at.y); });
  if (more > 0) badge(raster, `+${more}`, BED.x + BED.width - (more > 9 ? 14 : 12), GROUND - 10);
  if (plot.water) stripWater(raster, plot.water, tick);
  if (plot.heartbeats > 0) sprinkler(raster, plot.heartbeats, 187, 25, tick);
  visitors(raster, plot, shown, { x: BED.x + BED.width, bottom: GROUND }, tick);
  if (plot.setup === "blocked") setupSign(raster, 187, 18);
  else if (plot.setup) construction(raster, plot.setup, 183, 28, 17, tick, season);
  if (walked !== null) reader(raster, plot, walked, GROUND);
  if (time === "night") raster.night();
}

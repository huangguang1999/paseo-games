// Paints every state of the farm, by day and by night, into preview/ as PNG files: `npm run preview`.
// Look at them after changing a drawing; the tests only know that something was painted.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { BACKDROP, floorHeight, GROUND_TILE, HOME, LINK, NEWS, PACK_STEPS, plotHeight, plotWidth, POT, STRIP, WALK_STEPS, type Pot, type Season, type Time } from "../client/core/game";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { floorsOf } from "../client/core/world/hall";
import type { Place } from "../client/core/world/place";
import { farmScene } from "../client/games/farm/scene";
import type { Archived } from "../shared/archive";
import { aPlace, aWorker, plotRaster } from "../test/helpers";

const OUT = "preview";
const SCALE = 6;
const TILE = { width: 216, height: 128 } as const;

type Kind = "both" | "link" | "pack" | "pot" | "news" | "pond" | "hall";
interface Example {
  name: string;
  place?: Place;
  tick?: number;
  step?: number;
  pot?: Pot;
  lit?: boolean;
  /** Seconds of fishing, with a press whenever a fish bites or never. */
  fished?: { seconds: number; pulls: boolean };
  /** The sizes of the projects on one floor. */
  projects?: readonly number[];
}
interface Feature { name: string; kind: Kind; examples: readonly Example[] }

const place = (fields: Parameters<typeof aPlace>[0] = {}) => aPlace({ state: "running", ...fields });
const machine = (count: number) => [aWorker("machine", { stage: "seen", machines: count })];
const both = (name: string, fields: Parameters<typeof aPlace>[0], tick = 0): Example => ({ name, place: place(fields), tick });

const STATE_OF = { starting: "running", new: "running", working: "running", asking: "needs_input", failed: "failed", ready: "attention", seen: "done" } as const;
const crowd = (count: number) => Array.from({ length: count }, (_, at) => aWorker(`agent-${at}`, {
  stage: (["working", "ready", "seen", "seen", "new", "seen", "ready"] as const)[at % 7]!, open: at % 7 !== 3 && at % 7 !== 5, stamina: at % 7 === 0 ? 0.6 : null, kind: (["claude", "gemini", "kimi", "deepseek"] as const)[at % 4]!,
}));

const FEATURES: readonly Feature[] = [
  { name: "stages", kind: "both", examples: [
    ...(["starting", "new", "working", "asking", "failed", "ready", "seen"] as const).map((stage) =>
      both(stage.toUpperCase(), { state: STATE_OF[stage], workers: [aWorker("tomato-3", { stage })] })),
    both("SEEN CLOSED", { state: "done", workers: [aWorker("tomato-3", { stage: "seen", open: false })] }),
    both("WAITING", { state: "waiting", workers: [aWorker("tomato-3", { stage: "seen" })] }),
    both("NOBODY", { state: "done" }), both("TERMINAL", { state: "running" }), both("NOBODY FAILED", { state: "failed" }), both("NOBODY ASKS", { state: "needs_input" }),
  ] },
  { name: "crowd", kind: "both", examples: [
    ...[1, 2, 3, 4, 5, 8, 9, 16, 17, 26].map((count) => both(`${count} AGENTS`, { state: "running", workers: crowd(count) })),
    ...([1, 2, 3, 4] as const).map((wait) => both(`WEEDS ${wait}`, { state: "attention", wait, workers: [aWorker(`w${wait}`, { stage: "ready" })] })),
    both("AWAY SEEDS", { state: "attention", worktree: true, pinned: true, workers: crowd(3) }),
  ] },
  { name: "setup", kind: "both", examples: [
    both("RUN TICK 0", { setup: "running", state: "done" }, 0),
    both("RUN TICK 1", { setup: "running", state: "done" }, 1),
    both("FAILED", { setup: "failed", state: "done" }),
    both("BLOCKED", { setup: "blocked", state: "done" }),
    both("RUN WORKTREE", { setup: "running", state: "done", worktree: true }),
  ] },
  { name: "water", kind: "both", examples: [
    both("NONE", { water: null }), both("FIELD 0", { water: "field" }, 0), both("FIELD 1", { water: "field" }, 1),
    both("GATE", { water: "gate" }), both("RIVER", { water: "river" }),
  ] },
  { name: "machines", kind: "both", examples: [
    both("NONE", { workers: machine(0) }), both("ONE 0", { workers: machine(1) }, 0), both("ONE 1", { workers: machine(1) }, 1),
    both("TWO", { workers: machine(2) }), both("TEN", { workers: machine(10) }),
  ] },
  { name: "heartbeats", kind: "both", examples: [
    both("NONE", {}), both("ONE 0", { heartbeats: 1 }, 0), both("ONE 1", { heartbeats: 1 }, 1),
    both("TWO", { heartbeats: 2 }), both("TEN", { heartbeats: 10 }),
  ] },
  { name: "errands", kind: "both", examples: [
    both("NONE", { state: "done" }), both("OUT 0", { state: "done", errands: { out: 1, home: 0 } }, 0),
    both("OUT 1", { state: "done", errands: { out: 1, home: 0 } }, 1),
    both("HOME", { state: "done", errands: { out: 0, home: 3 } }),
    both("BOTH", { state: "done", errands: { out: 2, home: 2 } }),
  ] },
  { name: "stamina", kind: "both", examples: [
    both("NULL", { workers: [aWorker("a")] }),
    both("LEVELS", { workers: [aWorker("a", { stamina: 1 }), aWorker("b", { stamina: 0.5 }), aWorker("c", { stamina: 0.3 }), aWorker("d", { stamina: 0.1 })] }),
  ] },
  { name: "asleep", kind: "both", examples: [
    both("AWAKE", { workers: [aWorker("a")] }),
    both("ASLEEP 0", { workers: [aWorker("a", { asleep: true })] }, 0),
    both("ASLEEP 1", { workers: [aWorker("a", { asleep: true })] }, 1),
    both("FOUR ASLEEP", { workers: ["a", "b", "c", "d"].map((id) => aWorker(id, { asleep: true })) }),
  ] },
  { name: "yard", kind: "both", examples: [
    ...[0, 2, 5].map((done) => both(`TASKS ${done} OF 5`, { workers: [aWorker("a", { tasks: { done, total: 5 } })] })),
    both("TASKS 17 OF 24", { workers: [aWorker("a", { tasks: { done: 17, total: 24 } })] }),
    both("ONE LETTER", { workers: [aWorker("a", { queued: 1 })] }), both("LETTERS AND TASKS", { pinned: true, errands: { out: 1, home: 1 }, workers: [aWorker("a", { queued: 3, tasks: { done: 4, total: 9 } })] }),
  ] },
  { name: "mine", kind: "both", examples: [
    both("ALONE 0", { workers: [aWorker("a", { failures: 3, stamina: 0.6 })] }, 0), both("ALONE 1", { workers: [aWorker("a", { failures: 4, stamina: 0.6 })] }, 4),
    both("BESIDE OTHERS", { workers: [...crowd(3), aWorker("z", { failures: 12, stamina: 0.3 })] }), both("CROWD", { workers: [...crowd(6), aWorker("z", { failures: 5 })] }),
  ] },
  { name: "combined", kind: "both", examples: [
    both("ALL AWAKE", { setup: "running", water: "river", heartbeats: 10, pinned: true, worktree: true, errands: { out: 1, home: 2 },
      workers: ["a", "b", "c", "d"].map((id, index) => aWorker(id, { machines: index === 0 ? 10 : 0, stamina: [1, 0.5, 0.3, 0.1][index] })) }, 0),
    both("ALL SLEEP", { state: "failed", setup: "failed", water: "gate", heartbeats: 2, errands: { out: 1, home: 2 },
      workers: ["a", "b", "c", "d"].map((id, index) => aWorker(id, { asleep: true, machines: index === 0 ? 2 : 0 })) }, 1),
    both("BLOCKED INPUT", { state: "needs_input", setup: "blocked", water: "field", heartbeats: 1, errands: { out: 1, home: 1 },
      workers: [aWorker("a", { machines: 1, stamina: 0.5 })] }, 0),
  ] },
  { name: "link", kind: "link", examples: [{ name: "LINK" }] },
  { name: "pack", kind: "pack", examples: Array.from({ length: PACK_STEPS }, (_, step) => ({
    name: `STEP ${step}`, step, place: place({ state: "attention", workers: [aWorker("a"), aWorker("b", { stage: "seen" })] }),
  })) },
  { name: "pot", kind: "pot", examples: [
    { name: "GROWN 0", pot: { seed: 7, grown: 0, paused: false } },
    { name: "GROWN 1", pot: { seed: 7, grown: 0.34, paused: false }, tick: 12 },
    { name: "GROWN 2", pot: { seed: 7, grown: 0.67, paused: false } },
    { name: "GROWN 3", pot: { seed: 7, grown: 1, paused: false } },
    { name: "PAUSED", pot: { seed: 7, grown: 1, paused: true }, tick: 12 },
  ] },
  { name: "news", kind: "news", examples: [
    { name: "DARK 0", lit: false, tick: 0 }, { name: "DARK 1", lit: false, tick: 1 },
    { name: "LIT 0", lit: true, tick: 0 }, { name: "LIT 1", lit: true, tick: 1 },
  ] },
  { name: "pond", kind: "pond", examples: [
    ...[0.1, 2.7, 3.5, 3.9].map((seconds) => ({ name: `IDLE ${seconds * 10}`, fished: { seconds, pulls: false } })),
    ...[3.3, 3.6, 3.9, 60].map((seconds) => ({ name: `PULLS ${seconds * 10}`, fished: { seconds, pulls: true } })),
  ] },
  { name: "hall", kind: "hall", examples: [
    { name: "ONE PROJECT", projects: [20] }, { name: "SMALL ONES", projects: [3, 1] },
  ] },
];

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer = Buffer.alloc(0)): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const part = Buffer.alloc(12 + data.length);
  part.writeUInt32BE(data.length, 0);
  body.copy(part, 4);
  part.writeUInt32BE(crc32(body), 8 + data.length);
  return part;
}

function png(raster: Raster): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(raster.width, 0);
  head.writeUInt32BE(raster.height, 4);
  head[8] = 8;
  head[9] = 6;
  const stride = raster.width * 4;
  const raw = Buffer.alloc((stride + 1) * raster.height);
  const pixels = Buffer.from(raster.data.buffer, raster.data.byteOffset, raster.data.byteLength);
  for (let y = 0; y < raster.height; y += 1) pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND"),
  ]);
}

function rgb(hex: string): readonly [number, number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255];
}

function put(raster: Raster, x: number, y: number, color: readonly [number, number, number, number]): void {
  if (x < 0 || y < 0 || x >= raster.width || y >= raster.height) return;
  raster.data.set(color, (y * raster.width + x) * 4);
}

function fill(raster: Raster, hex: string): void {
  const color = rgb(hex);
  for (let at = 0; at < raster.data.length; at += 4) raster.data.set(color, at);
}

function blit(target: Raster, source: Raster, left: number, top: number, background?: (x: number, y: number) => readonly [number, number, number, number]): void {
  for (let y = 0; y < source.height; y += 1) for (let x = 0; x < source.width; x += 1) {
    const at = (y * source.width + x) * 4;
    const color = source.data[at + 3] === 0 ? background?.(x, y) : source.data.subarray(at, at + 4);
    if (color) put(target, left + x, top + y, color as readonly [number, number, number, number]);
  }
}

function magnify(source: Raster, scale = SCALE): Raster {
  const target = createRaster(source.width * scale, source.height * scale);
  for (let y = 0; y < target.height; y += 1) for (let x = 0; x < target.width; x += 1) {
    const at = (Math.floor(y / scale) * source.width + Math.floor(x / scale)) * 4;
    target.data.set(source.data.subarray(at, at + 4), (y * target.width + x) * 4);
  }
  return target;
}

const FONT: Readonly<Record<string, string>> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
  F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
  K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "101111111111101", O: "010101101101010",
  P: "110101110100100", Q: "010101101111011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
  Z: "111001010100111", "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
  "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010", "8": "010101010101010",
  "9": "111101111001110", " ": "000000000000000", "-": "000000111000000", "+": "000010111010000",
};

function text(raster: Raster, value: string, left: number, top: number): void {
  for (const [index, letter] of [...value].entries()) {
    const rows = FONT[letter] ?? FONT[" "]!;
    for (let at = 0; at < 15; at += 1) if (rows[at] === "1") put(raster, left + index * 4 + at % 3, top + Math.floor(at / 3), rgb("#fffaf0"));
  }
}

function paintExample(feature: Feature, example: Example, time: Time): Raster {
  const tile = createRaster(TILE.width, TILE.height);
  fill(tile, "#2f1a12");
  text(tile, `${feature.name} ${example.name}`.toUpperCase(), 1, 1);
  const ground = createRaster(GROUND_TILE, GROUND_TILE);
  farmScene.ground(ground, time, "summer");
  const groundAt = (x: number, y: number) => {
    const at = ((y % GROUND_TILE) * GROUND_TILE + (x % GROUND_TILE)) * 4;
    return ground.data.subarray(at, at + 4) as unknown as readonly [number, number, number, number];
  };
  const flat = () => rgb(time === "day" ? "#fbf3dc" : "#241c40");
  const tick = example.tick ?? 0;
  if (feature.kind === "both") {
    const plot = plotRaster(example.place!);
    farmScene.plot(plot, example.place!, tick, time, "summer", false);
    blit(tile, plot, 0, 8, groundAt);
    const strip = createRaster(STRIP.width, STRIP.height);
    farmScene.strip(strip, example.place!, tick, time, "summer", WALK_STEPS);
    blit(tile, strip, 0, 91, flat);
    return tile;
  }
  if (feature.kind === "pond") {
    const strip = createRaster(STRIP.width, STRIP.height);
    const [pastime, alert] = [farmScene.pastime(4), rgb("#fffaf0").slice(0, 3).join()];
    for (let at = 0; at < example.fished!.seconds; at += 1 / 30) {
      const bites = [7, 8].some((y) => strip.data.slice((y * STRIP.width + 126) * 4, (y * STRIP.width + 126) * 4 + 3).join() === alert);
      pastime.step(1 / 30, example.fished!.pulls && bites);
      pastime.paint(strip, "day", "summer");
    }
    pastime.paint(strip, time, "summer");
    blit(tile, strip, 0, 40, flat);
    return tile;
  }
  if (feature.kind === "hall") {
    let made = 0;
    const cases = example.projects!.map((count, project) => Array.from({ length: count }, (_, at): Archived => ({
      id: `${project}-${at}`, name: "", projectId: String(project), project: "", archivedAt: "", agents: Array.from({ length: at % 7 === 5 ? 0 : at % 5 === 3 ? 4 : 1 }, () => `kept-${made += 1}`),
    })));
    const [floor] = floorsOf(cases.flat(), TILE.width);
    const hall = createRaster(TILE.width, floorHeight(floor!.shelves));
    farmScene.hall(hall, floor!.cases, time, "summer");
    blit(tile, hall, 0, 8);
    return tile;
  }
  const size = feature.kind === "link" ? LINK : feature.kind === "pot" ? POT : NEWS;
  const picture = feature.kind === "pack" ? plotRaster(example.place!) : createRaster(size.width, size.height);
  if (feature.kind === "link") farmScene.link(picture, time);
  else if (feature.kind === "pack") farmScene.pack(picture, example.place!, example.step!, time, "summer");
  else if (feature.kind === "pot") farmScene.pot(picture, example.pot!, tick, time);
  else farmScene.news(picture, example.lit!, tick, time);
  blit(tile, picture, 0, 8, feature.kind === "pot" || feature.kind === "news" ? flat : groundAt);
  return tile;
}

function featureSheet(feature: Feature, time: Time, columns: number): Raster {
  const rows = Math.ceil(feature.examples.length / columns);
  const sheet = createRaster(columns * TILE.width + columns - 1, rows * TILE.height + rows - 1);
  fill(sheet, "#6b3a1f");
  feature.examples.forEach((example, index) => {
    blit(sheet, paintExample(feature, example, time), (index % columns) * (TILE.width + 1), Math.floor(index / columns) * (TILE.height + 1));
  });
  return sheet;
}

function fullSheet(time: Time): Raster {
  const columns = Math.max(...FEATURES.map((feature) => feature.examples.length));
  const sheet = createRaster(columns * TILE.width + columns - 1, FEATURES.length * (TILE.height + 1) - 1);
  fill(sheet, "#6b3a1f");
  FEATURES.forEach((feature, row) => feature.examples.forEach((example, index) => {
    blit(sheet, paintExample(feature, example, time), index * (TILE.width + 1), row * (TILE.height + 1));
  }));
  return sheet;
}

const ALL_SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"];

function seasonPanel(season: Season, time: Time): Raster {
  const panel = createRaster(652, 648);
  fill(panel, "#2f1a12");
  const title = createRaster(80, 7);
  fill(title, "#2f1a12");
  text(title, season.toUpperCase(), 1, 1);
  blit(panel, magnify(title, 2), 2, 1);

  const backdrop = createRaster(BACKDROP.width, BACKDROP.height);
  farmScene.backdrop(backdrop, time, season);
  blit(panel, backdrop, 0, 16);

  const ground = createRaster(GROUND_TILE, GROUND_TILE);
  farmScene.ground(ground, time, season);
  const groundAt = (x: number, y: number) => {
    const at = ((y % GROUND_TILE) * GROUND_TILE + (x % GROUND_TILE)) * 4;
    return ground.data.subarray(at, at + 4) as unknown as readonly [number, number, number, number];
  };
  const flat = () => rgb(time === "day" ? "#fbf3dc" : "#241c40");

  const home = createRaster(HOME.width, HOME.height);
  farmScene.home(home, time, season);
  const homeOnGround = createRaster(HOME.width, HOME.height);
  blit(homeOnGround, home, 0, 0, groundAt);
  blit(panel, magnify(homeOnGround, 2), 0, 380);

  const patch = createRaster(GROUND_TILE * 4, HOME.height);
  for (let y = 0; y < patch.height; y += 1) for (let x = 0; x < patch.width; x += 1) put(patch, x, y, groundAt(x, y));
  blit(panel, magnify(patch, 2), 260, 380);

  const sample = place({ state: "attention", pinned: true, workers: crowd(3) });
  const free = createRaster(plotWidth(2), plotHeight(1));
  farmScene.free(free, 7, time, season);
  const freeOnGround = createRaster(free.width, free.height);
  blit(freeOnGround, free, 0, 0, groundAt);
  blit(panel, magnify(freeOnGround, 2), 0, 560);

  const strip = createRaster(STRIP.width, STRIP.height);
  farmScene.strip(strip, sample, 0, time, season, WALK_STEPS);
  const stripCard = createRaster(STRIP.width, STRIP.height);
  blit(stripCard, strip, 0, 0, flat);
  blit(panel, magnify(stripCard, 2), 284, 560);
  return panel;
}

function seasonsSheet(time: Time): Raster {
  const [wide, high] = [652, 648];
  const sheet = createRaster(wide * 2 + 3, high * 2 + 3);
  fill(sheet, "#6b3a1f");
  ALL_SEASONS.forEach((season, index) => {
    blit(sheet, seasonPanel(season, time), (index % 2) * (wide + 3), Math.floor(index / 2) * (high + 3));
  });
  return sheet;
}

mkdirSync(OUT, { recursive: true });
for (const time of ["day", "night"] as const) {
  const backdrop = createRaster(BACKDROP.width, BACKDROP.height);
  farmScene.backdrop(backdrop, time, "summer");
  writeFileSync(`${OUT}/backdrop-${time}.png`, png(magnify(backdrop, 2)));
  writeFileSync(`${OUT}/seasons-${time}.png`, png(seasonsSheet(time)));
  writeFileSync(`${OUT}/preview-${time}.png`, png(magnify(fullSheet(time))));
  for (const feature of FEATURES) writeFileSync(`${OUT}/${feature.name}-${time}.png`, png(magnify(featureSheet(feature, time, 2))));
}
console.log(`Wrote ${FEATURES.length * 2 + 6} PNG files to ${OUT}`);


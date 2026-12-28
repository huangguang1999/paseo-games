import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LINK, NEWS, PACK_STEPS, PLOT, plotHeight, plotWidth, POT, STRIP, type Pot, type Time } from "../client/core/game";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { ICON_ART } from "../client/core/skin/icon-art";
import type { Place } from "../client/core/world/place";
import { FARM_ICONS } from "../client/games/farm/icons";
import { LEAF, PLANTS, plantOf, RARITIES } from "../client/games/farm/plants";
import { farmScene } from "../client/games/farm/scene";
import { RIPE } from "../client/games/farm/sprites";
import { GROUND_ROW, POUR_FRAMES } from "../client/games/farm/working-art";
import { aPlace, aWorker, plotRaster } from "./helpers";

/** What only the farm promises; what every game must hold to is in `games.test.ts`. */


describe("the watering can", () => {
  const drawn = (rows: readonly string[]) => rows.map((row, at) => (/[^.]/.test(row) ? at : -1)).filter((at) => at >= 0);
  /** The can alone: drops fall left of it, below its spout. */
  const can = (rows: readonly string[]) => rows.map((row, at) => (at < 10 ? row : at === 10 ? row.slice(3) : at === 11 ? row.slice(4) : row.slice(6)));

  it("stands on the ground in every frame, and no drop falls below it", () => {
    for (const rows of POUR_FRAMES) {
      expect(can(rows)[GROUND_ROW]).toMatch(/k/);
      expect(Math.max(...drawn(rows))).toBe(GROUND_ROW);
    }
  });

  it("holds still while the drops fall", () => {
    for (const rows of POUR_FRAMES) expect(can(rows)).toEqual(can(POUR_FRAMES[0]));
    expect(new Set(POUR_FRAMES.map((rows) => rows.join())).size).toBe(POUR_FRAMES.length);
  });

  it("stands on the same line as the sapling beside it, which is centred on the grid", () => {
    expect(FARM_ICONS.running).toBe(POUR_FRAMES[0]);
    const sapling = ICON_ART.fork;
    expect(Math.floor((16 - sapling.length) / 2) + sapling.length - 1).toBe(GROUND_ROW);
  });
});

type View = "plot" | "strip";
/** One place in either view. */
function draw(view: View, fields: Partial<Place>, tick = 0, time: Time = "day"): Raster {
  const place = aPlace({ state: "done", ...fields });
  const raster = view === "plot" ? plotRaster(place) : createRaster(STRIP.width, STRIP.height);
  if (view === "plot") farmScene.plot(raster, place, tick, time, false);
  else farmScene.strip(raster, place, tick, time, "summer");
  return raster;
}
const hash = (raster: Raster) => createHash("sha1").update(raster.data).digest("hex");
const print = (...picture: Parameters<typeof draw>) => hash(draw(...picture));
const VIEWS = ["plot", "strip"] as const;

describe("plants", () => {
  it("are drawn twelve wide, in colours each has, and look like no other", () => {
    for (const { name, ripe, inks } of PLANTS.values()) {
      const letters = { ...LEAF, ...inks };
      for (const row of ripe) {
        expect(row, name).toHaveLength(12);
        for (const letter of row) if (letter !== ".") expect(letters, name).toHaveProperty(letter);
      }
      expect(ripe.length, name).toBeLessThan(PLOT.row);
    }
    expect(PLANTS.size).toBe(24);
    expect(new Set([...PLANTS.values()].map(({ ripe }) => ripe.join())).size).toBe(24);
  });

  it("come up as often as their rarity says, parsnips most of all", () => {
    const counts = new Map<string, number>();
    const total = 20_000;
    for (let at = 0; at < total; at += 1) { const { name } = plantOf(`agent-${at}`); counts.set(name, (counts.get(name) ?? 0) + 1); }
    for (const { share, plants } of Object.values(RARITIES)) {
      const found = plants.reduce((sum, name) => sum + (counts.get(name) ?? 0), 0);
      expect(Math.abs((found / total) * 100 - share)).toBeLessThan(1.5);
    }
    expect([...counts].sort((a, b) => b[1] - a[1])[0]![0]).toBe("parsnip");
    expect(counts.size).toBe(24);
    expect(plantOf("agent-7")).toBe(plantOf("agent-7"));
  });

  it("show the same plant for an agent wherever it is looked at, and another for another", () => {
    const grown = Array.from({ length: 12 }, (_, at) => `agent-${at}`);
    for (const view of VIEWS) expect(new Set(grown.map((id) => print(view, { workers: [aWorker(id, { stage: "ready" })] }))).size).toBe(new Set(grown.map((id) => plantOf(id).name)).size);
  });

  it("shine by night where they are wonders", () => {
    const wonder = Array.from({ length: 400 }, (_, at) => `agent-${at}`).find((id) => plantOf(id).glows)!;
    const [day, night] = (["day", "night"] as const).map((time) => draw("strip", { workers: [aWorker(wonder, { stage: "ready" })] }, 0, time)) as [Raster, Raster];
    const same = Array.from({ length: day.data.length / 4 }, (_, at) => at * 4).filter((at) => day.data[at + 3] === 255 && day.data.subarray(at, at + 3).every((channel, part) => channel === night.data[at + part]));
    expect(same.length).toBeGreaterThan(10);
  });
});

describe("a field", () => {
  it("has a square for every agent on the map, and grows with them", () => {
    const sizes = [0, 1, 4, 5, 9, 17, 30].map((count) => { const { width, height } = draw("plot", { workers: Array.from({ length: count }, (_, at) => aWorker(`w${at}`)) }); return `${width}x${height}`; });
    expect(sizes).toEqual(["68x42", "68x42", "68x42", "68x62", "140x62", "212x62", "212x82"]);
  });

  it("keeps the plants in the middle when the row is higher than it needs", () => {
    const place = aPlace({ state: "done", workers: [aWorker("a", { stage: "seen" })] });
    const tall = createRaster(plotWidth(1), plotHeight(2));
    farmScene.plot(tall, place, 0, "day", false);
    const small = draw("plot", place);
    const greens = (raster: Raster) => { const rows: number[] = []; for (let at = 0; at < raster.data.length; at += 4) if (raster.data[at + 1]! > raster.data[at]! + 20) rows.push(Math.floor(at / 4 / raster.width)); return Math.min(...rows); };
    expect(greens(tall)).toBe(greens(small) + 10);
  });

  it("is wet all over when only a terminal is at work", () => {
    for (const view of VIEWS) expect(print(view, { state: "running" })).not.toBe(print(view, { state: "done" }));
  });

  it("says in the strip how many agents are left out", () => {
    const crew = (count: number) => Array.from({ length: count }, (_, at) => aWorker(`w${at}`, { stage: "seen", open: false }));
    expect(farmScene.lanes(aPlace({ workers: crew(8) }))).toHaveLength(8);
    expect(farmScene.lanes(aPlace({ workers: crew(9) }))).toHaveLength(7);
    expect(print("strip", { workers: crew(9) })).not.toBe(print("strip", { workers: crew(10) }));
  });
});

describe("fence setup", () => {
  it("shows every setup state in both views, with or without a worktree", () => {
    for (const view of VIEWS) for (const worktree of [false, true]) {
      for (const setup of ["running", "failed", "blocked"] as const) expect(print(view, { setup, worktree })).not.toBe(print(view, { worktree }));
    }
  });

  it("knocks the hammer in two frames without moving a finished or blocked fence", () => {
    for (const view of VIEWS) {
      expect(print(view, { setup: "running" }, 0)).not.toBe(print(view, { setup: "running" }, 1));
      for (const setup of ["failed", "blocked"] as const) expect(print(view, { setup }, 0)).toBe(print(view, { setup }, 1));
    }
    expect(farmScene.moves(aPlace({ state: "done", setup: "running" }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", setup: "failed" }))).toBe(false);
  });
});

describe("water", () => {
  it("distinguishes water in the field, at a closed gate, and flowing out", () => {
    for (const view of VIEWS) {
      expect(new Set([null, "field", "gate", "river"].map((water) => print(view, { water: water as Place["water"] }))).size).toBe(4);
      for (const water of ["field", "river"] as const) expect(print(view, { water }, 0)).not.toBe(print(view, { water }, 1));
      expect(print(view, { water: "gate" }, 0)).toBe(print(view, { water: "gate" }, 1));
    }
    expect((["field", "river", "gate"] as const).map((water) => farmScene.moves(aPlace({ state: "done", water })))).toEqual([true, true, false]);
  });
});

describe("machines", () => {
  const owner = (machines: number) => ({ workers: [aWorker("owner", { stage: "seen", machines })] });

  it("runs one machine for the summed count, with two spark frames and a count badge", () => {
    for (const view of VIEWS) {
      expect(new Set([0, 1, 2, 10].map((count) => print(view, owner(count)))).size).toBe(4);
      expect(print(view, owner(1), 0)).not.toBe(print(view, owner(1), 1));
      const two = (a: number, b: number) => print(view, { workers: [aWorker("a", { stage: "seen", machines: a }), aWorker("b", { stage: "seen", machines: b })] });
      expect(two(1, 2)).toBe(two(3, 0));
    }
    expect(farmScene.moves(aPlace({ state: "done", ...owner(1) }))).toBe(true);
  });

  it("adds a separate click lane for the first worker who owns a machine", () => {
    const lanes = farmScene.lanes(aPlace({ workers: [aWorker("a"), aWorker("b", { stage: "seen", machines: 2 }), aWorker("c", { machines: 3 })] }));
    expect(lanes.map((lane) => lane.id)).toEqual(["a", "b", "c", "b"]);
    expect(lanes.at(-1)).toEqual({ id: "b", of: "machines", x: 200, width: 13 });
  });
});

describe("heartbeats", () => {
  it("sprays in two frames and uses the shared count badges", () => {
    for (const view of VIEWS) {
      expect(new Set([0, 1, 2, 10].map((heartbeats) => print(view, { heartbeats }))).size).toBe(4);
      expect(print(view, { heartbeats: 1 }, 0)).not.toBe(print(view, { heartbeats: 1 }, 1));
    }
    expect([1, 0].map((heartbeats) => farmScene.moves(aPlace({ state: "done", heartbeats })))).toEqual([true, false]);
  });
});

describe("errands", () => {
  it("draws the coop, at most two perched pigeons, and a two-frame flying pigeon", () => {
    for (const view of VIEWS) {
      const sent = (out: number, home: number, tick = 0) => print(view, { errands: { out, home } }, tick);
      expect(new Set([sent(0, 0), sent(0, 1), sent(0, 2), sent(1, 0), sent(1, 1)]).size).toBe(5);
      expect(sent(1, 0, 0)).not.toBe(sent(1, 0, 1));
      expect(sent(0, 3)).toBe(sent(0, 2));
      expect(sent(0, 2, 0)).toBe(sent(0, 2, 1));
    }
    expect(farmScene.moves(aPlace({ state: "done", errands: { out: 1, home: 0 } }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", errands: { out: 0, home: 2 } }))).toBe(false);
  });
});

describe("stamina", () => {
  const crew = (values: Array<number | null>) => ({ state: "running" as const, workers: values.map((stamina, index) => aWorker(`w${index}`, { stamina })) });
  /** The columns in which two pictures differ. */
  const columns = (a: Raster, b: Raster) => {
    const found = new Set<number>();
    for (let at = 0; at < a.data.length; at += 1) if (a.data[at] !== b.data[at]) found.add(Math.floor(at / 4) % a.width);
    return [...found].sort((x, y) => x - y);
  };

  it("fills left to right with green, yellow and red thresholds, only in the strip", () => {
    expect(print("plot", crew([1]))).toBe(print("plot", crew([null])));
    expect(new Set([1, 0.5, 0.2, 0.199].map((value) => print("strip", crew([value])))).size).toBe(4);
  });

  it("keeps every worker's bar over that worker, however many there are", () => {
    for (const count of [1, 4, 8]) {
      const full = Array.from({ length: count }, () => 1);
      const lanes = farmScene.lanes(aPlace(crew(full)));
      lanes.forEach(({ x, width }, index) => {
        const changed = columns(draw("strip", crew(full)), draw("strip", crew(full.map((value, at) => (at === index ? 0.1 : value)))));
        expect(changed[0]!).toBeGreaterThanOrEqual(x);
        expect(changed.at(-1)!).toBeLessThan(x + width);
      });
    }
  });
});

describe("sleeping workers", () => {
  it("lie down without a tool in either view, including while resting", () => {
    for (const view of VIEWS) {
      const one = (fields: Parameters<typeof aWorker>[1], tick = 0) => print(view, { workers: [aWorker("a", fields)] }, tick);
      expect(one({ asleep: true })).not.toBe(one({}));
      expect(one({ asleep: true, action: "read" })).toBe(one({ asleep: true, action: "build" }));
      expect(one({ asleep: true, stage: "seen" }, 0)).not.toBe(one({ asleep: true, stage: "seen" }, 1));
    }
    expect(farmScene.moves(aPlace({ state: "done", workers: [aWorker("a", { asleep: true, stage: "seen" })] }))).toBe(true);
  });
});

describe("the boards between fields", () => {
  it("lie from edge to edge at the height of the plants", () => {
    const boards = createRaster(LINK.width, LINK.height);
    farmScene.link(boards, "day");
    const rows = (x: number) => Array.from({ length: LINK.height }, (_, y) => y).filter((y) => boards.data[(y * LINK.width + x) * 4 + 3] === 255);
    for (let x = 0; x < LINK.width; x += 1) expect(rows(x)).toEqual(rows(0));
    expect(rows(0)[0]!).toBeGreaterThan(PLOT.head);
  });
});

describe("packing a farm", () => {
  const place = aPlace({ state: "attention", workers: [aWorker("a"), aWorker("b", { stage: "seen" })] });
  const pack = (step: number, time: Time = "day") => {
    const raster = plotRaster(place);
    farmScene.pack(raster, place, step, time);
    return raster;
  };

  it("has six visibly different steps in both hours", () => {
    for (const time of ["day", "night"] as const) expect(new Set(Array.from({ length: PACK_STEPS }, (_, step) => hash(pack(step, time)))).size).toBe(PACK_STEPS);
  });

  it("starts with the untouched farm outside the empty crate, and ends with only a closed crate", () => {
    const original = draw("plot", place);
    const [first, last] = [pack(0), pack(PACK_STEPS - 1)];
    const left = (original.width - 18) >> 1;
    for (let y = 0; y < original.height; y += 1) for (let x = 0; x < original.width; x += 1) {
      if (x >= left - 1 && x <= left + 18 && y >= original.height - 17) continue;
      const at = (y * original.width + x) * 4;
      expect([...first.data.subarray(at, at + 4)], `${x},${y}`).toEqual([...original.data.subarray(at, at + 4)]);
      expect(last.data[at + 3], `${x},${y}`).toBe(0);
    }
  });
});

describe("greenhouse pots", () => {
  const draw = (pot: Pot, tick = 0, time: "day" | "night" = "day") => {
    const raster = createRaster(POT.width, POT.height);
    farmScene.pot(raster, pot, tick, time);
    return createHash("sha1").update(raster.data).digest("hex");
  };

  it("grows through four stages into the crop chosen by its seed", () => {
    const stages = [0, 0.34, 0.67, 1].map((grown) => draw({ seed: 7, grown, paused: false }, 12));
    expect(new Set(stages).size).toBe(4);
    const varieties = RIPE.map((_, seed) => draw({ seed, grown: 1, paused: false }, 12));
    expect(new Set(varieties).size).toBe(RIPE.length);
    expect(draw({ seed: 7, grown: 1, paused: false }, 12, "day")).not.toBe(draw({ seed: 7, grown: 1, paused: false }, 12, "night"));
  });

  it("keeps a paused pot yellow and cracked regardless of growth, and only sometimes drops water", () => {
    expect(draw({ seed: 7, grown: 0, paused: true }, 0)).toBe(draw({ seed: 7, grown: 1, paused: true }, 1));
    expect(draw({ seed: 7, grown: 0.5, paused: false }, 0)).not.toBe(draw({ seed: 7, grown: 0.5, paused: false }, 1));
    expect(draw({ seed: 7, grown: 0.5, paused: false }, 8)).toBe(draw({ seed: 7, grown: 0.5, paused: false }, 9));
  });
});

describe("the television", () => {
  const draw = (lit: boolean, tick: number, time: "day" | "night" = "day") => {
    const raster = createRaster(NEWS.width, NEWS.height);
    farmScene.news(raster, lit, tick, time);
    return raster;
  };
  const hash = (raster: ReturnType<typeof draw>) => createHash("sha1").update(raster.data).digest("hex");

  it("keeps a dark screen still and changes a lit screen in two frames", () => {
    expect(hash(draw(false, 0))).toBe(hash(draw(false, 1)));
    expect(hash(draw(true, 0))).not.toBe(hash(draw(true, 1)));
    expect(hash(draw(true, 0))).not.toBe(hash(draw(false, 0)));
  });

  it("keeps the lit screen glowing at night while the wooden shell dims", () => {
    const day = draw(true, 0, "day");
    const night = draw(true, 0, "night");
    for (let y = 9; y <= 18; y += 1) for (let x = 5; x <= 19; x += 1) {
      const at = (y * NEWS.width + x) * 4;
      expect([...night.data.subarray(at, at + 4)]).toEqual([...day.data.subarray(at, at + 4)]);
    }
    expect(hash(day)).not.toBe(hash(night));
  });
});

describe("the farm's pictures", () => {
  it("lays mist over a farm whose host is away, inside its picture", () => {
    for (let seed = 1; seed <= 40; seed += 1) for (const count of [1, 9]) {
      const place = aPlace({ seed, state: "done", workers: Array.from({ length: count }, (_, at) => aWorker(`w${at}`, { stage: "seen" })) });
      const clear = draw("plot", place);
      const away = plotRaster(place);
      farmScene.plot(away, place, 0, "day", true);
      const { width, height } = clear;
      let clouded = 0;
      for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
        const at = (y * width + x) * 4 + 3;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) expect(away.data[at]).toBe(clear.data[at]);
        const bright = away.data[at - 3]! > 200 && away.data[at - 1]! > 200;
        if (bright) clouded += 1;
      }
      expect(clouded, `${seed}, ${count}`).toBeGreaterThan(100);
    }
  });
});

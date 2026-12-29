import { createHash } from "node:crypto";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BACKDROP, GROUND_TILE, HOME, LINK, NEWS, PACK_STEPS, PLOT, plotHeight, plotWidth, POT, STRIP, WALK_STEPS, type Pot, type Season, type Time } from "../client/core/game";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { ICON_ART } from "../client/core/skin/icon-art";
import type { Place } from "../client/core/world/place";
import { FARM_ICONS } from "../client/games/farm/icons";
import { FARM_LOOKS } from "../client/games/farm/looks";
import { LEAF, PLANTS, plantOf, RARITIES } from "../client/games/farm/plants";
import { farmScene } from "../client/games/farm/scene";
import { EARTH } from "../client/games/farm/scene/ground";
import { fence } from "../client/games/farm/scene/fence";
import { construction } from "../client/games/farm/scene/setup";
import { rails } from "../client/games/farm/backdrop/buildings";
import { SEASONS } from "../client/games/farm/seasons";
import { CLOTHES, OUTLINE, RIPE } from "../client/games/farm/sprites";
import { GROUND_ROW, POUR_FRAMES } from "../client/games/farm/working-art";
import { always } from "./arbitrary";
import { aPlace, aWorker, contrast, plotRaster } from "./helpers";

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
  if (view === "plot") farmScene.plot(raster, place, tick, time, "summer", false);
  else farmScene.strip(raster, place, tick, time, "summer", null);
  return raster;
}
const hash = (raster: Raster) => createHash("sha1").update(raster.data).digest("hex");
const print = (...picture: Parameters<typeof draw>) => hash(draw(...picture));
const VIEWS = ["plot", "strip"] as const;

describe("the reader", () => {
  const changed = (fields: Partial<Place>) => {
    const [alone, met] = [null, WALK_STEPS].map((walked) => {
      const raster = createRaster(STRIP.width, STRIP.height);
      farmScene.strip(raster, aPlace({ state: "done", ...fields }), 0, "day", "summer", walked);
      return raster.data;
    }) as [Uint8ClampedArray, Uint8ClampedArray];
    return [...new Set(Array.from({ length: STRIP.width * STRIP.height }, (_, at) => at).filter((at) => [0, 1, 2, 3].some((part) => alone[at * 4 + part] !== met[at * 4 + part])).map((at) => at % STRIP.width))];
  };
  const crew = Array.from({ length: 12 }, (_, at) => aWorker(`w${at}`, { machines: at === 0 ? 1 : 0, queued: at === 1 ? 2 : 0, tasks: at === 2 ? { done: 1, total: 3 } : null }));

  it("wears what nobody else does", () => {
    const { reader, ...others } = CLOTHES;
    for (const part of ["H", "C"] as const) expect(Object.values(others).map((clothes) => clothes[part])).not.toContain(reader[part]);
  });

  it("stands clear of everything that says something, or not at all", () => {
    const errands = { out: 1, home: 1 };
    for (const workers of [[], crew.slice(0, 3), crew]) for (const fields of [{}, { errands }, { water: "gate", errands }, { water: "river", errands, pinned: true }] satisfies Partial<Place>[]) {
      const columns = changed({ workers, ...fields });
      expect(columns.length).toBeGreaterThan(8);
      for (const { x, width } of farmScene.lanes(aPlace({ workers }))) expect(columns.filter((column) => column >= x && column < x + width)).toEqual([]);
    }
    for (const taken of [{ heartbeats: 1 }, { setup: "running" }, { setup: "blocked" }] satisfies Partial<Place>[]) expect(changed({ errands, ...taken })).toEqual([]);
  });
});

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
    farmScene.plot(tall, place, 0, "day", "summer", false);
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
    farmScene.pack(raster, place, step, time, "summer");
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
      farmScene.plot(away, place, 0, "day", "summer", true);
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

describe("the seasons", () => {
  it("lay snow on every fence, however long, also on one that broke or is being built", () => always(
    fc.constantFrom("fence", "rails", "running", "failed"), fc.integer({ min: 2, max: 60 }), fc.nat(9), (kind, width, tick) => {
      const raster = createRaster(80, 40);
      if (kind === "fence") fence(raster, 4, 20, width, "winter");
      else if (kind === "rails") rails(raster, 4, 20, width, "winter");
      else construction(raster, kind as "running" | "failed", 4, 20, width, tick, "winter");
      const colorAt = (x: number, y: number) => `#${Buffer.from(raster.data.subarray((y * 80 + x) * 4, (y * 80 + x) * 4 + 3)).toString("hex")}`;
      // A fence that is not whole has one post at least, and a hammer may be over the others.
      for (let x = 4; x < 4 + (kind === "fence" || kind === "rails" ? width : 1); x += 1) {
        const top = Array.from({ length: 40 }, (_, y) => y).find((y) => raster.data[(y * 80 + x) * 4 + 3] === 255 && colorAt(x, y) !== OUTLINE);
        // Beside a post there is its outline alone.
        if (kind !== "running" && top !== undefined) expect(SEASONS.winter.snow, `${kind} ${x}`).toContain(colorAt(x, top));
      }
    },
  ));

  const place = aPlace({ state: "done", pinned: true, workers: [aWorker("a", { stage: "ready" }), aWorker("b", { stage: "seen" })] });
  const paint = (width: number, height: number, fn: (raster: Raster) => void) => {
    const raster = createRaster(width, height);
    fn(raster);
    return raster;
  };
  const scenes = (time: Time, season: Season) => ({
    backdrop: paint(BACKDROP.width, BACKDROP.height, (raster) => farmScene.backdrop(raster, time, season)),
    ground: paint(GROUND_TILE, GROUND_TILE, (raster) => farmScene.ground(raster, time, season)),
    home: paint(HOME.width, HOME.height, (raster) => farmScene.home(raster, time, season)),
    earth: paint(GROUND_TILE, GROUND_TILE, (raster) => farmScene.earth(raster, time, season)),
    free: paint(plotWidth(3), plotHeight(1), (raster) => farmScene.free(raster, 7, time, season)),
    strip: paint(STRIP.width, STRIP.height, (raster) => farmScene.strip(raster, place, 0, time, season, null)),
  });
  const hashes = (time: Time, season: Season) => Object.fromEntries(Object.entries(scenes(time, season)).map(([name, raster]) => [name, hash(raster)]));

  it("paints summer pixel for pixel as it always did, by day and by night", () => {
    expect(hashes("day", "summer")).toEqual({
      backdrop: "1ed35234caef2da05408c34543fa9fd4e9420517",
      ground: "005e571399beb651fe4ff64dbceec0cc14c1e4dc",
      home: "f701f0881929a4f0c111efadde2ce949128da2ee",
      earth: "d4c8734073d71c2aa5b13899f89b6f94390be55d",
      free: "a074be26a4cb6b2c20af637f7d53d6236685af80",
      strip: "5113fe509c19b883fb85f32f01892e539c2281a7",
    });
    expect(hashes("night", "summer")).toEqual({
      backdrop: "5e7b813ef180ad09a7be797b70fcea4d1277e0fb",
      ground: "9d6e63f682a6f55a97e83975e975284d1c2222c7",
      home: "9de76465ba80d4ecde484adfc185d28613406b57",
      earth: "af386f73e51ca1ec66686a48c0159974c23b1361",
      free: "2f82636a0c8110e05b547cbe5574461da1ffd729",
      strip: "6015b0642c116d3c1c90abcead26b03925fa5517",
    });
  });

  const allSeasons: readonly Season[] = ["spring", "summer", "autumn", "winter"];

  it("gives each season a picture of its own across the land, while keeping every draw deterministic", () => {
    for (const time of ["day", "night"] as const) {
      const bySeason = allSeasons.map((season) => hashes(time, season));
      for (const part of ["backdrop", "ground", "home", "free", "strip"] as const) {
        expect(new Set(bySeason.map((set) => set[part])).size, `${part} ${time}`).toBe(4);
      }
      expect(bySeason[3]!.earth).not.toBe(bySeason[1]!.earth);
      expect(hashes(time, "spring")).toEqual(bySeason[0]);
      expect(hashes(time, "winter")).toEqual(bySeason[3]);
    }
  });

  it("keeps the header sky, people, crop beds, scarecrow and mailbox untouched across seasons", () => {
    for (const time of ["day", "night"] as const) {
      const backdrops = allSeasons.map((season) => scenes(time, season).backdrop);
      const summer = backdrops[1]!;
      const skyBytes = 24 * BACKDROP.width * 4;
      for (const other of backdrops) {
        expect(other.data.subarray(0, skyBytes)).toEqual(summer.data.subarray(0, skyBytes));
        // Mailbox head, scarecrow body, and a full crop bed with the farmhand inside it.
        for (const [x, y, w, h] of [[205, 327, 5, 3], [340, 293, 4, 8], [366, 262, 78, 45]] as const) {
          for (let py = y; py < y + h; py += 1) {
            const from = (py * BACKDROP.width + x) * 4;
            expect(other.data.subarray(from, from + w * 4)).toEqual(summer.data.subarray(from, from + w * 4));
          }
        }
      }
    }
  });

  it("keeps earth on its base colour with only light frost specks in winter, and tiles ground and earth opaque", () => {
    const hexAt = (raster: Raster, at: number) => `#${[0, 1, 2].map((c) => raster.data[at + c]!.toString(16).padStart(2, "0")).join("")}`;
    for (const time of ["day", "night"] as const) for (const season of allSeasons) {
      const { ground, earth } = scenes(time, season);
      for (let at = 3; at < ground.data.length; at += 4) {
        expect(ground.data[at]).toBe(255);
        expect(earth.data[at]).toBe(255);
      }
      let base = 0;
      for (let at = 0; at < earth.data.length; at += 4) if (hexAt(earth, at) === EARTH[time]) base += 1;
      expect(base / (GROUND_TILE * GROUND_TILE)).toBeGreaterThan(0.95);
    }
  });

  it("keeps winter snow dimmer at night than people and text", () => {
    const luminanceOf = (r: number, g: number, b: number) => {
      const [lr, lg, lb] = [r, g, b].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    };
    const snow = scenes("night", "winter").ground;
    let brightestSnow = 0;
    for (let at = 0; at < snow.data.length; at += 4) {
      brightestSnow = Math.max(brightestSnow, luminanceOf(snow.data[at]!, snow.data[at + 1]!, snow.data[at + 2]!));
    }
    const face = createRaster(1, 1);
    face.clear(true);
    face.dot(0, 0, CLOTHES.claude.F!);
    const faceLuminance = luminanceOf(face.data[0]!, face.data[1]!, face.data[2]!);
    // Base snow (most of the ground) stays below a person's face; even the brightest snow speck stays well below night text.
    const baseSnow = luminanceOf(snow.data[0]!, snow.data[1]!, snow.data[2]!);
    expect(baseSnow).toBeLessThan(faceLuminance);
    for (const look of FARM_LOOKS) if (look.time === "night") {
      expect(contrast(look.palette.text, `#${[0, 1, 2].map((c) => snow.data[c]!.toString(16).padStart(2, "0")).join("")}`)).toBeGreaterThan(3.5);
      const [tr, tg, tb] = [1, 3, 5].map((at) => parseInt(look.palette.muted.slice(at, at + 2), 16)) as [number, number, number];
      expect(brightestSnow).toBeLessThan(luminanceOf(tr, tg, tb));
    }
  });
});


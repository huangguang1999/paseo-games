import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BACKDROP, cabinetWidth, floorHeight, GROUND_TILE, HOME, LINK, NEWS, PACK_STEPS, PLANT, plotHeight, plotWidth, POT, STRIP, WALK_STEPS, lookOf, themeOf, wornFor, type AnyIconName, type Game, type Look, type Time } from "../client/core/game";
import { createRaster } from "../client/core/picture/raster";
import { ICON_PALETTE } from "../client/core/skin/icon-art";
import { dice } from "../client/core/picture/dice";
import type { Place, PlaceState, Stage } from "../client/core/world/place";
import { GAMES } from "../client/games";
import { aPlace, aWorker, contrast, plotRaster } from "./helpers";

/** What every game must hold to. A new game is checked as soon as it is listed in `client/games.ts`. */

const looks = GAMES.flatMap((game) => game.looks.map((look) => [`${game.id}, ${look.mode}, ${look.time}`, game, look] as const));
const games = GAMES.map((game) => [game.id, game] as const);
const crew = [aWorker("a"), aWorker("b", { action: "read" }), aWorker("c"), aWorker("d", { action: "git" }), aWorker("e")];

describe("looks", () => {
  it("have backgrounds of their own, by which each is told apart", () => {
    for (const [, game, look] of looks) expect(wornFor(GAMES, ` ${themeOf(look, "", "").colors.background.toUpperCase()}`)).toEqual({ game, look });
    for (const other of ["#ffffff", "#000000", "#18181b", ""]) expect(wornFor(GAMES, other)).toBeNull();
  });

  it.each(looks)("%s keeps text readable on every surface", (_id, _game, { palette: c }: Look) => {
    for (const surface of [c.panel, c.panelAlt, c.paper, c.hover, c.fill]) {
      expect(contrast(c.text, surface)).toBeGreaterThanOrEqual(7);
      expect(contrast(c.muted, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe.each(games)("%s", (_id, game: Game) => {
  it("offers three modes, by day and by night", () => {
    expect(game.looks.map((look) => `${look.mode} ${look.time}`).sort()).toEqual(
      ["full day", "full night", "lite day", "lite night", "standard day", "standard night"]);
    expect(lookOf(game, "full", "night")).toMatchObject({ mode: "full", time: "night" });
  });

  it("speaks English and Chinese", () => {
    const keys = (words: object): string[] => Object.entries(words).flatMap(([key, value]) => (typeof value === "string" ? [key] : keys(value as object).map((rest) => `${key}.${rest}`)));
    const { en, zh } = game.words.resources;
    expect(keys(zh!)).toEqual(keys(en));
  });

  it("gives each page a name of its own, and none that Paseo's sidebar already has", () => {
    const taken = ["Tasks", "Workspaces", "Schedules", "Hosts", "Usage", "Archived", "Settings", "任务", "工作区", "计划", "主机", "使用情况", "已归档", "设置"];
    for (const { map, desk, ledger, news, hall } of Object.values(game.words.resources)) expect(new Set([...taken, map, desk, ledger, news, hall]).size).toBe(taken.length + 5);
  });

  it("draws its own icons on the grid, in the shared colours", () => {
    for (const rows of Object.values(game.icons)) {
      expect(rows.length).toBeLessThanOrEqual(16);
      for (const row of rows) {
        expect(row).toHaveLength(16);
        for (const letter of row) if (letter !== ".") expect(ICON_PALETTE).toHaveProperty(letter);
      }
    }
    expect(Object.keys(game.icons)).toEqual(expect.arrayContaining(["running", "review", "input", "failed", "done", "worker", "map", "desk"] satisfies AnyIconName[]));
  });

  it("draws an agent at work in whole frames, and a wave that comes round to where it began", () => {
    const { frames, wave } = game.working;
    for (const rows of frames) {
      expect(rows).toHaveLength(16);
      for (const row of rows) expect(row).toMatch(/^.{16}$/);
    }
    // The line shifts by two pixels a step.
    expect(wave[0]!.length % 2).toBe(0);
    for (const row of wave) expect(row).toHaveLength(wave[0]!.length);
    for (const letter of [...frames.flat(), ...wave].join("")) if (letter !== ".") expect(ICON_PALETTE).toHaveProperty(letter);
    expect(game.icons.running).toBe(frames[0]);
  });

  const states: readonly PlaceState[] = ["needs_input", "failed", "running", "waiting", "attention", "done"];
  const painted = ({ width, height }: { width: number; height: number }, paint: (raster: ReturnType<typeof createRaster>) => void) => {
    const raster = createRaster(width, height);
    paint(raster);
    return raster.data;
  };

  /** A place on the map, in a picture of the size it asks for. */
  const plotted = (place: Place, tick: number, time: Time = "day", away = false) => {
    const raster = plotRaster(place);
    game.scene.plot(raster, place, tick, time, "summer", away);
    return raster.data;
  };

  /** Short, so a failed comparison stays readable. */
  const print = (data: Uint8ClampedArray) => createHash("sha1").update(data).digest("hex").slice(0, 12);

  it("paints every state, crew and hour without a missing colour", () => {
    for (const time of ["day", "night"] as const) for (const state of states) for (const size of [0, 1, 2, 5]) for (const wait of [0, 2, 4] as const) {
      const at = aPlace({ state, wait, workers: crew.slice(0, size), pinned: size > 1, worktree: size === 1 });
      for (const tick of [0, 13, 21, 40]) {
        expect(plotted(at, tick, time).some((value) => value > 0)).toBe(true);
        expect(painted(STRIP, (raster) => game.scene.strip(raster, at, tick, time, "summer", null)).some((value) => value > 0)).toBe(true);
      }
      painted(PLANT, (raster) => game.scene.plant(raster, at, time));
    }
  });

  it("paints the same place the same way, and moves only what it says moves", () => {
    for (const state of states) for (const wait of [0, 1, 4] as const) {
      const at = aPlace({ state, wait, workers: [aWorker("a"), aWorker("b", { stage: "seen" })] });
      const plot = (tick: number) => print(plotted(at, tick));
      const strip = (tick: number) => print(painted(STRIP, (raster) => game.scene.strip(raster, at, tick, "day", "summer", null)));
      const named = `${state}, wait ${wait}`;
      expect(plot(5), named).toBe(plot(5));
      if (game.scene.moves(at)) expect([3, 4, 7, 20].some((tick) => plot(tick) !== plot(0)), named).toBe(true);
      else for (const tick of [17, 39]) expect([plot(tick), strip(tick)], named).toEqual([plot(0), strip(0)]);
    }
  });

  it("shows every fact about a place, and says when it moves", () => {
    const at = (fields: Partial<Place>) => aPlace({ state: "done", workers: [aWorker("a", { stage: "seen" })], ...fields });
    const both = (place: Place, tick: number) => [
      print(plotted(place, tick)),
      print(painted(STRIP, (raster) => game.scene.strip(raster, place, tick, "day", "summer", null))),
    ];
    const told = {
      setup: (["running", "failed", "blocked"] as const).map((setup) => at({ setup })),
      water: (["field", "gate", "river"] as const).map((water) => at({ water })),
      heartbeats: [1, 2, 12].map((heartbeats) => at({ heartbeats })),
      errands: [at({ errands: { out: 1, home: 0 } }), at({ errands: { out: 0, home: 1 } })],
      machines: [1, 2, 12].map((machines) => at({ workers: [aWorker("a", { stage: "seen", machines })] })),
      asleep: [at({ state: "running", workers: [aWorker("a", { asleep: true })] }), at({ state: "running", workers: [aWorker("a")] })],
      stage: (["starting", "new", "working", "asking", "failed", "ready"] satisfies Stage[]).map((stage) => at({ workers: [aWorker("a", { stage })] })),
      open: [at({ workers: [aWorker("a", { stage: "seen", open: false })] })],
      tasks: [0, 1, 3].map((done) => at({ state: "running", workers: [aWorker("a", { tasks: { done, total: 3 } })] })),
      queued: [1, 2, 12].map((queued) => at({ state: "running", workers: [aWorker("a", { queued })] })),
      failures: [3, 4, 12].map((failures) => at({ state: "running", workers: [aWorker("a", { failures })] })),
      stamina: [0.1, 0.4, 0.9].map((stamina) => at({ state: "running", workers: [aWorker("a", { stamina })] })),
    };
    for (const [fact, places] of Object.entries(told)) {
      const seen = [at({}), ...places].map((place) => both(place, 0).join());
      expect(new Set(seen).size, fact).toBe(seen.length);
      for (const place of places) if (!game.scene.moves(place)) for (const tick of [1, 17, 39]) expect(both(place, tick), fact).toEqual(both(place, 0));
    }
  });

  it("lets the reader walk in, stand still and stay away", () => {
    const at = aPlace({ state: "done", workers: [aWorker("a", { stage: "seen" })] });
    const strip = (walked: number | null, tick = 0) => print(painted(STRIP, (raster) => game.scene.strip(raster, at, tick, "day", "summer", walked)));
    const way = Array.from({ length: WALK_STEPS + 1 }, (_, step) => strip(step));
    expect(new Set(way.slice(1)).size).toBeGreaterThan(WALK_STEPS / 2);
    expect(way.at(-1)).not.toBe(strip(null));
    expect(strip(WALK_STEPS, 17)).toBe(way.at(-1));
  });

  it("says where the reader stands, before nothing that belongs to an agent", () => {
    const full = { workers: [...crew, aWorker("z", { machines: 2, queued: 1, tasks: { done: 1, total: 3 } })] };
    for (const fields of [{}, full, { ...full, errands: { out: 1, home: 1 } }, { heartbeats: 1, errands: { out: 0, home: 1 } }]) {
      const at = aPlace(fields);
      const strip = (walked: number | null) => painted(STRIP, (raster) => game.scene.strip(raster, at, 0, "day", "summer", walked));
      const [without, figure] = [strip(null), game.scene.figure(at)];
      const columns = new Set([...strip(WALK_STEPS)].flatMap((value, byte) => (value === without[byte] ? [] : [Math.floor(byte / 4) % STRIP.width])));
      if (figure === null) expect(columns.size).toBe(0);
      else expect([Math.min(...columns), Math.max(...columns)]).toEqual([figure.x, figure.x + figure.width - 1]);
      for (const lane of game.scene.lanes(at)) if (figure) expect(lane.x >= figure.x + figure.width || lane.x + lane.width <= figure.x, lane.of).toBe(true);
    }
  });

  it("offers a pastime that goes by its seed and the reader's presses alone", () => {
    /** Plays for some minutes, thirty steps a second, and presses when told to. */
    const played = (seed: number, presses: (step: number) => boolean) => {
      const pastime = game.scene.pastime(seed);
      const raster = createRaster(STRIP.width, STRIP.height);
      return Array.from({ length: 3000 }, (_, step) => {
        pastime.step(1 / 30, presses(step));
        if (step % 10 > 0) return "";
        pastime.paint(raster, "day", "summer");
        return print(raster.data);
      }).join();
    };
    const luck = dice(3);
    const some = Array.from({ length: 3000 }, () => luck(20) === 0);
    expect(played(1, (step) => some[step]!)).toBe(played(1, (step) => some[step]!));
    expect(played(1, (step) => some[step]!)).not.toBe(played(1, () => false));
    expect(played(1, () => false)).not.toBe(played(2, () => false));
    const { x, width } = game.scene.pastime(1).figure;
    expect([x >= 0, x + width <= STRIP.width]).toEqual([true, true]);
  });

  it("keeps an archived place in the hall by what its agents were, and has a word for each", () => {
    const ids = Array.from({ length: 400 }, (_, at) => `agent-${at}`);
    for (const id of ids) expect(game.words.resources.en.prizes).toHaveProperty(game.scene.prize([id])!);
    expect(game.scene.prize([])).toBeNull();
    const hall = (cells: ReadonlyArray<readonly string[]>, time: Time = "day") => painted({ width: cabinetWidth(3) + 60, height: floorHeight(2) }, (raster) => game.scene.hall(raster, [{ x: 4, columns: 3, shelves: 2, cells }], time, "summer"));
    const one = hall([["agent-1"], [], ["agent-2"], ["agent-3"]]);
    expect(one.every((value, at) => at % 4 !== 3 || value === 255)).toBe(true);
    const seen = [one, hall([["agent-1"], [], ["agent-2"]]), hall([["agent-1"], [], ["agent-2"], ["agent-3", "agent-3"]]), hall([["agent-1"], [], ["agent-2"], ["agent-3"]], "night")].map(print);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("gives what a worker left running a stretch of its own, which opens that worker", () => {
    const lanes = game.scene.lanes(aPlace({ workers: [...crew, aWorker("z", { stage: "seen", machines: 1 })] }));
    // Its plant, and what it left running.
    expect(lanes.filter((lane) => lane.id === "z")).toHaveLength(2);
    const inOrder = [...lanes].sort((a, b) => a.x - b.x);
    inOrder.slice(1).forEach((lane, index) => expect(lane.x).toBeGreaterThanOrEqual(inOrder[index]!.x + inOrder[index]!.width));
    expect(inOrder.at(-1)!.x + inOrder.at(-1)!.width).toBeLessThanOrEqual(STRIP.width);
  });

  it("joins two places from edge to edge", () => {
    const data = painted(LINK, (raster) => game.scene.link(raster, "day"));
    for (const x of [0, LINK.width - 1]) expect(Array.from({ length: LINK.height }, (_, y) => data[(y * LINK.width + x) * 4 + 3]).some((alpha) => alpha === 255)).toBe(true);
  });

  it("packs a place away step by step", () => {
    const at = aPlace({ state: "attention", workers: crew.slice(0, 2) });
    const steps = Array.from({ length: PACK_STEPS }, (_, step) => print(painted({ width: plotWidth(1), height: plotHeight(1) }, (raster) => game.scene.pack(raster, at, step, "day", "summer"))));
    expect(new Set(steps).size).toBe(PACK_STEPS);
  });

  it("grows a scheduled task until it runs, and lets a paused one be", () => {
    const pot = (fields: { grown: number; paused?: boolean }, tick = 0) => print(painted(POT, (raster) => game.scene.pot(raster, { seed: 7, paused: false, ...fields }, tick, "day")));
    expect(new Set([0, 0.35, 0.65, 1].map((grown) => pot({ grown }))).size).toBe(4);
    expect(pot({ grown: 0, paused: true })).toBe(pot({ grown: 1, paused: true }));
    expect(pot({ grown: 0, paused: true })).not.toBe(pot({ grown: 0 }));
    for (const tick of [1, 17, 39]) expect(pot({ grown: 0, paused: true }, tick)).toBe(pot({ grown: 0, paused: true }));
  });

  it("lights up for news, and holds still without any", () => {
    const news = (lit: boolean, tick = 0) => print(painted(NEWS, (raster) => game.scene.news(raster, lit, tick, "night")));
    expect(news(true)).not.toBe(news(false));
    for (const tick of [1, 17, 39]) expect(news(false, tick)).toBe(news(false));
  });

  it("shows a place whose host is away otherwise", () => {
    for (const state of states) {
      const [here, away] = [false, true].map((gone) => print(plotted(aPlace({ state }), 0, "day", gone)));
      expect(away, state).not.toBe(here);
    }
  });

  it("covers the page by day and by night", () => {
    const [day, night] = (["day", "night"] as const).map((time) => painted(BACKDROP, (raster) => game.scene.backdrop(raster, time, "summer")));
    for (const data of [day!, night!]) expect(data.every((value, at) => at % 4 !== 3 || value === 255)).toBe(true);
    expect(print(night!)).not.toBe(print(day!));
  });

  it("covers the ground and the earth without gaps", () => {
    for (const ground of ["ground", "earth"] as const) for (const time of ["day", "night"] as const) {
      const data = painted({ width: GROUND_TILE, height: GROUND_TILE }, (raster) => game.scene[ground](raster, time, "summer"));
      for (let at = 3; at < data.length; at += 4) expect(data[at]).toBe(255);
    }
  });

  it("keeps names readable on the earth", () => {
    // Lite leaves the page plain.
    for (const look of game.looks) if (look.mode !== "lite") for (const color of [look.palette.text, look.palette.muted]) expect(contrast(color, game.earth[look.time]), `${look.mode} ${look.time}`).toBeGreaterThanOrEqual(4.5);
  });

  it("draws a home, and free ground of any size", () => {
    expect(painted(HOME, (raster) => game.scene.home(raster, "day", "summer")).some((value) => value > 0)).toBe(true);
    const free = (span: number, seed: number) => print(painted({ width: plotWidth(span), height: plotHeight(1) }, (raster) => game.scene.free(raster, seed, "day", "summer")));
    expect(free(2, 1)).toBe(free(2, 1));
    expect(free(2, 1)).not.toBe(free(2, 2));
  });

  it("gives each worker their own stretch of the strip", () => {
    const lanes = game.scene.lanes(aPlace({ workers: crew }));
    expect(lanes.map((lane) => lane.id)).toEqual(["a", "b", "c", "d", "e"]);
    lanes.slice(1).forEach((lane, index) => expect(lane.x).toBeGreaterThanOrEqual(lanes[index]!.x + lanes[index]!.width));
    expect(lanes.at(-1)!.x + lanes.at(-1)!.width).toBeLessThanOrEqual(STRIP.width);
    expect(game.scene.lanes(aPlace())).toEqual([]);
    // Whoever asks or works is there, however many have long been done.
    const many = [...Array.from({ length: 30 }, (_, at) => aWorker(`old${at}`, { stage: "seen", open: false })), aWorker("asks", { stage: "asking" }), aWorker("works")];
    expect(game.scene.lanes(aPlace({ workers: many })).map((lane) => lane.id)).toEqual(expect.arrayContaining(["asks", "works"]));
  });
});

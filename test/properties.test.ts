import type { AgentTimelineItem, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BACKDROP, cabinetWidth, floorHeight, GROUND_TILE, HOME, LINK, NEWS, PACK_STEPS, PLANT, plotHeight, plotRows, plotSpan, plotWidth, PORTRAIT, POT, STRIP, WALK_STEPS } from "../client/core/game";
import { dice } from "../client/core/picture/dice";
import { MOST_COLORS } from "../client/core/picture/png";
import { soon } from "../client/core/picture/queue";
import { createRaster, type Inks, type Raster, type SpriteOptions } from "../client/core/picture/raster";
import { afterTurnEvent, amountText, NO_TURN, readTurn, type TurnState } from "../client/core/chat/turn";
import { doingAfter, IDLE } from "../client/core/world/activity";
import { alongRoads, giveUp, holdLeaving, landsOf, linesOf } from "../client/core/world/estates";
import { floorsOf } from "../client/core/world/hall";
import { oneLine } from "../client/core/world/last-reply";
import { waitStep } from "../client/core/world/place";
import { awaitedAt, callsReader, handKey, readHands, type Hand } from "../client/core/world/workspaces";
import { GAMES } from "../client/games";
import { readArchive } from "../server/archive";
import type { HostDaemon } from "../server/daemon";
import { addDay } from "../server/daily/ledger";
import { changesOf } from "../shared/changes";
import { always, always10, estates, place, refOf, SEASONS, TIMES, worker } from "./arbitrary";

/** What holds for whatever Paseo hands over: the bugs that were fixed, and what the code takes for granted without saying so. */

const unique = <Item>(items: readonly Item[]) => new Set(items).size === items.length;

describe("luck", () => {
  /**
   * Proof that a roll never gets stuck. `x ^ (x >>> n)` can be undone, and so can a multiplication by an odd number,
   * so for 32 bits both give 0 for 0 alone. The first line of a roll is one after the other: a state that is not 0
   * stays so. The second line adds such a product to the state and lays the state over it: 0 only if the product is 0,
   * and so only for 0. What is left to check is the first state.
   */
  it("never gets stuck, whatever the seed", () => always(
    fc.oneof(fc.double(), fc.integer(), fc.integer({ min: -2000, max: 2000 }).map((times) => times * 2 ** 32), fc.double({ min: -1, max: 1, noNaN: true })),
    (seed) => {
      const roll = dice(seed);
      const rolls = Array.from({ length: 40 }, () => roll(1000));
      expect(new Set(rolls).size).toBeGreaterThan(10);
      for (const each of rolls) expect(each >= 0 && each < 1000 && Number.isInteger(each)).toBe(true);
    },
  ));
});

/** The picture a raster should hold, dot by dot and without any haste. */
function slowRaster(width: number, height: number) {
  let dots = new Map<string, number[]>();
  let [dark, pale] = [false, false];
  const mix = (rgb: number[], by: readonly number[], more: readonly number[]) => rgb.map((part, at) => Math.min(255, roundHalfEven(part * by[at]! + more[at]!)));
  const dot = (x: number, y: number, color: string, glow = false) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    let rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
    // The mist is dimmed by night like everything else.
    if (pale) rgb = mix(rgb, [0.55, 0.55, 0.55], [100, 105, 107]);
    if (dark && !glow) rgb = mix(rgb, [0.56, 0.6, 0.74], [0, 0, 22]);
    dots.set(`${x} ${y}`, rgb);
  };
  return {
    dot,
    clear(night = false) { [dots, dark, pale] = [new Map(), night, false]; },
    haze(on: boolean) { pale = on; },
    rect(x: number, y: number, wide: number, high: number, color: string, glow?: boolean) {
      for (let row = 0; row < high; row += 1) for (let column = 0; column < wide; column += 1) dot(x + column, y + row, color, glow);
    },
    sprite(rows: readonly string[], x: number, y: number, inks: Inks, { flip, outline, glow }: SpriteOptions = {}) {
      const wide = rows[0]?.length ?? 0;
      const lines = rows.map((row) => (flip ? [...row.padEnd(wide)].reverse() : [...row]));
      const at = (dx: number, dy: number) => inks[lines[dy]?.[dx] ?? ""];
      for (let dy = -1; dy <= rows.length; dy += 1) for (let dx = -1; dx <= wide; dx += 1) {
        if (at(dx, dy)) dot(x + dx, y + dy, at(dx, dy)!, glow);
        else if (outline && [at(dx - 1, dy), at(dx + 1, dy), at(dx, dy - 1), at(dx, dy + 1)].some(Boolean)) dot(x + dx, y + dy, outline);
      }
    },
    data: () => Array.from({ length: width * height }, (_, at) => dots.get(`${at % width} ${Math.floor(at / width)}`)).flatMap((each) => (each ? [...each, 255] : [0, 0, 0, 0])),
  };
}
/** As a clamped array rounds. */
const roundHalfEven = (value: number) => (value % 1 === 0.5 ? 2 * Math.round(value / 2) : Math.round(value));

describe("a raster", () => {
  const color = fc.nat(0xffffff).map((value) => `#${value.toString(16).padStart(6, "0")}`);
  const near = fc.integer({ min: -6, max: 24 });
  const rows = fc.integer({ min: 1, max: 6 }).chain((wide) => fc.array(fc.string({ unit: fc.constantFrom("a", "b", "."), minLength: wide, maxLength: wide }), { maxLength: 5 }));
  const step = fc.oneof(
    fc.tuple(fc.constant("dot" as const), near, near, color, fc.boolean()),
    fc.tuple(fc.constant("rect" as const), near, near, fc.integer({ min: -2, max: 30 }), fc.integer({ min: -2, max: 30 }), color, fc.boolean()),
    fc.tuple(fc.constant("sprite" as const), rows, near, near, fc.record({ a: color, b: color }, { requiredKeys: ["a"] }), fc.record({ flip: fc.boolean(), outline: color, glow: fc.boolean() }, { requiredKeys: [] })),
    fc.tuple(fc.constantFrom("clear" as const, "haze" as const), fc.boolean()),
  );

  // Mist at night is rare among the steps, and has to be drawn in to be seen.
  const light = fc.subarray([["clear", true], ["haze", true]] as const);

  it("holds what drawing it dot by dot would give", () => always10(fc.nat(20), fc.nat(20), light, fc.array(step, { maxLength: 12 }), (width, height, before, steps) => {
    const [raster, slow] = [createRaster(width, height), slowRaster(width, height)];
    for (const [name, ...args] of [...before, ...steps]) for (const one of [raster, slow]) (one[name] as (...rest: unknown[]) => void)(...args);
    expect([...raster.data]).toEqual(slow.data());
  }));
});

/** A raster that takes whole numbers and full colours only: anything else would be drawn beside its place, or not at all. */
function strict(width: number, height: number): Raster {
  const raster = createRaster(width, height);
  const whole = (...numbers: number[]) => { for (const each of numbers) if (!Number.isInteger(each)) throw new Error(`drawn at ${numbers.join()}`); };
  const full = (...colors: Array<string | undefined>) => { for (const each of colors) if (each !== undefined && !/^#[0-9a-f]{6}$/.test(each)) throw new Error(`drawn in ${each}`); };
  return {
    ...raster,
    dot(x, y, color, glow) { whole(x, y); full(color); raster.dot(x, y, color, glow); },
    rect(x, y, wide, high, color, glow) { whole(x, y, wide, high); full(color); raster.rect(x, y, wide, high, color, glow); },
    sprite(rows, x, y, inks, options) { whole(x, y); full(...Object.values(inks), options?.outline); raster.sprite(rows, x, y, inks, options); },
  };
}

/** A picture so drawn, in no more colours than phones can be shown. */
function drawn({ width, height }: { width: number; height: number }, paint: (raster: Raster) => void): Buffer {
  const raster = strict(width, height);
  paint(raster);
  expect(new Set(new Uint32Array(raster.data.buffer)).size).toBeLessThanOrEqual(MOST_COLORS);
  return Buffer.from(raster.data);
}

describe.each(GAMES.map((game) => [game.id, game.scene] as const))("%s", (_id, scene) => {
  const tick = fc.nat(100_000);
  const time = fc.constantFrom(...TIMES);
  const season = fc.constantFrom(...SEASONS);
  const walked = fc.option(fc.nat(WALK_STEPS));

  it("draws at whole dots in full colours, the same again for the same place, and moves only what it says moves", () => always(
    place, tick, tick, time, season, walked, fc.boolean(), (at, now, later, hour, year, steps, away) => {
      const span = plotSpan(at.workers.length, 3);
      const size = { width: plotWidth(span), height: plotHeight(plotRows(at.workers.length, span)) };
      const plot = (when: number) => drawn(size, (raster) => scene.plot(raster, at, when, hour, year, away));
      const strip = (when: number) => drawn(STRIP, (raster) => scene.strip(raster, at, when, hour, year, steps));
      const second = scene.moves(at) ? now : later;
      for (const picture of [plot, strip]) expect(picture(now).equals(picture(second))).toBe(true);
    },
  ));

  it("draws all that is always the same so", () => {
    for (const hour of TIMES) {
      drawn(LINK, (raster) => scene.link(raster, hour));
      for (const year of SEASONS) {
        for (const [size, name] of [[BACKDROP, "backdrop"], [{ width: GROUND_TILE, height: GROUND_TILE }, "ground"], [{ width: GROUND_TILE, height: GROUND_TILE }, "earth"], [HOME, "home"]] as const) drawn(size, (raster) => scene[name](raster, hour, year));
      }
    }
  });

  it("draws the smaller pictures so", () => always(place, tick, time, season, fc.double({ min: 0, max: 1, noNaN: true }), fc.nat(PACK_STEPS - 1), fc.boolean(), (at, now, hour, year, grown, step, yes) => {
    const span = plotSpan(at.workers.length, 3);
    drawn({ width: plotWidth(span), height: plotHeight(plotRows(at.workers.length, span)) }, (raster) => scene.pack(raster, at, step, hour, year));
    drawn({ width: plotWidth(span), height: plotHeight(1 + step) }, (raster) => scene.free(raster, at.seed, hour, year));
    drawn(PLANT, (raster) => scene.plant(raster, at, hour));
    drawn(POT, (raster) => scene.pot(raster, { seed: at.seed, paused: yes, grown }, now, hour));
    drawn(NEWS, (raster) => scene.news(raster, yes, now, hour));
    for (const each of at.workers) drawn(PORTRAIT, (raster) => scene.portrait(raster, each, hour));
  }));

  it("draws every floor of the hall so", () => always(fc.array(fc.tuple(fc.nat(6), fc.array(fc.uuid(), { maxLength: 12 })), { maxLength: 60 }), fc.integer({ min: 180, max: 900 }), time, season, (places, width, hour, year) => {
    const archived = places.map(([project, agents], at) => ({ id: `${at}`, name: "", projectId: `${project}`, project: "", archivedAt: "", agents }));
    for (const { cases, shelves } of floorsOf(archived, width)) {
      drawn({ width, height: floorHeight(shelves) }, (raster) => scene.hall(raster, cases.map((each) => ({ ...each, cells: each.places.map(({ agents }) => agents) })), hour, year));
    }
  }));

  it("gives nobody's stretch of the strip away twice, and says what each picture needs", () => always(place, (at) => {
    const lanes = [...scene.lanes(at)].sort((a, b) => a.x - b.x);
    const figure = scene.figure(at);
    for (const { id } of lanes) expect(at.workers.some((each) => each.id === id)).toBe(true);
    const taken = [...lanes, ...(figure ? [figure] : [])].sort((a, b) => a.x - b.x);
    taken.forEach((each, index) => {
      expect(each.x).toBeGreaterThanOrEqual(index === 0 ? 0 : taken[index - 1]!.x + taken[index - 1]!.width);
      expect(each.x + each.width).toBeLessThanOrEqual(STRIP.width);
    });
  }));

  it("plays its pastime in whole dots, however unevenly the seconds pass", () => always(
    fc.integer(), fc.array(fc.tuple(fc.double({ min: 0, max: 0.1, noNaN: true }), fc.boolean()), { maxLength: 200 }), time, season, (seed, steps, hour, year) => {
      const pastime = scene.pastime(seed);
      const raster = strict(STRIP.width, STRIP.height);
      steps.forEach(([seconds, pressed], index) => {
        pastime.step(seconds, pressed);
        if (index % 8 === 0) pastime.paint(raster, hour, year);
      });
    },
  ));
});

describe("the queue pictures are painted in", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("paints all that was not given up, once each and from the top", () => always(fc.array(fc.tuple(fc.nat(9), fc.boolean())), (asked) => {
    const done: number[] = [];
    const stops = asked.map(([turn], index) => soon(turn, () => { done.push(index); }));
    asked.forEach(([, given], index) => { if (given) stops[index]!(); });
    vi.runAllTimers();
    const kept = asked.flatMap(([turn, given], index) => (given ? [] : [{ turn, index }]));
    expect(done).toEqual(kept.sort((a, b) => a.turn - b.turn || a.index - b.index).map(({ index }) => index));
  }));
});

describe("the map", () => {
  const all = (from: readonly { spots: readonly { place: { key: string } }[] }[]) => from.flatMap(({ spots }) => spots.map((spot) => spot.place.key));

  it("puts every place on one road, behind one it was started from, whatever started whatever", () => always(
    fc.uniqueArray(fc.nat(20), { maxLength: 12 }), fc.array(fc.tuple(fc.nat(20), fc.nat(20))), (keys, started) => {
      const spots = alongRoads(keys.map((key) => refOf(`${key}`)), new Map(started.map(([to, from]) => [`${to}`, `${from}`])));
      expect(spots.map((spot) => spot.place.key).sort()).toEqual(keys.map(String).sort());
      if (spots.length > 0) expect(spots[0]!.joined).toBe(false);
    },
  ));

  it("holds what is archived until it is given up, and nothing else changes", () => always(estates, estates, fc.func(fc.boolean()), (shown, now, archived) => {
    const gone = all(shown).filter((key) => !all(now).includes(key) && archived(key));
    const held = holdLeaving(shown, now, ({ key }) => archived(key));
    expect(all(held).sort()).toEqual([...all(now), ...gone].sort());
    expect(held.flatMap(({ spots }) => spots.filter(({ leaving }) => leaving).map((spot) => spot.place.key)).sort()).toEqual(gone.sort());
    expect(gone.reduce((left, key) => giveUp(left, key), held)).toEqual(now);
  }));

  it("gives every place one lot, in rows no wider than the page", () => always(estates, fc.integer({ min: 1, max: 6 }), fc.func(fc.nat(60)), (from, per, agents) => {
    const lands = landsOf(from);
    expect(all(lands).sort()).toEqual(all(from).sort());
    expect(unique(lands.map(({ key }) => key))).toBe(true);
    for (const { spots } of lands) {
      const lines = linesOf(spots, ({ key }) => agents(key), per);
      expect(lines.flatMap(({ lots }) => lots.map((lot) => lot.spot))).toEqual(spots);
      for (const { lots, rows, free } of lines) {
        expect(lots.reduce((sum, { span }) => sum + span, free)).toBe(per);
        expect(free).toBeGreaterThanOrEqual(0);
        for (const { spot, span } of lots) expect(rows * Math.floor((plotWidth(span) - 4) / 16)).toBeGreaterThanOrEqual(agents(spot.place.key));
      }
    }
  }));
});

describe("the hall", () => {
  it("gives every place one cell, in cabinets that stand apart and within the walls", () => always(
    fc.array(fc.tuple(fc.nat(6), fc.nat(40)), { maxLength: 8 }), fc.integer({ min: 82, max: 900 }), (projects, width) => {
      const archived = projects.flatMap(([project, count], group) => Array.from({ length: count }, (_, at) => ({ id: `${group} ${at}`, name: "", projectId: `${project}`, project: "", archivedAt: "", agents: [] })));
      const floors = floorsOf(archived, width);
      const cases = floors.flatMap((floor) => floor.cases);
      expect(cases.flatMap(({ places }) => places.map(({ id }) => id)).sort()).toEqual(archived.map(({ id }) => id).sort());
      expect(unique(cases.map(({ key }) => key))).toBe(true);
      expect(cases.reduce((sum, { count }) => sum + (count ?? 0), 0)).toBe(archived.length);
      for (const { cases: side, shelves } of floors) side.forEach((each, at) => {
        expect(each.places.length).toBeLessThanOrEqual(each.columns * each.shelves);
        expect(each.shelves).toBeLessThanOrEqual(shelves);
        expect(each.x).toBeGreaterThan(at === 0 ? 0 : side[at - 1]!.x + cabinetWidth(side[at - 1]!.columns));
        expect(each.x + cabinetWidth(each.columns)).toBeLessThanOrEqual(width);
      });
    },
  ));

  it("finds every agent of every archived workspace, however the answers are paged", () => always(
    fc.uniqueArray(fc.nat(30), { maxLength: 20 }), fc.array(fc.option(fc.nat(35))), fc.integer({ min: 1, max: 7 }), async (ids, homes, size) => {
      const listArchivedWorkspaces = async ({ before }: { before?: { workspaceId: string } }) => {
        const from = before ? ids.findIndex((id) => `${id}` === before.workspaceId) + 1 : 0;
        return { workspaces: ids.slice(from, from + size).map((id) => ({ workspaceId: `${id}`, name: "", projectId: null, projectName: null, archivedAt: "", agents: [] })), hasMore: from + size < ids.length };
      };
      const fetchAgents = async ({ page: { cursor } }: { page: { cursor?: string } }) => {
        const from = Number(cursor ?? 0);
        const more = from + size < homes.length;
        return { entries: homes.slice(from, from + size).map((home, at) => ({ agent: { id: `a${from + at}`, workspaceId: home === null ? null : `${home}` } })), pageInfo: { hasMore: more, nextCursor: more ? `${from + size}` : null } };
      };
      const found = await readArchive(async (work) => work({ listArchivedWorkspaces, fetchAgents } as unknown as HostDaemon));
      expect(found.map(({ id, agents }) => [id, agents])).toEqual(ids.map((id) => [`${id}`, homes.flatMap((home, at) => (home === id ? [`a${at}`] : []))]));
    },
  ));
});

describe("what waits for the reader", () => {
  const hands = fc.uniqueArray(fc.tuple(worker, fc.option(fc.nat(9))), { maxLength: 8, selector: ([{ id }]) => id })
    .map((all) => all.map(([each, parent]): Hand => ({ ...each, hostId: "h", workspaceId: "w", title: "", parentId: parent === null ? null : all[parent]?.[0].id ?? "elsewhere", bornAt: 0 })));

  it("only waits longer", () => always(fc.date({ noInvalidDate: true }), fc.nat(1e9), fc.nat(1e9), (since, a, b) => {
    const [soon_, later] = [a, a + b].map((past) => waitStep(since.toISOString(), since.getTime() + past));
    expect(later).toBeGreaterThanOrEqual(soon_!);
  }));

  it("calls for a change alone", () => always(place, hands, (at, crew) => {
    const now = awaitedAt({ ...at, workers: crew }, crew);
    expect(callsReader(now, now)).toBe(false);
    expect(callsReader(now, { asks: now.asks, working: [] })).toBe(now.working.length > 0);
  }));

  it("reads back every agent it wrote down, and hides from the reader only what another agent asked for", () => always(hands, (crew) => {
    const agents = crew.map((hand) => ({ id: hand.id, hostId: "h", workspaceId: "w", title: "", provider: "claude", status: hand.stage === "working" ? "running" : "idle", requiresAttention: hand.stage === "ready", attentionReason: null, createdAt: new Date(0).toISOString(), backgroundWork: { count: hand.machines }, parentAgentId: hand.parentId }));
    const read = readHands(agents.map((agent) => handKey(agent as never)));
    expect(read.map(({ id, machines }) => [id, machines])).toEqual(crew.map(({ id, machines }) => [id, machines]));
    read.forEach((hand, at) => { if (agents[at]!.requiresAttention) expect(hand.stage).toBe(crew.some(({ id }) => id === hand.parentId) ? "seen" : "ready"); });
  }));
});

describe("what a tool call changed", () => {
  const line = fc.oneof(fc.string({ unit: "grapheme-ascii" }), fc.constantFrom("-- a comment in SQL", "++ i", "-", "+", "@@ -1 +1 @@", "", "diff --git a/a b/a", "--- a", "+++ b"));
  const hunk = fc.tuple(fc.array(line, { maxLength: 3 }), fc.array(line, { maxLength: 3 }), fc.array(line, { maxLength: 3 }));
  /** As Git writes them, as Codex does without line numbers, and one that starts with its file names. */
  const head = fc.constantFrom("diff --git a/a.sql b/a.sql\nindex 1..2 100644\n--- a/a.sql\n+++ b/a.sql\n", "diff --git a/a.sql b/a.sql\n--- a/a.sql\n+++ b/a.sql\n", "--- a/a.sql\n+++ b/a.sql\n", "");

  it("is every line a diff adds or removes, whatever is written on it", () => always(fc.array(fc.tuple(head, fc.array(hunk, { minLength: 1, maxLength: 3 })), { minLength: 1, maxLength: 3 }), fc.boolean(), (files, numbered) => {
    const texts = files.map(([names, hunks], at) => (at > 0 && !names.startsWith("diff") ? "diff --git a/a b/a\n" : "") + names + hunks.map(([same, gone, come]) => [numbered ? `@@ -1,${same.length + gone.length} +1,${same.length + come.length} @@` : "@@", ...same.map((each) => ` ${each}`), ...gone.map((each) => `-${each}`), ...come.map((each) => `+${each}`)].join("\n")).join("\n"));
    const sum = (at: 1 | 2) => files.flatMap(([, hunks]) => hunks).reduce((total, each) => total + each[at].length, 0);
    expect(changesOf({ type: "edit", filePath: "a.sql", unifiedDiff: texts.join("\n") })).toEqual({ added: sum(2), removed: sum(1) });
  }));

  it("is told by the texts where an agent says something else in place of a diff", () => always(fc.array(fc.string()), fc.array(fc.string()), fc.constantFrom("The file was edited.", "- done\n- all of it", "+1"), (before, after, said) => {
    const texts = { type: "edit" as const, filePath: "a", oldString: before.join("\n"), newString: after.join("\n") };
    expect(changesOf({ ...texts, unifiedDiff: said })).toEqual(changesOf(texts));
  }));

  it("adds up to the difference in length", () => always(fc.array(fc.constantFrom("a", "b", "c")), fc.array(fc.constantFrom("a", "b", "c")), (before, after) => {
    const lines = (text: readonly string[]) => (text.length ? `${text.join("\n")}\n` : "");
    const { added, removed } = changesOf({ type: "edit", filePath: "a", oldString: lines(before), newString: lines(after) });
    expect(added - removed).toBe(after.length - before.length);
    expect(removed).toBeLessThanOrEqual(before.length);
  }));
});

describe("what an agent does", () => {
  const call = (callId: string, status: string) => ({ type: "tool_call", callId, name: "read", detail: { type: "read", filePath: "a" }, status, error: status === "failed" ? "no" : null }) as unknown as ToolCallTimelineItem;
  const calls = fc.array(fc.tuple(fc.constantFrom("a", "b", "c", "d"), fc.constantFrom("running", "failed", "completed")).map(([id, status]) => call(id, status)));

  it("counts each failing call of a streak once, and stays the same object when nothing changes", () => always(
    fc.array(fc.oneof(calls.map((all) => all[0]), fc.constant({ type: "user_message", text: "go on" }), fc.constant({ type: "compaction", status: "completed" }), fc.constant({ type: "assistant_message", text: "well" })).filter(Boolean)), (items) => {
      let doing = IDLE;
      let streak = new Set<string>();
      for (const item of items as AgentTimelineItem[]) {
        doing = doingAfter(doing, item);
        if (item.type === "user_message" || (item.type === "tool_call" && item.status === "completed")) streak = new Set();
        if (item.type === "tool_call" && item.status === "failed") streak.add(item.callId);
        expect(doing.failures).toBe(streak.size);
        expect(doingAfter(doing, item)).toBe(doing);
      }
    },
  ));

  it("is the same turn whether read at once or heard call by call, each once and in the order they came", () => always(calls, (all) => {
    const heard = all.reduce<TurnState>((turn, item) => afterTurnEvent(turn, { type: "timeline", provider: "claude", turnId: "t", item } as never), { ...NO_TURN, id: "t" });
    expect(heard.calls).toEqual(readTurn(all.map((item) => ({ item, turnId: "t", timestamp: "" })), true).calls);
    expect(heard.calls.map(({ callId }) => callId)).toEqual([...new Set(all.map(({ callId }) => callId))]);
    for (const each of heard.calls) expect(each).toBe(all.findLast(({ callId }) => callId === each.callId));
  }));
});

describe("words", () => {
  it("are cut to one short line without breaking a character", () => always(fc.string({ unit: "grapheme" }), fc.integer({ min: 2, max: 60 }), (text, limit) => {
    const line = oneLine(text, limit);
    expect(line === null).toBe(text.trim() === "");
    if (line === null) return;
    expect(line.length).toBeLessThanOrEqual(limit);
    expect(line).not.toMatch(/\n/);
    // It throws at half a character.
    encodeURIComponent(line);
    expect(text.replace(/\s+/g, " ").trim().startsWith(line.replace(/…$/, ""))).toBe(true);
  }));

  it("say an amount in at most six signs, and never less for more", () => always(fc.nat(9e8), fc.nat(9e8), (a, b) => {
    const read = (text: string) => parseFloat(text) * (text.endsWith("k") ? 1e3 : text.endsWith("M") ? 1e6 : 1);
    const [less, more] = [Math.min(a, b), Math.max(a, b)].map(amountText) as [string, string];
    expect(Math.max(less.length, more.length)).toBeLessThanOrEqual(6);
    expect(read(more)).toBeGreaterThanOrEqual(read(less));
  }));
});

describe("the ledger", () => {
  const day = fc.integer({ min: 0, max: 900 }).map((at) => new Date(Date.UTC(2026, 0, 1 + at)).toISOString().slice(0, 10));

  it("adds up what each of the last 400 days brought", () => always(fc.array(fc.tuple(day, fc.nat(9), fc.oneof(fc.constantFrom("claude", "constructor", "__proto__"), fc.string())), { maxLength: 60 }), (entries) => {
    const ledger = entries.reduce((state, [date, completed, provider]) => addDay(state, date, { completed, provider }), { since: null, days: {} } as Parameters<typeof addDay>[0]);
    for (const [date, { completed, providers }] of Object.entries(ledger.days)) {
      const of = entries.filter(([on]) => on === date);
      expect(completed).toBe(of.reduce((sum, each) => sum + each[1], 0));
      for (const [, , name] of of) if (name) expect(Object.getOwnPropertyDescriptor(providers, name)?.value, name).toBe(of.reduce((sum, each) => sum + (each[2] === name ? each[1] : 0), 0));
    }
    expect(Object.keys(ledger.days)).toEqual([...new Set(entries.map(([date]) => date))].sort().reverse());
  }));
});

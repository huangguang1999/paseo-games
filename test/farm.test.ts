import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LINK, NEWS, PACK_STEPS, PLOT, PLOT_GAP, POT, STRIP, type Pot } from "../client/core/game";
import { createRaster } from "../client/core/picture/raster";
import { ICON_ART } from "../client/core/skin/icon-art";
import { FARM_ICONS } from "../client/games/farm/icons";
import { RIPE } from "../client/games/farm/sprites";
import { farmScene } from "../client/games/farm/scene";
import { GROUND_ROW, POUR_FRAMES } from "../client/games/farm/working-art";
import { aPlace, aWorker } from "./helpers";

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

// Captured before the scene gained the new optional facts: those facts must not repaint an old farm.
const ORIGINAL: Readonly<Record<string, readonly [string, string]>> = {
  "7/needs_input/day/0": ["f5f1f51cde8222a0eb5a1af5b3bcde5dbc396b64", "e38cb3ee8b065509c52396b007cb1558ec507f88"],
  "7/needs_input/day/2": ["c0773ce98f966c0d2558ee3722d585926db841fb", "380d2e29dcfac311cd4319608ca7308987268a76"],
  "7/needs_input/night/0": ["626218897becad1929ee323c32a29d3a4f8219aa", "5c094e5b510cd64a384870fd9a2aca7957789235"],
  "7/needs_input/night/2": ["6555d731ff9bf99dd96e3b88f105fbc1540f1584", "16b1e92b017e83e619f0a3714ee3c263d8f5283c"],
  "7/failed/day/0": ["447ff861d69d3a541facc039fa558466ee9bdc26", "06f8bd2b7791e48d5d84226897ce67da14236860"],
  "7/failed/day/2": ["47abfe6e1c3d94af5497ed801c62bdca484fe5ee", "d1081bda973b39091538eb080942133e0784f8f8"],
  "7/failed/night/0": ["422f7e7a54008d8b0b3cc81b63c1026eb3d4ed5a", "0d4a48fe8178b277e24d75f632856f60c7ea4fa3"],
  "7/failed/night/2": ["b63b55dc2ae573b13163880575a47ed28998629c", "8c3c6be79cf3e592dfad3f214b41a7fe8fd9adaf"],
  "7/running/day/0": ["9a1b110a887dc3e5d37451513a526fe16d8e92f1", "56aae2604472ffe4668d870c534c61d1fc68acf1"],
  "7/running/day/2": ["2926bc82dc4772f55d6c3e37735369a5579f1968", "afe81683af4a8bb7ba87b15340fc160b9de578f9"],
  "7/running/night/0": ["4797bd5e84b7d79e40c26c8e7b0f2d975893edcd", "2fea45640889cabaf834485accbf6eadabdfbe97"],
  "7/running/night/2": ["2f12aeb61ba2afaa0e2d73a92f4f1cc972134747", "0a11ac5e4902482ee3a1fc39b6d24d55ac0321e2"],
  "7/waiting/day/0": ["05525b35d9c85eaa7dee4a17074dd57699e5b74f", "c1d44c9552b55f009f55d26fb8ef189e1e8afe0d"],
  "7/waiting/day/2": ["892c82509ea5a3d945d694fbc8a13a2919aa3242", "7af7f23ed8eba82c7ee01358f55e6152c2927a84"],
  "7/waiting/night/0": ["272338060b314514cd0bc39e89df9da0190ede3e", "4ad3f88488090381e20f5bfcab7b9212098b70a7"],
  "7/waiting/night/2": ["a1c6bdc79d13fa1e6b5cf7e0d1e9ff036634d2c5", "a3f0fe3a69903cb809a7c53e614919e546f97658"],
  "7/attention/day/0": ["5e12e66b9194ddc9e5f15e8a9ae4a7a0ded7cf11", "d026170f1d757fad48430047e7a47959fe58ec33"],
  "7/attention/day/2": ["52050ed36a93351ba3aada1a96ffbba752490882", "d27eb59321c962cade57d888ffc216e8f714c22e"],
  "7/attention/night/0": ["266462e1742d84e7ff4d760a437c90da0f70f36f", "9960ee7788e548491a8d6a54ecbb411e73e2236a"],
  "7/attention/night/2": ["033caa7d9edc8b352726633323dcaeab1217bfb7", "6fe86598c311a3f3cf7fbfec599c82bde7892be1"],
  "7/done/day/0": ["643d6caba5e73b473782c2c615f959f8bfa66688", "f2cddbc332de7936d2338764f3d5f99b0658758b"],
  "7/done/day/2": ["9b651b6adce8e4f0e88116e11fff6f7585df91de", "41e49e3f782d19660c06274338c18f3cb73f2cbc"],
  "7/done/night/0": ["0a6ac8eb77254625b27004991bd649458bab745a", "f48b6c60e8198ef6e09a7c7e60df7cf30834fcac"],
  "7/done/night/2": ["99613409971ab532bf09b34b64c778c2a278b598", "ee049f0ee872ea3aab2c1535b8778a3332c1882c"],
  "42/needs_input/day/0": ["e732a5adcdb457db7bddb3d886721613187177bd", "e38cb3ee8b065509c52396b007cb1558ec507f88"],
  "42/needs_input/day/2": ["972e7dde7bd925d80e95736d6b42b326d26db24e", "380d2e29dcfac311cd4319608ca7308987268a76"],
  "42/needs_input/night/0": ["471de5fcbb2b5d6d221de634851303c855c71f44", "5c094e5b510cd64a384870fd9a2aca7957789235"],
  "42/needs_input/night/2": ["0e4469503095077358b9529a0a45d305f09ef29e", "16b1e92b017e83e619f0a3714ee3c263d8f5283c"],
  "42/failed/day/0": ["9893405f83e960909d8e9c88d6eb216f5c43786a", "06f8bd2b7791e48d5d84226897ce67da14236860"],
  "42/failed/day/2": ["90800d5572350b885b91f7c2a8336c469dd679b5", "d1081bda973b39091538eb080942133e0784f8f8"],
  "42/failed/night/0": ["562bc90103cb15b1104f11245e719df51977a625", "0d4a48fe8178b277e24d75f632856f60c7ea4fa3"],
  "42/failed/night/2": ["22b0867e3238d59130f99809641c20cf55905dfe", "8c3c6be79cf3e592dfad3f214b41a7fe8fd9adaf"],
  "42/running/day/0": ["b04336ca943cfc4f0bfcc603864946dbd2fef818", "56aae2604472ffe4668d870c534c61d1fc68acf1"],
  "42/running/day/2": ["1846c5938021e5a10ef3e930e82032b3c3a4e0b7", "afe81683af4a8bb7ba87b15340fc160b9de578f9"],
  "42/running/night/0": ["f21e86ddbcecd53415567384731add415309aebc", "2fea45640889cabaf834485accbf6eadabdfbe97"],
  "42/running/night/2": ["137812b5b57b9cc7d77a24047f58045577737173", "0a11ac5e4902482ee3a1fc39b6d24d55ac0321e2"],
  "42/waiting/day/0": ["6e1fb78470968118e479bfd061c608f7c8403543", "c1d44c9552b55f009f55d26fb8ef189e1e8afe0d"],
  "42/waiting/day/2": ["680481109cbfe241ed21ceb357b7b4d2e84bf23e", "7af7f23ed8eba82c7ee01358f55e6152c2927a84"],
  "42/waiting/night/0": ["8b17765bf7caf6b5be5e02e0b9965ede560a8b8f", "4ad3f88488090381e20f5bfcab7b9212098b70a7"],
  "42/waiting/night/2": ["d66f0cd8011f5f332479e2d66b9d5a415a7b2263", "a3f0fe3a69903cb809a7c53e614919e546f97658"],
  "42/attention/day/0": ["40dd972782190635c27bcfd5006a211aec2f2e86", "d026170f1d757fad48430047e7a47959fe58ec33"],
  "42/attention/day/2": ["de27e93b0a74567789eeb800286f27878a125b84", "d27eb59321c962cade57d888ffc216e8f714c22e"],
  "42/attention/night/0": ["0107587304db6ea252a6d70152b1cad2c305147e", "9960ee7788e548491a8d6a54ecbb411e73e2236a"],
  "42/attention/night/2": ["9087b16cd76f9ef87e43822512d0040816444093", "6fe86598c311a3f3cf7fbfec599c82bde7892be1"],
  "42/done/day/0": ["c68b7ce751913d70f8524ab7b6223c3a1201467c", "f2cddbc332de7936d2338764f3d5f99b0658758b"],
  "42/done/day/2": ["c0e5ce7dde38f9d51d1f4321e9372c4a4bbf2f35", "41e49e3f782d19660c06274338c18f3cb73f2cbc"],
  "42/done/night/0": ["9b883ae2e852e6592bd6b064c7293dd7e2b3dfb2", "f48b6c60e8198ef6e09a7c7e60df7cf30834fcac"],
  "42/done/night/2": ["5de82e36b09e0b26394b5b5e13c8b93bc662baf1", "ee049f0ee872ea3aab2c1535b8778a3332c1882c"],
};

describe("the original farm", () => {
  it("stays pixel-identical when none of the new facts are present", () => {
    const crew = [aWorker("a", { action: "edit" }), aWorker("b", { working: false })];
    const hash = (data: Uint8ClampedArray) => createHash("sha1").update(data).digest("hex");
    for (const seed of [7, 42]) for (const state of ["needs_input", "failed", "running", "waiting", "attention", "done"] as const) {
      for (const time of ["day", "night"] as const) for (const size of [0, 2]) {
        const place = aPlace({ seed, state, workers: crew.slice(0, size), worktree: seed === 42 });
        const plot = createRaster(PLOT.width, PLOT.height);
        farmScene.plot(plot, place, 13, time, false);
        const strip = createRaster(STRIP.width, STRIP.height);
        farmScene.strip(strip, place, 13, time);
        expect([hash(plot.data), hash(strip.data)], `${seed}/${state}/${time}/${size}`).toEqual(ORIGINAL[`${seed}/${state}/${time}/${size}`]);
      }
    }
  });
});

describe("fence setup", () => {
  const paint = (view: "plot" | "strip", setup: "running" | "failed" | "blocked" | null, tick = 0, worktree = false) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", setup, worktree });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return createHash("sha1").update(raster.data).digest("hex");
  };

  it("shows every setup state in both views, with or without a worktree", () => {
    for (const view of ["plot", "strip"] as const) for (const worktree of [false, true]) {
      for (const setup of ["running", "failed", "blocked"] as const) expect(paint(view, setup, 0, worktree)).not.toBe(paint(view, null, 0, worktree));
    }
  });

  it("knocks the hammer in two frames without moving a finished or blocked fence", () => {
    for (const view of ["plot", "strip"] as const) {
      expect(paint(view, "running", 0)).not.toBe(paint(view, "running", 1));
      expect(paint(view, "failed", 0)).toBe(paint(view, "failed", 1));
      expect(paint(view, "blocked", 0)).toBe(paint(view, "blocked", 1));
    }
    expect(farmScene.moves(aPlace({ state: "done", setup: "running" }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", setup: "failed" }))).toBe(false);
  });
});

describe("water", () => {
  const draw = (view: "plot" | "strip", water: "field" | "gate" | "river" | null, tick = 0) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", water });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return raster;
  };
  const hash = (raster: ReturnType<typeof draw>) => createHash("sha1").update(raster.data).digest("hex");

  it("distinguishes water in the field, at a closed gate, and flowing out", () => {
    for (const view of ["plot", "strip"] as const) {
      const states = [null, "field", "gate", "river"] as const;
      const hashes = states.map((water) => hash(draw(view, water)));
      expect(new Set(hashes).size).toBe(4);
      expect(hash(draw(view, "field", 0))).not.toBe(hash(draw(view, "field", 1)));
      expect(hash(draw(view, "river", 0))).not.toBe(hash(draw(view, "river", 1)));
      expect(hash(draw(view, "gate", 0))).toBe(hash(draw(view, "gate", 1)));
    }
    expect(farmScene.moves(aPlace({ state: "done", water: "field" }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", water: "river" }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", water: "gate" }))).toBe(false);
  });

  it("never repaints the door or mailbox", () => {
    for (const view of ["plot", "strip"] as const) for (const water of ["field", "gate", "river"] as const) {
      const before = draw(view, null);
      const after = draw(view, water);
      const boxes = view === "plot" ? [[15, 22, 9, 11], [30, 24, 10, 10]] : [[19, 22, 9, 11], [40, 23, 10, 10]];
      for (const [left, top, width, height] of boxes) for (let y = top!; y < top! + height!; y += 1) for (let x = left!; x < left! + width!; x += 1) {
        const at = (y * before.width + x) * 4;
        expect([...after.data.subarray(at, at + 4)], `${view}/${water}/${x},${y}`).toEqual([...before.data.subarray(at, at + 4)]);
      }
    }
  });
});

describe("machines", () => {
  const paint = (view: "plot" | "strip", workers: ReturnType<typeof aWorker>[], tick = 0) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", workers });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return createHash("sha1").update(raster.data).digest("hex");
  };
  const owner = (count: number) => [aWorker("owner", { working: false, machines: count })];

  it("runs one machine for the summed count, with two spark frames and a count badge", () => {
    for (const view of ["plot", "strip"] as const) {
      expect(paint(view, owner(1))).not.toBe(paint(view, owner(0)));
      expect(paint(view, owner(1), 0)).not.toBe(paint(view, owner(1), 1));
      expect(paint(view, owner(2))).not.toBe(paint(view, owner(1)));
      expect(paint(view, owner(10))).not.toBe(paint(view, owner(2)));
      expect(paint(view, [aWorker("a", { working: false, machines: 1 }), aWorker("b", { working: false, machines: 2 })]))
        .toBe(paint(view, [aWorker("a", { working: false, machines: 3 }), aWorker("b", { working: false })]));
    }
    expect(farmScene.moves(aPlace({ state: "done", workers: owner(1) }))).toBe(true);
  });

  it("adds a separate click lane for the first worker who owns a machine", () => {
    const workers = [aWorker("a"), aWorker("b", { working: false, machines: 2 }), aWorker("c", { machines: 3 })];
    const lanes = farmScene.lanes(aPlace({ workers }));
    expect(lanes.map((lane) => lane.id)).toEqual(["a", "c", "b"]);
    expect(lanes.at(-1)).toEqual({ id: "b", x: 170, width: 13 });
    lanes.slice(1).forEach((lane, index) => expect(lane.x).toBeGreaterThanOrEqual(lanes[index]!.x + lanes[index]!.width));
    expect(lanes.at(-1)!.x + lanes.at(-1)!.width).toBeLessThanOrEqual(STRIP.width);
    expect(farmScene.lanes(aPlace({ workers: owner(0) }))).toEqual([]);
  });
});

describe("heartbeats", () => {
  const paint = (view: "plot" | "strip", heartbeats: number, tick = 0) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", heartbeats });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return createHash("sha1").update(raster.data).digest("hex");
  };

  it("sprays in two frames and uses the shared count badges", () => {
    for (const view of ["plot", "strip"] as const) {
      expect(paint(view, 1)).not.toBe(paint(view, 0));
      expect(paint(view, 1, 0)).not.toBe(paint(view, 1, 1));
      expect(paint(view, 2)).not.toBe(paint(view, 1));
      expect(paint(view, 10)).not.toBe(paint(view, 2));
    }
    expect(farmScene.moves(aPlace({ state: "done", heartbeats: 1 }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done" }))).toBe(false);
  });
});

describe("errands", () => {
  const paint = (view: "plot" | "strip", out: number, home: number, tick = 0) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", errands: { out, home } });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return createHash("sha1").update(raster.data).digest("hex");
  };

  it("draws the coop, at most two perched pigeons, and a two-frame flying pigeon", () => {
    for (const view of ["plot", "strip"] as const) {
      expect(paint(view, 0, 1)).not.toBe(paint(view, 0, 0));
      expect(paint(view, 1, 0)).not.toBe(paint(view, 0, 0));
      expect(paint(view, 1, 1)).not.toBe(paint(view, 0, 1));
      expect(paint(view, 1, 0, 0)).not.toBe(paint(view, 1, 0, 1));
      expect(paint(view, 0, 2)).not.toBe(paint(view, 0, 1));
      expect(paint(view, 0, 3)).toBe(paint(view, 0, 2));
      expect(paint(view, 0, 2, 0)).toBe(paint(view, 0, 2, 1));
    }
    expect(farmScene.moves(aPlace({ state: "done", errands: { out: 1, home: 0 } }))).toBe(true);
    expect(farmScene.moves(aPlace({ state: "done", errands: { out: 0, home: 2 } }))).toBe(false);
  });
});

describe("stamina", () => {
  const crew = (values: Array<number | null>) => values.map((stamina, index) => aWorker(String.fromCharCode(97 + index), { stamina }));
  const draw = (view: "plot" | "strip", values: Array<number | null>) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ workers: crew(values) });
    if (view === "plot") farmScene.plot(raster, place, 0, "day", false);
    else farmScene.strip(raster, place, 0, "day");
    return raster;
  };
  const hex = (raster: ReturnType<typeof draw>, x: number, y: number) => {
    const at = (y * raster.width + x) * 4;
    return `#${[...raster.data.subarray(at, at + 3)].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  };

  it("fills left to right with green, yellow and red thresholds, only in the strip", () => {
    expect(createHash("sha1").update(draw("plot", [1]).data).digest("hex")).toBe(createHash("sha1").update(draw("plot", [null]).data).digest("hex"));
    for (const [value, color] of [[1, "#7cc04a"], [0.5, "#7cc04a"], [0.2, "#eea82c"], [0.199, "#e4573f"]] as const) {
      expect(hex(draw("strip", [value]), 67, 13)).toBe(color);
    }
    const low = draw("strip", [0.2]);
    expect(hex(low, 67, 13)).toBe("#eea82c");
    expect(hex(low, 76, 13)).toBe("#3a3550");
  });

  it("keeps four workers' bars in four separate regions", () => {
    const before = draw("strip", [1, 1, 1, 1]);
    const positions = [66, 86, 107, 127];
    for (let index = 0; index < 4; index += 1) {
      const values = [1, 1, 1, 1];
      values[index] = 0.1;
      const after = draw("strip", values);
      for (let y = 0; y < STRIP.height; y += 1) for (let x = 0; x < STRIP.width; x += 1) {
        const at = (y * STRIP.width + x) * 4;
        const changed = before.data.subarray(at, at + 4).some((channel, part) => channel !== after.data[at + part]);
        if (changed) {
          expect(x).toBeGreaterThanOrEqual(positions[index]!);
          expect(x).toBeLessThan(positions[index]! + 12);
          expect(y).toBeGreaterThanOrEqual(12);
          expect(y).toBeLessThanOrEqual(15);
        }
      }
    }
  });
});

describe("sleeping workers", () => {
  const draw = (view: "plot" | "strip", worker: ReturnType<typeof aWorker>, tick = 0) => {
    const size = view === "plot" ? PLOT : STRIP;
    const raster = createRaster(size.width, size.height);
    const place = aPlace({ state: "done", workers: [worker] });
    if (view === "plot") farmScene.plot(raster, place, tick, "day", false);
    else farmScene.strip(raster, place, tick, "day");
    return raster;
  };
  const hash = (raster: ReturnType<typeof draw>) => createHash("sha1").update(raster.data).digest("hex");

  it("lies down without a tool in either view, including while resting", () => {
    for (const view of ["plot", "strip"] as const) {
      expect(hash(draw(view, aWorker("a", { asleep: true })))).not.toBe(hash(draw(view, aWorker("a"))));
      expect(hash(draw(view, aWorker("a", { asleep: true, action: "read" })))).toBe(hash(draw(view, aWorker("a", { asleep: true, action: "build" }))));
      expect(hash(draw(view, aWorker("a", { asleep: true, working: false }), 0))).not.toBe(hash(draw(view, aWorker("a", { asleep: true, working: false }), 1)));
    }
    expect(farmScene.moves(aPlace({ state: "done", workers: [aWorker("a", { asleep: true, working: false })] }))).toBe(true);
  });

  it("moves only the Z between its two frames", () => {
    for (const view of ["plot", "strip"] as const) {
      const before = draw(view, aWorker("a", { asleep: true }), 0);
      const after = draw(view, aWorker("a", { asleep: true }), 1);
      const bodyTop = view === "plot" ? 39 : 26;
      for (let y = 0; y < before.height; y += 1) for (let x = 0; x < before.width; x += 1) {
        const at = (y * before.width + x) * 4;
        const changed = before.data.subarray(at, at + 4).some((channel, part) => channel !== after.data[at + part]);
        if (changed) expect(y, `${view}/${x},${y}`).toBeLessThan(bodyTop);
      }
    }
  });
});

describe("the link between farms", () => {
  it("runs from the first farm's edge to the second one's door without a gap, as one path", () => {
    const day = createRaster(LINK.width, LINK.height);
    farmScene.link(day, "day");
    const plot = createRaster(PLOT.width, PLOT.height);
    farmScene.plot(plot, aPlace(), 0, "day", false);
    const at = (raster: typeof day, x: number, y: number) => [...raster.data.subarray((y * raster.width + x) * 4, (y * raster.width + x) * 4 + 4)];
    const rows = Array.from({ length: LINK.height }, (_, y) => y);
    for (let x = 0; x < LINK.width; x += 1) expect(rows.filter((y) => at(day, x, y)[3] === 255)).toHaveLength(2);
    // The stones alternate two by two, so the last two are followed by the first two at the door.
    const door = LINK.width - PLOT_GAP;
    for (let x = 0; x < 6; x += 1) for (const y of [32, 33, 34]) {
      const own = at(plot, door + x, y);
      if (at(day, LINK.width - 6 + x, y)[3] === 255) expect(own).toEqual(at(day, LINK.width - 6 + x, y));
    }
    const night = createRaster(LINK.width, LINK.height);
    farmScene.link(night, "night");
    expect(night.data).not.toEqual(day.data);
  });
});

describe("packing a farm", () => {
  const place = aPlace({ state: "attention", workers: [aWorker("a"), aWorker("b", { working: false })] });
  const draw = (step: number, time: "day" | "night" = "day") => {
    const raster = createRaster(PLOT.width, PLOT.height);
    farmScene.pack(raster, place, step, time);
    return raster;
  };

  it("has six visibly different steps in both hours", () => {
    for (const time of ["day", "night"] as const) {
      const hashes = Array.from({ length: PACK_STEPS }, (_, step) => createHash("sha1").update(draw(step, time).data).digest("hex"));
      expect(new Set(hashes).size).toBe(PACK_STEPS);
    }
  });

  it("starts with the untouched farm outside the empty crate, and ends with only a closed crate", () => {
    const original = createRaster(PLOT.width, PLOT.height);
    farmScene.plot(original, place, 0, "day", false);
    const first = draw(0);
    const last = draw(PACK_STEPS - 1);
    for (let y = 0; y < PLOT.height; y += 1) for (let x = 0; x < PLOT.width; x += 1) {
      const at = (y * PLOT.width + x) * 4;
      const inFirstCrate = x >= 29 && x <= 46 && y >= 49 && y <= 63;
      if (!inFirstCrate) expect([...first.data.subarray(at, at + 4)], `${x},${y}`).toEqual([...original.data.subarray(at, at + 4)]);
      const inLastCrate = x >= 28 && x <= 47 && y >= 49 && y <= 63;
      if (!inLastCrate) expect(last.data[at + 3], `${x},${y}`).toBe(0);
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
    for (let seed = 1; seed <= 40; seed += 1) {
      const [clear, away] = [false, true].map((gone) => { const raster = createRaster(PLOT.width, PLOT.height); farmScene.plot(raster, aPlace({ seed, state: "done" }), 0, "day", gone); return raster.data; }) as [Uint8ClampedArray, Uint8ClampedArray];
      const alpha = (data: Uint8ClampedArray, x: number, y: number) => data[(y * PLOT.width + x) * 4 + 3];
      let clouded = 0;
      for (let y = 0; y < PLOT.height; y += 1) for (let x = 0; x < PLOT.width; x += 1) {
        const edge = x === 0 || y === 0 || x === PLOT.width - 1 || y === PLOT.height - 1;
        if (edge) expect(alpha(away, x, y)).toBe(alpha(clear, x, y));
        if (alpha(away, x, y) !== alpha(clear, x, y)) clouded += 1;
      }
      expect(clouded).toBeGreaterThan(100);
    }
  });
});

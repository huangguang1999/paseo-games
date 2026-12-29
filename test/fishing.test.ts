import { describe, expect, it } from "vitest";
import { STRIP } from "../client/core/game";
import { dice } from "../client/core/picture/dice";
import { createRaster } from "../client/core/picture/raster";
import { awaitedAt, callsReader, type Hand } from "../client/core/world/workspaces";
import { FISH, someFish } from "../client/games/farm/fish";
import { goFishing } from "../client/games/farm/scene/fishing";
import { aPlace, aWorker } from "./helpers";

const FRAME = 1 / 30;

/** Fishes for so many seconds. The alert stands over the float while a fish bites. */
function fish(seed: number, seconds: number, presses: (bites: boolean) => boolean) {
  const pastime = goFishing(seed);
  const raster = createRaster(STRIP.width, STRIP.height);
  const dot = (x: number, y: number) => [...raster.data.slice((y * STRIP.width + x) * 4, (y * STRIP.width + x) * 4 + 3)].join();
  let [bites, bitten] = [false, 0];
  for (let at = 0; at < seconds; at += FRAME) {
    pastime.step(FRAME, presses(bites));
    pastime.paint(raster, "day", "summer");
    const now = [7, 8].some((y) => dot(126, y) === "255,250,240" && dot(132, y) === "255,250,240");
    if (now && !bites) bitten += 1;
    bites = now;
  }
  // The number on the bucket, by its plate.
  return { bitten, caught: dot(29, 15) === "47,26,18" || dot(27, 15) === "47,26,18" };
}

describe("fishing", () => {
  it("lands a fish for a press while it bites, and none for any other", () => {
    expect(fish(1, 30, (bites) => bites).caught).toBe(true);
    const idle = fish(1, 60, () => false);
    expect(idle.bitten).toBeGreaterThan(8);
    expect(idle.caught).toBe(false);
    // Whoever pulls all the time never lets one bite.
    expect(fish(1, 60, () => true)).toEqual({ bitten: 0, caught: false });
  });

  it("has every fish bite as often as it should", () => {
    expect(FISH.reduce((sum, { share }) => sum + share, 0)).toBe(100);
    const roll = dice(9);
    const often = Array.from({ length: 20_000 }, () => someFish(roll));
    for (const each of FISH) expect(Math.abs(often.filter((one) => one === each).length / 200 - each.share)).toBeLessThan(2);
  });

  it("draws every fish in whole rows and with a colour for each letter", () => {
    for (const { rows, inks } of FISH) for (const row of rows) {
      expect(row).toHaveLength(rows[0]!.length);
      for (const letter of row) if (letter !== ".") expect(inks).toHaveProperty(letter);
    }
  });
});

describe("what calls the reader back", () => {
  const hand = (id: string, fields: Partial<Hand> = {}): Hand => ({ ...aWorker(id), hostId: "h", workspaceId: "w", title: id, parentId: null, bornAt: 0, ...fields });
  const at = (hands: readonly Hand[], state: "running" | "needs_input" | "done" = "running") => awaitedAt(aPlace({ state, workers: hands }), hands);

  it("is a request, or an agent of theirs that stops", () => {
    const busy = at([hand("a"), hand("b")]);
    expect(callsReader(busy, busy)).toBe(false);
    expect(callsReader(busy, at([hand("a"), hand("b", { stage: "ready" })]))).toBe(true);
    // Paseo marks what ends before the reader's eyes as seen.
    expect(callsReader(busy, at([hand("a", { stage: "seen" }), hand("b")]))).toBe(true);
    expect(callsReader(busy, at([hand("a"), hand("b", { stage: "failed" })]))).toBe(true);
    expect(callsReader(busy, at([hand("a"), hand("b", { stage: "asking" })]))).toBe(true);
    expect(callsReader(busy, at([hand("a"), hand("b")], "needs_input"))).toBe(true);
    expect(callsReader(busy, at([hand("a"), hand("b"), hand("c")]))).toBe(false);
    expect(callsReader(at([hand("a", { stage: "ready" })], "needs_input"), at([hand("a", { stage: "ready" })], "needs_input"))).toBe(false);
  });

  it("is not an agent that works for another beside it", () => {
    const team = (stage: Hand["stage"]) => at([hand("a"), hand("b", { parentId: "a", stage })]);
    expect(callsReader(team("working"), team("seen"))).toBe(false);
    const guest = (stage: Hand["stage"]) => at([hand("b", { parentId: "elsewhere", stage })]);
    expect(callsReader(guest("working"), guest("ready"))).toBe(true);
  });
});

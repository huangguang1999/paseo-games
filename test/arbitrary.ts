import * as fc from "fast-check";
import type { WorkspaceRef } from "@getpaseo/plugin/client";
import type { Season, Time } from "../client/core/game";
import type { Action, Place, PlaceState, Stage, Worker, WorkerKind } from "../client/core/world/place";
import type { Estate } from "../client/core/world/estates";

/** Whatever Paseo may hand to the plugin, for the properties. */

// `RUNS=20000 npm test` looks further. Without the second setting no list is ever longer than ten.
fc.configureGlobal({ numRuns: Number(process.env.RUNS ?? 100), defaultSizeToMaxWhenMaxSpecified: true });

type Values = [unknown, ...unknown[]];
/** Checks a property on many cases. Return the promise from the test: one that is dropped checks nothing. */
export function always<Ts extends Values>(...property: Parameters<typeof fc.property<Ts>>): Promise<void> {
  return fc.assert(fc.property<Ts>(...property));
}
/** The same on ten times as many, for what goes wrong in a rare order only. */
export function always10<Ts extends Values>(...property: Parameters<typeof fc.property<Ts>>): Promise<void> {
  return fc.assert(fc.property<Ts>(...property), { numRuns: fc.readConfigureGlobal().numRuns! * 10 });
}

export const TIMES: readonly Time[] = ["day", "night"];
export const SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"];
export const STATES: readonly PlaceState[] = ["needs_input", "failed", "running", "waiting", "attention", "done"];
export const STAGES: readonly Stage[] = ["starting", "new", "working", "asking", "failed", "ready", "seen"];
const KINDS: readonly WorkerKind[] = ["claude", "gemini", "kimi", "deepseek", "other"];
const ACTIONS: readonly Action[] = ["read", "search", "edit", "test", "build", "git", "command", "fetch", "agent", "plan", "other"];

/** Mostly none, then a few, then more than two digits can say. */
const count = fc.oneof(fc.constant(0), fc.nat(3), fc.nat(120));

export const worker: fc.Arbitrary<Worker> = fc.record({
  id: fc.uuid(), kind: fc.constantFrom(...KINDS), stage: fc.constantFrom(...STAGES), open: fc.boolean(), action: fc.option(fc.constantFrom(...ACTIONS)),
  stamina: fc.option(fc.double({ min: 0, max: 1, noNaN: true })), asleep: fc.boolean(), machines: count, queued: count, failures: count,
  tasks: fc.option(fc.tuple(fc.nat(40), fc.nat(40)).map(([a, b]) => ({ done: Math.min(a, b), total: Math.max(a, b, 1) }))),
});

export const place: fc.Arbitrary<Place> = fc.record({
  seed: fc.nat(0xffffffff), state: fc.constantFrom(...STATES), wait: fc.constantFrom(0, 1, 2, 3, 4), worktree: fc.boolean(), pinned: fc.boolean(),
  workers: fc.oneof(fc.array(worker, { maxLength: 5 }), fc.array(worker, { maxLength: 40 })), errands: fc.record({ out: count, home: count }),
  setup: fc.constantFrom(null, "running", "failed", "blocked"), water: fc.constantFrom(null, "field", "gate", "river"), heartbeats: count,
});

export const refOf = (key: string): WorkspaceRef => ({ key, id: key, hostId: "h" }) as unknown as WorkspaceRef;

/** Maps of the same few projects and places, so that one often follows from the other. */
export const estates: fc.Arbitrary<readonly Estate[]> = fc.array(fc.record({ place: fc.nat(14), project: fc.nat(4), name: fc.nat(1) }), { maxLength: 15 }).map((places) => {
  const found = new Map<number, Estate & { spots: Array<Estate["spots"][number]> }>();
  const taken = new Set<number>();
  for (const { place: at, project, name } of places) {
    if (taken.has(at)) continue;
    taken.add(at);
    if (!found.has(project)) found.set(project, { key: `p${project}`, title: `p${project} v${name}`, hostId: "h", spots: [] });
    found.get(project)!.spots.push({ place: refOf(`w${at}`), joined: false, leaving: false });
  }
  return [...found.values()];
});

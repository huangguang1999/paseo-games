import type { Raster } from "../../../core/picture/raster";
import { crewOf, machinesOf, type Action, type Place, type PlaceState, type Worker } from "../../../core/world/place";
import { ALERT, CLOTHES, INKS, OUTLINE, PERSON, TOOLS, type Tool } from "../sprites";

const ACTION_TOOL: Readonly<Record<Action, Tool>> = {
  read: "book", search: "lens", edit: "hoe", test: "lens", build: "hammer", git: "can", command: "hammer", fetch: "letter", agent: "pigeon", plan: "scroll", other: "axe",
};

const SLEEP = [
  "............",
  "..HHHH......",
  ".HHHHHH.....",
  ".FFFFFFCC...",
  ".FkFFCCCCCTT",
  "..FFCcCCCCTT.",
  ".........bb.",
];
const Z = ["uuuuu", "...u.", "..u..", ".u...", "uuuuu"];

export function sleeping(raster: Raster, worker: Worker, x: number, y: number, tick: number): void {
  raster.sprite(SLEEP, x, y + 8, { ...INKS, ...CLOTHES[worker.kind] }, { outline: OUTLINE });
  raster.sprite(Z, x + 1 + (tick % 2), y + 1 - (tick % 2), INKS, { glow: true });
}

export function person(raster: Raster, worker: { kind: keyof typeof CLOTHES }, pose: keyof typeof PERSON, x: number, y: number, flip = false): void {
  raster.sprite(PERSON[pose], x, y, { ...INKS, ...CLOTHES[worker.kind] }, { flip, outline: OUTLINE });
}

const LIVELY: ReadonlySet<PlaceState> = new Set(["running", "waiting", "needs_input", "failed"]);

export function moves(plot: Place): boolean {
  return LIVELY.has(plot.state) || (plot.state === "attention" && plot.wait === 0) || crewOf(plot).busy.length > 0
    || plot.setup === "running" || plot.water === "field" || plot.water === "river" || machinesOf(plot) > 0 || plot.heartbeats > 0
    || plot.errands.out > 0 || plot.workers.some((worker) => worker.asleep);
}

/** Only a picture that moves may blink; a still one would keep its eyes shut. */
export function restPose(plot: Place, tick: number): keyof typeof PERSON {
  if (plot.state === "waiting") return "sit";
  return moves(plot) && tick % 40 < 2 ? "blink" : "stand";
}

const STEP = 26;
/** Works at one spot, walks to the next, and works there: where a worker is, and in which pose. */
export function atWork(tick: number, spots: number, offset: number) {
  const time = tick + offset * 9;
  const turn = Math.floor(time / STEP);
  const phase = time % STEP;
  const bounce = (value: number) => {
    const lap = spots <= 1 ? 1 : (spots - 1) * 2;
    const at = value % lap;
    return at < spots ? at : lap - at;
  };
  const from = bounce(turn);
  const to = bounce(turn + 1);
  if (phase < STEP - 8 || from === to) return { spot: from, walked: 0, to, pose: phase % 6 < 3 ? "raise" as const : "lower" as const };
  return { spot: from, walked: (phase - (STEP - 8)) / 8, to, pose: phase % 2 ? "walk1" as const : "walk2" as const };
}

/** The spots along a row where one worker works. */
export type Beat = ReadonlyArray<readonly [number, number]>;
/** A worker with a tool in hand takes this much of a row. */
const REACH = 16;

/** Cuts a row of the field into equal lanes, one per worker, so nobody stands in front of anybody. */
export function beats(crew: number, x: number, width: number, cell: number, yOf: (index: number) => number): Beat[] {
  const share = width / Math.max(1, crew);
  return Array.from({ length: crew }, (_, index) => Array.from({ length: Math.max(1, Math.floor((share - REACH) / cell) + 1) },
    (_spot, at) => [Math.round(x + index * share) + at * cell, yOf(index)] as const));
}

export function working(raster: Raster, worker: Worker, index: number, tick: number, lane: Beat): { x: number; y: number } {
  if (worker.asleep) {
    const [x, y] = lane[0]!;
    sleeping(raster, worker, x, y, tick);
    return { x, y };
  }
  const now = atWork(tick, lane.length, index);
  const [fromX, fromY] = lane[now.spot]!;
  const [toX, toY] = lane[now.to]!;
  const x = Math.round(fromX + (toX - fromX) * now.walked);
  const y = Math.round(fromY + (toY - fromY) * now.walked);
  person(raster, worker, now.pose, x, y, now.walked > 0 && toX < fromX);
  if (now.walked === 0) {
    const tool = TOOLS[worker.action ? ACTION_TOOL[worker.action] : "hoe"];
    raster.sprite(tool, x + 9, now.pose === "raise" ? y + 1 : y + 8, INKS, { outline: OUTLINE });
  }
  return { x, y };
}

export function postman(raster: Raster, x: number, y: number, tick: number): void {
  person(raster, { kind: "postman" }, tick % 8 < 4 ? "raise" : "stand", x, y);
  raster.sprite(ALERT, x + 1, y - 10 - (tick % 8 < 4 ? 1 : 0), INKS, { outline: OUTLINE, glow: true });
}

import type { Raster } from "../../../core/picture/raster";
import type { Time } from "../../../core/game";
import { stuck, type Action, type Worker } from "../../../core/world/place";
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

/** At work with its tool, each agent in its own time. */
export function working(raster: Raster, worker: Worker, x: number, y: number, index: number, tick: number): void {
  const raised = (tick + index * 7) % 6 < 3;
  person(raster, worker, raised ? "raise" : "lower", x, y);
  raster.sprite(TOOLS[stuck(worker) ? "pick" : worker.action ? ACTION_TOOL[worker.action] : "hoe"], x + 9, y + (raised ? 1 : 8), INKS, { outline: OUTLINE });
}

export function postman(raster: Raster, x: number, y: number, tick: number): void {
  person(raster, { kind: "postman" }, tick % 8 < 4 ? "raise" : "stand", x, y);
  raster.sprite(ALERT, x + 1, y - 10 - (tick % 8 < 4 ? 1 : 0), INKS, { outline: OUTLINE, glow: true });
}

/** Head and shoulders before the field it works in. */
export function paintPortrait(raster: Raster, worker: Worker, time: Time): void {
  raster.rect(0, 0, raster.width, raster.height, "#a4dc72");
  raster.rect(0, 0, raster.width, 5, "#b5e0f2");
  person(raster, worker, worker.stage === "seen" ? "blink" : "stand", 2, 3);
  if (time === "night") raster.night();
}

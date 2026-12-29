import type { Raster } from "../../../core/picture/raster";
import { works, type Worker } from "../../../core/world/place";
import { LEAF, LEAVES, plantOf, SEEDS, SPROUT, STUBBLE, STUBBLE_INKS, WITHERED, WITHERED_INKS } from "../plants";
import { INKS, OUTLINE, WEEDS } from "../sprites";

export const SOIL = { dry: "#96653a", light: "#a87547", line: "#825430", edge: "#6b431f", wet: "#7a4d2a", wetLine: "#663f20" } as const;
/** The square of soil one agent has. */
export const CELL = 16;
/** The bed of the strip, in picture pixels. */
export const BED = { x: 54, width: 128 } as const;
/** Wide enough for the agent to stand beside its plant and not behind it. */
const WIDE = CELL * 2;

export interface Square { worker: Worker; x: number; bottom: number; beside: boolean }

/** How far apart the plants of a row stand, for so many agents in so much room. */
export function pitchOf(count: number, width: number): number {
  return count * WIDE <= width ? WIDE : CELL;
}

export const widthOf = ({ beside }: Square): number => (beside ? WIDE : CELL);

/** Soil under a plant that is being watered, seen from above. */
export function wetSoil(raster: Raster, square: Square): void {
  const { x, bottom } = square;
  const width = widthOf(square);
  raster.rect(x, bottom - 15, width, 17, SOIL.wet);
  for (let at = 2; at < width - 4; at += 8) raster.rect(x + at, bottom - (at % 16 < 8 ? 5 : 9), 5, 1, SOIL.wetLine);
}

/** What an agent grows, as far as its work has come. */
export function growth(raster: Raster, { id, stage, open }: Pick<Worker, "id" | "stage" | "open">, x: number, bottom: number): void {
  const { habit, inks, ripe, glows } = plantOf(id);
  const put = (rows: readonly string[], colors: Readonly<Record<string, string>>, outline: string = OUTLINE) =>
    raster.sprite(rows, x + ((CELL - rows[0]!.length) >> 1), bottom - rows.length, colors, { outline });
  if (stage === "starting") return raster.sprite(SEEDS, x + 3, bottom - 5, LEAF);
  if (stage === "new") return put(SPROUT, LEAF);
  if (stage === "failed") return put(WITHERED, WITHERED_INKS);
  if (stage === "seen") return open ? put(LEAVES[habit], { ...LEAF, B: LEAF.g! }) : put(STUBBLE, STUBBLE_INKS, "#5b3a1c");
  if (stage !== "ready") return put(LEAVES[habit], { ...LEAF, B: inks.B ?? inks.P! });
  put(ripe, { ...LEAF, ...inks });
  // By night the wonders shine: the same drawing again, in its glowing colours alone.
  if (glows) raster.sprite(ripe, x + 2, bottom - ripe.length, Object.fromEntries([...glows].map((letter) => [letter, inks[letter]!])), { glow: true });
}

export function wet({ worker }: Square): boolean {
  return works(worker) && worker.stage !== "asking";
}

export function weed(raster: Raster, kind: number, x: number, y: number): void {
  raster.sprite(WEEDS[kind % WEEDS.length]!, x, y, { ...INKS, g: "#35702a", G: "#69ad3e" });
}

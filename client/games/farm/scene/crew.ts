import type { Raster } from "../../../core/picture/raster";
import type { Place, Worker } from "../../../core/world/place";
import { INKS, OUTLINE, RAVEN, RAVEN_INKS, SPARKLE } from "../sprites";
import { CELL, growth, wet, type Square } from "./field";
import { sparkles } from "./moves";
import { person, postman, sleeping, working } from "./people";

/**
 * A row of plants and the agents that grow them, for the map and the strip
 * alike. Agents are painted first: where there is no room beside its plant,
 * an agent stands behind it.
 */
export function paintRow(raster: Raster, plot: Place, row: readonly Square[], tick: number, stamina: (worker: Worker, at: { x: number; y: number }) => void = () => {}): void {
  row.forEach((square, index) => {
    const { worker, x, bottom, beside } = square;
    const at = beside ? { x: x + CELL, y: bottom - 14 } : { x: x + 2, y: bottom - 23 };
    if (worker.asleep) sleeping(raster, worker, at.x, at.y, tick);
    else if (worker.stage === "asking") postman(raster, at.x, at.y, tick);
    else if (wet(square)) working(raster, worker, at.x, at.y, index, tick);
    else if (plot.state === "waiting" && worker.open) person(raster, worker, "sit", at.x, at.y);
    if (wet(square) && !worker.asleep) stamina(worker, at);
  });
  for (const { worker, x, bottom } of row) growth(raster, worker, x, bottom);
  row.filter(({ worker }) => worker.stage === "ready").forEach(({ x, bottom }, index) => {
    if (sparkles(plot) && (tick + index * 5) % 12 < 6) raster.sprite(SPARKLE, x + 11, bottom - 15, INKS);
  });
}

export function raven(raster: Raster, x: number, y: number, tick: number): void {
  raster.sprite(RAVEN[tick % 14 < 9 ? "stand" : "peck"], x, y, { ...INKS, ...RAVEN_INKS }, { outline: "#8d86ad" });
}

/** Who asks or what failed is not always one of the agents: then it stands at the end of the field. */
export function visitors(raster: Raster, plot: Place, squares: readonly Square[], end: { x: number; bottom: number }, tick: number): void {
  if (plot.state === "needs_input" && !squares.some(({ worker }) => worker.stage === "asking")) postman(raster, end.x - 13, end.bottom - 14, tick);
  if (plot.state !== "failed") return;
  const failed = squares.find(({ worker }) => worker.stage === "failed");
  raven(raster, failed ? failed.x + 14 : end.x - 12, (failed ?? end).bottom - 9, tick);
}

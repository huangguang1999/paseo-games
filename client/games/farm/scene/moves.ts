import { machinesOf, works, type Place } from "../../../core/world/place";

/** Freshly ripe plants sparkle until the first weeds come. */
export function sparkles({ state, wait, workers }: Place): boolean {
  return state === "attention" && wait === 0 && workers.some(({ stage }) => stage === "ready");
}

export function moves(plot: Place): boolean {
  return plot.state === "needs_input" || plot.state === "failed" || sparkles(plot)
    || plot.workers.some((worker) => worker.asleep || works(worker))
    || plot.setup === "running" || plot.water === "field" || plot.water === "river" || machinesOf(plot) > 0 || plot.heartbeats > 0 || plot.errands.out > 0;
}

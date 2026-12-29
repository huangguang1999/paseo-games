import { cabinetWidth, HALL, PLOT, plotHeight, plotRows, plotSpan, plotWidth, STRIP, STRIP_SCALE } from "../client/core/game";
import { dice } from "../client/core/picture/dice";
import { linesOf } from "../client/core/world/estates";
import { floorsOf } from "../client/core/world/hall";
import { BED, CELL, pitchOf } from "../client/games/farm/scene/field";
import { stripLanes } from "../client/games/farm/scene/strip";

/** What the code answers in very many cases, for `prove.py` to hold its formulas against. */

const upTo = (end: number, from = 0) => Array.from({ length: end - from }, (_, at) => at + from);
const roll = dice(7);
const some = (most: number, value: () => number) => upTo(1 + roll(most)).map(value);
const agent = (id: number) => ({ id: `${id}`, stage: "seen", open: true, machines: 0, queued: 0, tasks: null });
const project = (count: number, id: number) => upTo(count).map((at) => ({ id: `${id} ${at}`, name: "", projectId: `${id}`, project: "", archivedAt: "", agents: [] }));

console.log(JSON.stringify({
  PLOT, HALL, BED, CELL, STRIP: STRIP.width * STRIP_SCALE,
  sizes: upTo(20, 1).map((each) => [each, plotWidth(each), plotHeight(each), cabinetWidth(each)]),
  plots: upTo(400).flatMap((agents) => upTo(13, 1).map((per) => [agents, per, plotSpan(agents, per), plotRows(agents, plotSpan(agents, per))])),
  pitches: upTo(200).flatMap((agents) => [BED.width, ...[1, 2, 3].map((span) => plotWidth(span) - 4)].map((room) => [agents, room, pitchOf(agents, room)])),
  strips: upTo(80).map((agents) => [agents, stripLanes({ workers: upTo(agents).map(agent) } as never).map(({ x, width }) => [x, width])]),
  lines: upTo(3000).map(() => {
    const [per, crews] = [1 + roll(9), some(12, () => roll(roll(2) ? 60 : 12))];
    const spots = crews.map((agents) => ({ place: agents }));
    return [per, crews, linesOf(spots as never, (place) => place as never, per).map(({ lots, rows, free }) => [lots.map(({ span }) => span), rows, free])];
  }),
  floors: upTo(4000, 60).map((at) => {
    const [width, counts] = [at < 1500 ? at : 60 + roll(1400), some(6, () => 1 + roll(roll(3) ? 9 : 150))];
    return [width, counts, floorsOf(counts.flatMap(project), width).map(({ cases, shelves }) => [shelves, cases.map((each) => [each.x, each.columns, each.shelves, each.places.length])])];
  }),
}));

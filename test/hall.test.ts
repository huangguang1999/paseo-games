import { describe, expect, it, vi } from "vitest";
import { cabinetWidth, HALL } from "../client/core/game";
import { archivedText, messages, type T } from "../client/core/strings";
import { floorsOf } from "../client/core/world/hall";
import { plantOf, rarestOf } from "../client/games/farm/plants";
import { readArchive } from "../server/archive";
import type { HostDaemon } from "../server/daemon";
import { readArchivedRuns, readScheduleRuns } from "../server/runs";
import { archiveRpc, type Archived } from "../shared/archive";
import { archivedRunsRpc, scheduleRunsRpc } from "../shared/runs";
import { speak } from "./helpers";

const kept = (project: string, count: number): Archived[] => Array.from({ length: count }, (_, at) => ({ id: `${project}-${at}`, name: `${project} ${at}`, projectId: project, project, archivedAt: "2026-12-01T00:00:00.000Z", agents: [`${project}-${at}-agent`] }));

describe("reading the archive", () => {
  const workspace = (id: string, archivedAt: string) => ({ workspaceId: id, projectId: "p", projectName: "Shop", name: id, branch: null, archivedAt, agents: [{ id: `${id}-last`, title: null, provider: "claude" }] });

  it("goes on until nothing older is left, and finds every agent of a workspace", async () => {
    const pages = [[workspace("c", "3"), workspace("b", "2")], [workspace("a", "1")]];
    const listArchivedWorkspaces = vi.fn<HostDaemon["listArchivedWorkspaces"]>(async ({ before }) => ({ workspaces: pages[before ? 1 : 0]!, hasMore: !before }));
    const agent = (id: string, workspaceId: string | null) => ({ agent: { id, provider: "claude", workspaceId } });
    const fetchAgents = vi.fn<HostDaemon["fetchAgents"]>(async ({ page }) => (page.cursor
      ? { entries: [agent("c2", "c"), agent("lost", null)], pageInfo: { hasMore: false, nextCursor: null } }
      : { entries: [agent("c1", "c"), agent("b1", "b"), agent("elsewhere", "open")], pageInfo: { hasMore: true, nextCursor: "next" } }));
    const workspaces = await readArchive(async (work) => work({ listArchivedWorkspaces, fetchAgents } as unknown as HostDaemon));
    expect(workspaces.map(({ id, agents }) => [id, agents])).toEqual([["c", ["c1", "c2"]], ["b", ["b1"]], ["a", []]]);
    expect(listArchivedWorkspaces.mock.calls.map(([{ before }]) => before)).toEqual([undefined, { archivedAt: "2", workspaceId: "b" }]);
    expect(archiveRpc.output.parse({ workspaces })).toEqual({ workspaces });
  });
});

describe("who runs what the page names without a provider", () => {
  const asking = (daemon: Partial<HostDaemon>) => async <Result>(work: (daemon: HostDaemon) => Promise<Result>) => work(daemon as HostDaemon);
  const silent = async (): Promise<never> => { throw new Error("no daemon"); };

  it("is every archived agent, however many answers that takes, and nothing else about them", async () => {
    const agent = (id: string, provider: string) => ({ agent: { id, provider, title: "Private" } });
    const runs = await readArchivedRuns(asking({ fetchAgents: async ({ page }) => (page.cursor
      ? { entries: [agent("c", "seed")], pageInfo: { hasMore: false, nextCursor: null } }
      : { entries: [agent("a", "kimi"), agent("b", "claude")], pageInfo: { hasMore: true, nextCursor: "next" } }) }));
    expect(runs).toEqual([["a", "kimi"], ["b", "claude"], ["c", "seed"]]);
    expect(archivedRunsRpc.output.parse({ runs })).toEqual({ runs });
    expect(await readArchivedRuns(silent)).toEqual([]);
  });

  it("is a schedule's own provider, or the agent it reminds", async () => {
    const schedules = [
      { id: "s1", prompt: "Private", target: { type: "new-agent", config: { provider: "kimi", cwd: "/private" } } },
      { id: "s2", prompt: "Private", target: { type: "agent", agentId: "a" } },
    ];
    const runs = await readScheduleRuns(asking({ scheduleList: async () => ({ schedules }) as never }));
    expect(runs).toEqual({ tasks: [["s1", "kimi"]], reminders: [["s2", "a"]] });
    expect(scheduleRunsRpc.output.parse(runs)).toEqual(runs);
    expect(await readScheduleRuns(silent)).toEqual({ tasks: [], reminders: [] });
  });
});

describe("the hall", () => {
  it("gives every place one cell, projects in the order of their latest, and no cabinet past the wall", () => {
    const archived = [...kept("shop", 40), ...kept("docs", 2), ...kept("api", 9), ...kept("one", 1), ...kept("two", 1)];
    for (const width of [183, 195, 260, 400, 520]) {
      const floors = floorsOf(archived, width);
      const cases = floors.flatMap((floor) => floor.cases);
      expect(cases.flatMap(({ places }) => places.map(({ id }) => id)), String(width)).toEqual(archived.map(({ id }) => id));
      for (const { shelves, cases: side } of floors) {
        expect(shelves).toBe(Math.max(...side.map((each) => each.shelves)));
        side.forEach((each, at) => {
          expect(each.places.length).toBeLessThanOrEqual(each.columns * each.shelves);
          expect(each.x + cabinetWidth(each.columns)).toBeLessThanOrEqual(width);
          if (at > 0) expect(each.x).toBeGreaterThan(side[at - 1]!.x + cabinetWidth(side[at - 1]!.columns));
        });
      }
    }
  });

  it("splits a large project into cabinets a phone can show, and counts it once", () => {
    const cases = floorsOf(kept("shop", 100), 195).flatMap((floor) => floor.cases);
    expect(cases.map(({ count, shelves, columns }) => [count, shelves, columns])).toEqual([[100, 4, 8], [null, 4, 8], [null, 4, 8], [null, 1, 8]]);
    expect(new Set(cases.map(({ key }) => key)).size).toBe(4);
    expect(floorsOf([], 195)).toEqual([]);
    expect(HALL.cell * 2).toBeGreaterThanOrEqual(44);
  });

  it("shows the rarest plant of a workspace", () => {
    const ids = Array.from({ length: 300 }, (_, at) => `agent-${at}`);
    const of = (rarity: string) => ids.filter((id) => plantOf(id).rarity === rarity);
    expect(rarestOf([of("common")[0]!, of("rare")[0]!, of("uncommon")[0]!, of("rare")[1]!])).toBe(of("rare")[0]);
    expect(plantOf(rarestOf(ids)!).rarity).toBe("wonder");
    expect(rarestOf([])).toBeUndefined();
  });

  it("says how long ago something was archived", () => {
    const [now, zh, en] = [Date.parse("2026-12-29T12:00:00Z"), speak<T>(messages, "zh"), speak<T>(messages, "en")];
    expect(["2026-12-29T11:59:30Z", "2026-12-29T09:00:00Z", "2026-12-20T12:00:00Z"].map((at) => archivedText(at, now, zh))).toEqual(["刚刚归档", "3 小时前归档", "9 天前归档"]);
    expect(archivedText("2026-12-20T12:00:00Z", now, en)).toBe("archived 9d ago");
  });
});

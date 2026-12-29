import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { useTranslation, useWorkspace, useWorkspaces, type WorkspaceRef } from "@getpaseo/plugin/client";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { Lane, Look } from "../game";
import { useGame, useLook } from "../look-store";
import { useText } from "../strings";
import { useSeason } from "../ui";
import { keptReader } from "../web/device";
import { currentPath, showStrip, subscribePath } from "../web/strip";
import { useDoings, useQueued } from "../world/activity";
import { useFacts } from "../world/facts";
import { oneLine, readLastReply, replyLine } from "../world/last-reply";
import { stuck, works } from "../world/place";
import { borrowApi, useHands, useMinute } from "../world/use-world";
import { asksReader, awaitedAt, errandsByPlace, longestWaitFirst, placeKey, placeOf, workspaceOfPath, type Hand } from "../world/workspaces";

/**
 * Feeds the strip beside a workspace's tabs (`web/strip.ts`). Draws
 * nothing itself. It is mounted in the sidebar and above every visible chat,
 * so one of them is there whichever part the reader has closed; the first
 * one mounted does the work.
 */
export function StripFeed() {
  const look = useLook();
  const leads = useLead();
  return Platform.OS === "web" && look && leads ? <Feed look={look} /> : null;
}

const feeds: object[] = [];
const feedListeners = new Set<() => void>();
const announce = () => { for (const listener of [...feedListeners]) listener(); };
const subscribeFeeds = (listener: () => void) => {
  feedListeners.add(listener);
  return () => { feedListeners.delete(listener); };
};

function useLead(): boolean {
  const [me] = useState(() => ({}));
  useEffect(() => {
    feeds.push(me);
    announce();
    return () => {
      feeds.splice(feeds.indexOf(me), 1);
      announce();
    };
  }, [me]);
  return useSyncExternalStore(subscribeFeeds, () => feeds[0] === me, () => false);
}

function Feed({ look }: { look: Look }) {
  const path = useSyncExternalStore(subscribePath, currentPath, currentPath);
  const place = useMemo(() => workspaceOfPath(path), [path]);
  const here = useWorkspaces(useMemo(() => ({
    hosts: [place?.hostId ?? ""], where: (workspace: PluginWorkspaceSnapshot) => workspace.id === place?.workspaceId,
  }), [place]))[0];
  useEffect(() => () => showStrip(null), []);
  useEffect(() => { if (!here) showStrip(null); }, [here]);
  return here ? <Strip here={here} look={look} /> : null;
}

const ASKERS = { where: asksReader, orderBy: longestWaitFirst };
const urlOf = (kind: "agent" | "workspace", hostId: string, id: string) => `paseo://h/${encodeURIComponent(hostId)}/${kind}/${encodeURIComponent(id)}`;
const atPlace = (hands: readonly Hand[], place: WorkspaceRef | undefined) => hands.filter((hand) => hand.hostId === place?.hostId && hand.workspaceId === place.id);
/** So much of an error fits beside the picture. */
const SHORT = 60;
const CALLS = ["tool", "question", "plan", "mode"] as const;
const callOf = (kind: string | undefined) => CALLS.find((each) => each === kind) ?? "other";
const idsOf = (hands: readonly Hand[]) => hands.filter(works).map((hand) => hand.id);

function Strip({ here, look }: { here: WorkspaceRef; look: Look }) {
  const workspace = useWorkspace(here);
  const now = useMinute();
  const season = useSeason();
  const t = useText();
  const { scene, words: gameWords } = useGame();
  const { t: name } = useTranslation(gameWords);
  const hands = useHands();
  const pictured = look.mode !== "lite";
  const reader = useSyncExternalStore(keptReader.subscribe, keptReader.read, keptReader.read) === "on";
  const mine = useMemo(() => atPlace(hands, here), [hands, here]);
  const working = pictured ? idsOf(mine).slice(0, 8).join(" ") : "";
  const doings = useDoings(here.hostId, working);
  const queued = useQueued(here.hostId, working);
  const { workspaces, stamina } = useFacts(pictured ? [here.hostId] : [])(here.hostId);
  // This workspace's own request comes first, else the one that has waited longest elsewhere.
  const askers = useWorkspaces(ASKERS);
  const asksHere = askers.some((asker) => asker.key === here.key);
  const asker = asksHere ? here : askers[0];
  const request = useRequest(asker, idsOf(atPlace(hands, asker)).join(" "));
  const askingId = asksHere ? request?.agentId : undefined;
  const place = useMemo(() => {
    const crew = mine.map((hand): Hand => {
      const doing = doings.get(hand.id);
      return {
        ...hand, action: doing?.action ?? null, asleep: doing?.asleep ?? false, tasks: doing?.tasks ?? null, failures: doing?.failures ?? 0,
        queued: queued.get(hand.id) ?? 0, stamina: stamina.get(hand.id) ?? null, stage: hand.id === askingId ? "asking" : hand.stage,
      };
    });
    return workspace && placeOf(workspace, crew, now, { facts: workspaces.get(here.id), errands: errandsByPlace(hands).get(placeKey(here.hostId, here.id)) });
  }, [workspace, mine, doings, queued, now, stamina, workspaces, hands, here, askingId]);
  const others = askers.length - Number(asksHere);
  const text = asksHere
    ? [t(`calls.${callOf(request?.kind)}`), others > 0 && t("moreCalls", { count: others })].filter(Boolean).join(" · ")
    : t("callsElsewhere", { count: others });
  const url = asker && (request ? urlOf("agent", asker.hostId, request.agentId) : urlOf("workspace", asker.hostId, asker.id));
  // Who is stuck here says so while nobody asks anything.
  const miner = url ? undefined : place?.workers.find(stuck);
  const trouble = miner && [t("stuck", { count: miner.failures }), oneLine(doings.get(miner.id)?.failure ?? "", SHORT)].filter(Boolean).join(" · ");
  const words = useCallback(async ({ id, of }: Lane): Promise<string | null> => {
    const worker = place?.workers.find((each) => each.id === id);
    if (!worker) return null;
    if (of === "tasks") return worker.tasks && t("tasks", { ...worker.tasks });
    if (of !== "worker") return t(of, { count: worker[of] });
    if (stuck(worker)) return doings.get(id)?.failure ?? null;
    const api = borrowApi(here.hostId);
    const reply = api && await readLastReply(api, id);
    return reply ? replyLine(reply) : null;
  }, [place, doings, here, t]);

  useEffect(() => {
    if (!place) return showStrip(null);
    showStrip({
      key: here.key, scene, place, time: look.time, season, pictured, reader, words,
      call: url ? { text, url, stuck: false } : miner && trouble ? { text: trouble, url: urlOf("agent", here.hostId, miner.id), stuck: true } : null,
      hands: mine.map((hand) => ({ id: hand.id, title: hand.title, url: urlOf("agent", hand.hostId, hand.id) })),
      awaited: awaitedAt(place, mine), pastime: { start: name("pastime"), press: name("press"), stop: t("stopPastime") },
    });
  }, [scene, place, look, season, pictured, reader, text, url, mine, here, miner, trouble, words, name, t]);
  return null;
}

/**
 * Which of a workspace's working agents asks, and what for. Paseo's cached
 * agents do not say, so each is read once, and again when a request comes or goes.
 */
function useRequest(place: WorkspaceRef | undefined, ids: string): { agentId: string; kind: string } | null {
  const [found, setFound] = useState<{ place: string; agentId: string; kind: string } | null>(null);
  const hostId = place?.hostId;
  const key = place?.key;
  useEffect(() => {
    const api = hostId && ids ? borrowApi(hostId) : null;
    if (!api || !key) return;
    let live = true;
    const agents = ids.split(" ").map((id) => api.agents.ref(id));
    const read = async () => {
      const kinds = await Promise.all(agents.map((agent) => agent.refresh().then(() => agent.pendingPermissions?.[0]?.kind, () => undefined)));
      if (!live) return;
      const at = kinds.findIndex(Boolean);
      setFound(at === -1 ? null : { place: key, agentId: agents[at]!.id, kind: kinds[at]! });
    };
    void read();
    const stops = agents.map((agent) => {
      const subscription = agent.timeline.subscribe(({ event }) => {
        if (event.type === "permission_requested" || event.type === "permission_resolved") void read();
      });
      subscription.ready.catch(() => {});
      return subscription;
    });
    return () => {
      live = false;
      for (const stop of stops) stop();
    };
  }, [hostId, key, ids]);
  return found?.place === key ? found : null;
}

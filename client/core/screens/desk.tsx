import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { PaseoApi, PaseoArchiveWarning } from "../world/paseo";
import type { PluginAgentSnapshot, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { useAgent, useAgents, useHosts, useRpc, useWorkspace, useWorkspaces, type AgentRef, type PluginScreenProps, type WorkspaceRef } from "@getpaseo/plugin/client";
import { Icon, Markdown, Modal, ScrollView, useToast } from "@getpaseo/plugin/client/ui";
import { canReadRpc, READ_LIMIT, readRpc } from "../../../shared/read";
import { PACK_STEPS, PLANT, plotHeight, plotRows, plotSpan, plotWidth, type Scene, type Time } from "../game";
import { useGame } from "../look-store";
import { Picture, PlayedOnce } from "../picture/picture";
import type { Raster } from "../picture/raster";
import { lasted, lossText, useText, type T } from "../strings";
import { Plate, PlateButton, useInk, useSeason, Words, type Ink } from "../ui";
import { archiveWorkspace } from "../world/archive";
import { useLastReply } from "../world/last-reply";
import { notePacked } from "../world/estates";
import { waitStep, type Place, type WaitStep } from "../world/place";
import { borrowApi, useAwayHosts, useHands, useMinute, useTime } from "../world/use-world";
import { byPlace, longestWaitFirst, placeKey, placeOf, projectName, readyToReview, workspaceName, type Hand } from "../world/workspaces";

type Agent = PluginAgentSnapshot;
const homeOf = (agent: Agent) => placeKey(agent.hostId, agent.workspaceId);
const unread = (agent: Agent) => agent.requiresAttention;
/** The agent whose reply speaks for a workspace: one still unread, else the last one at work. */
const spokesmanFirst = (a: Agent, b: Agent) => Number(unread(b)) - Number(unread(a)) || Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt);
const SPOKESMEN = { where: (agent: Agent) => !agent.background, orderBy: spokesmanFirst, groupBy: homeOf };
const UNREAD = { where: unread, groupBy: homeOf };

/** An archive Paseo stopped, and what it would have lost. */
interface Stopped { workspace: WorkspaceRef; place: Place; losses: readonly PaseoArchiveWarning[] }
type Shipped = (key: string, place: Place) => void;

/** Everything finished and not looked at yet, the longest wait first. */
export function DeskScreen({ theme, layout, host, navigation }: PluginScreenProps) {
  const time = useTime(theme);
  const ink = useInk(theme);
  const t = useText();
  const { scene } = useGame();
  const now = useMinute();
  const hosts = useHosts();
  const away = useAwayHosts();
  const groups = useWorkspaces(useMemo(() => ({
    where: readyToReview, orderBy: longestWaitFirst, groupBy: (workspace: PluginWorkspaceSnapshot) => String(waitStep(workspace.statusEnteredAt, now)),
  }), [now]));
  const spokesmen = useFirst(useAgents(SPOKESMEN));
  const unreadGroups = useAgents(UNREAD);
  const unreadAt = useMemo(() => new Map(unreadGroups.map((group) => [group.key, group.items])), [unreadGroups]);
  const hands = useHands();
  const crews = useMemo(() => byPlace(hands), [hands]);
  const canRead = useCanRead();
  const [stopped, setStopped] = useState<Stopped | null>(null);
  const [shipment, setShipment] = useState<{ key: string; place: Place } | null>(null);
  const ship = useCallback<Shipped>((key, place) => {
    notePacked(key);
    setShipment({ key, place });
  }, []);
  const shipped = useCallback(() => setShipment(null), []);
  const openWorkspace = navigation?.openWorkspace;
  const open = useCallback((ref: WorkspaceRef) => openWorkspace?.({ workspaceId: ref.id, serverId: ref.hostId }), [openWorkspace]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.page, { padding: layout.compact ? 12 : 24 }]}>
        {groups.length === 0 && <Words ink={ink} color={ink.muted}>{t("nothingToReview")}</Words>}
        {groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Words ink={ink} color={ink.muted}>{`${t(`waits.${Number(group.key) as WaitStep}`)} · ${group.items.length}`}</Words>
            {group.items.map((ref) => {
              const key = placeKey(ref.hostId, ref.id);
              return (
                <Row key={ref.key} place={ref} hands={crews.get(key) ?? NOBODY} compact={layout.compact} now={now} time={time} ink={ink} t={t} scene={scene}
                  hostName={hosts.length > 1 ? hosts.find((each) => each.serverId === ref.hostId)?.label ?? "" : ""}
                  spokesman={spokesmen.get(key) ?? null}
                  // Marking goes through this plugin's server, which reaches its own daemon only.
                  unread={canRead && ref.hostId === host.id ? unreadAt.get(key) ?? null : null}
                  onOpen={away.has(ref.hostId) ? null : open} away={away.has(ref.hostId)} onStopped={setStopped} onShipped={ship} />
              );
            })}
          </View>
        ))}
      </ScrollView>
      {shipment && <Shipment key={shipment.key} place={shipment.place} scene={scene} time={time} onDone={shipped} />}
      {stopped && <LossDialog key={stopped.workspace.key} {...stopped} ink={ink} t={t} onShipped={ship} onClose={() => setStopped(null)} />}
    </View>
  );
}

function useFirst(groups: ReadonlyArray<{ key: string; items: readonly AgentRef[] }>): ReadonlyMap<string, AgentRef> {
  return useMemo(() => new Map(groups.map((group) => [group.key, group.items[0]!])), [groups]);
}

/** Whether this plugin's server can mark agents read. */
function useCanRead(): boolean {
  const ask = useRpc(canReadRpc);
  const [can, setCan] = useState(false);
  useEffect(() => {
    let live = true;
    ask({}).then((answer) => { if (live) setCan(answer.can); }, () => {});
    return () => { live = false; };
  }, [ask]);
  return can;
}

const NOBODY: readonly Hand[] = [];
const Row = memo(function Row({ place: ref, hands, compact, now, time, ink, t, scene, hostName, spokesman, unread: waiting, onOpen, away, onStopped, onShipped }: {
  place: WorkspaceRef; hands: readonly Hand[]; compact: boolean; now: number; time: Time; ink: Ink; t: T; scene: Scene; hostName: string;
  spokesman: AgentRef | null; unread: readonly AgentRef[] | null; onOpen: ((ref: WorkspaceRef) => void) | null; away: boolean; onStopped(stopped: Stopped): void; onShipped: Shipped;
}) {
  const workspace = useWorkspace(ref);
  const markRead = useRpc(readRpc);
  const toast = useToast();
  const [marking, setMarking] = useState(false);
  const [archiving, archive] = useArchive(ref, t);
  const [shown, setShown] = useState(false);
  const place = useMemo(() => workspace && placeOf(workspace, hands, now), [workspace, hands, now]);
  const paint = useCallback((raster: Raster) => { if (place) scene.plant(raster, place, time); }, [scene, place, time]);
  if (!workspace || !place) return null;
  const name = workspaceName(workspace);
  const where = [hostName, projectName(workspace), workspace.branch !== name && workspace.branch].filter(Boolean).join(" · ");
  const diff = workspace.diffStat;
  const read = async () => {
    setMarking(true);
    try {
      const result = await markRead({ agentIds: waiting!.slice(0, READ_LIMIT).map((agent) => agent.id) });
      if (!result.ok) throw new Error(result.error ?? "");
    } catch (error) {
      toast.error(t("readFailed", { reason: reasonOf(error) }));
    } finally {
      setMarking(false);
    }
  };
  // One press archives. Paseo stops an archive that would lose work, and only then is there something to ask.
  const leave = async () => {
    const losses = await archive(false);
    if (losses?.length) onStopped({ workspace: ref, place, losses });
    else if (losses) onShipped(ref.key, place);
  };
  return (
    <Plate ink={ink} style={styles.row}>
      <View style={[styles.line, compact && styles.stacked]}>
        <Pressable accessibilityRole="button" accessibilityLabel={name} aria-expanded={shown} disabled={!spokesman || !onOpen} onPress={() => setShown(!shown)} style={styles.what}>
          <Picture width={PLANT.width} height={PLANT.height} scale={2} moves={false} paint={paint} />
          <View style={styles.words}>
            <Words ink={ink} lines={1}>{name}</Words>
            <Words ink={ink} small color={ink.muted} lines={1}>{where}</Words>
          </View>
          {diff && diff.additions + diff.deletions > 0 && <Words ink={ink} small color={ink.muted}>{`+${diff.additions} −${diff.deletions}`}</Words>}
          <Words ink={ink} small color={ink.muted}>{lasted(workspace.statusEnteredAt, now, t)}</Words>
          <Icon icon={ink.icon(shown ? "ChevronDown" : "ChevronRight")} size={16} color={ink.muted} />
        </Pressable>
        <View style={styles.buttons}>
          <PlateButton ink={ink} label={t("open")} name={name} disabled={!onOpen} onPress={() => onOpen?.(ref)} />
          {waiting && <PlateButton ink={ink} label={t("read")} name={name} disabled={marking} onPress={() => void read()} />}
          <PlateButton ink={ink} label={t("archive")} name={name} disabled={away || archiving} onPress={() => void leave()} />
        </View>
      </View>
      {shown && spokesman && <Reply agent={spokesman} ink={ink} t={t} />}
    </Plate>
  );
});

function Reply({ agent, ink, t }: { agent: AgentRef; ink: Ink; t: T }) {
  const api = useMemo(() => borrowApi(agent.hostId), [agent.hostId]);
  return api ? <ReplyText api={api} agent={agent} ink={ink} t={t} /> : null;
}

/** Prose keeps the reader's own font under the pixel skin (`skin/skin-css.ts`). */
const READING = { dataSet: { gamesReading: "" } } as object;

/** The last reply, read once the row is opened. */
function ReplyText({ api, agent, ink, t }: { api: PaseoApi; agent: AgentRef; ink: Ink; t: T }) {
  const title = useAgent(agent, (snapshot) => snapshot.title) ?? "Agent";
  const updatedAt = useAgent(agent, (snapshot) => snapshot.updatedAt) ?? "";
  const reply = useLastReply(api, agent.id, updatedAt);
  if (reply === undefined) return null;
  return (
    <View style={[styles.reply, { borderTopColor: ink.line }]}>
      <Words ink={ink} small color={ink.muted}>{reply === null ? t("noReply") : t("reply", { name: title })}</Words>
      {reply !== null && <View {...READING}><Markdown>{reply}</Markdown></View>}
    </View>
  );
}

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Archives a workspace on its own host. Answers what the archive would lose, or null after a failure, which it reports. */
function useArchive(ref: WorkspaceRef, t: T) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const archive = async (force: boolean): Promise<readonly PaseoArchiveWarning[] | null> => {
    setBusy(true);
    try {
      const api = borrowApi(ref.hostId);
      if (!api) throw new Error(t("offline"));
      return await archiveWorkspace(api, ref.id, force);
    } catch (error) {
      toast.error(t("archiveFailed", { reason: reasonOf(error) }));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return [busy, archive] as const;
}

/** What was just archived, packed away in a corner where it covers no button. */
function Shipment({ place, scene, time, onDone }: { place: Place; scene: Scene; time: Time; onDone(): void }) {
  const season = useSeason();
  const paint = useCallback((raster: Raster, step: number) => scene.pack(raster, place, step, time, season), [scene, place, time, season]);
  const span = plotSpan(place.workers.length, 3);
  return <View style={styles.shipment}><PlayedOnce width={plotWidth(span)} height={plotHeight(plotRows(place.workers.length, span))} scale={2} steps={PACK_STEPS} paint={paint} onDone={onDone} /></View>;
}

/** Says what a stopped archive would lose, and archives all the same when told to. */
function LossDialog({ workspace: ref, place, losses, ink, t, onShipped, onClose }: Stopped & { ink: Ink; t: T; onShipped: Shipped; onClose(): void }) {
  const workspace = useWorkspace(ref);
  const [busy, archive] = useArchive(ref, t);
  if (!workspace) return null;
  const force = async () => {
    if (!await archive(true)) return;
    onShipped(ref.key, place);
    onClose();
  };
  return (
    <Modal title={t("archiveTitle", { name: workspaceName(workspace) })} open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Modal.Content>
        <Words ink={ink}>{t("archiveWarned")}</Words>
        {losses.map((loss) => <Words key={loss.message} ink={ink} color={ink.danger}>{lossText(loss, t)}</Words>)}
        <View style={styles.answers}>
          <PlateButton ink={ink} label={t("cancel")} onPress={onClose} />
          <PlateButton ink={ink} label={t("archiveAnyway")} danger disabled={busy} onPress={() => void force()} />
        </View>
      </Modal.Content>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, gap: 24, width: "100%", maxWidth: 1040, alignSelf: "center" },
  group: { gap: 10 },
  row: { paddingHorizontal: 12, paddingVertical: 8 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  stacked: { flexDirection: "column", alignItems: "stretch", gap: 8 },
  what: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, minWidth: 0 },
  buttons: { flexDirection: "row", gap: 8 },
  reply: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, gap: 6 },
  shipment: { position: "absolute", left: 24, bottom: 24, pointerEvents: "none" },
  answers: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
});

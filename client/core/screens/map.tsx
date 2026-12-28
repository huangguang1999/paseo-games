import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { useHosts, useWorkspace, useWorkspaces, type PluginHostSummary, type PluginScreenProps, type WorkspaceRef } from "@getpaseo/plugin/client";
import { ScrollView } from "@getpaseo/plugin/client/ui";
import { GROUND_TILE, LINK, PACK_STEPS, PLOT, PLOT_GAP, type Game, type Scene, type Time } from "../game";
import { LEDGER_SCREEN, Yard } from "../daily";
import { useGame, useLook } from "../look-store";
import { pictureUrl } from "../web/clock";
import { Picture, PlayedOnce, scaleFor } from "../picture/picture";
import type { Raster } from "../picture/raster";
import { lasted, useText, type T } from "../strings";
import { Plate, StateIcon, useInk, Words, type Ink } from "../ui";
import { giveUp, holdLeaving, settle, type Estate } from "../world/estates";
import { useFacts, type WorkspaceFacts } from "../world/facts";
import { placeState, type Errands, type Place } from "../world/place";
import { useAwayHosts, useHands, useMinute, useTime } from "../world/use-world";
import { byPlace, comparePlaces, errandsByPlace, onMap, placeKey, placeOf, projectGroup, workspaceName, type Hand } from "../world/workspaces";

/** On a phone two places stand side by side, inside the page's and a project's edges. */
const [PAGE_EDGE, PROJECT_EDGE, FRAME] = [12, 12, 2];
const SCALE = scaleFor(PLOT.width * 2 + PLOT_GAP, (PAGE_EDGE + PROJECT_EDGE + FRAME) * 2);
const TILE = PLOT.width * SCALE;
const GAP = PLOT_GAP * SCALE;
const PLACES = { where: onMap, orderBy: comparePlaces, groupBy: projectGroup };
const STARTED = {
  where: (workspace: PluginWorkspaceSnapshot) => onMap(workspace) && workspace.parentWorkspace !== null,
  groupBy: (workspace: PluginWorkspaceSnapshot) => workspace.parentWorkspace!.key,
};
const NOBODY: readonly Hand[] = [];

const grounds = new Map<string, ViewStyle>();
/** The game's ground under the whole page. Lite keeps the plain page, and other themes their own. */
function groundStyle(game: Game, time: Time): ViewStyle {
  const key = `${game.id} ${time}`;
  let style = grounds.get(key);
  if (!style) {
    const url = pictureUrl(GROUND_TILE, (raster) => game.scene.ground(raster, time));
    style = { backgroundImage: `url(${url})`, backgroundSize: `${GROUND_TILE * SCALE}px ${GROUND_TILE * SCALE}px` } as ViewStyle;
    grounds.set(key, style);
  }
  return style;
}

/** The projects as they stand on the map, and how to say that a leaving place is packed. */
function useEstates(hosts: readonly PluginHostSummary[]): readonly [readonly Estate[], (key: string) => void] {
  const projects = useWorkspaces(PLACES);
  const started = useWorkspaces(STARTED);
  const now = useMemo(() => settle(projects, started), [projects, started]);
  const [map, setMap] = useState({ now, shown: now });
  if (map.now !== now) {
    // Places also go when their host leaves the app; only one that answers can have archived them.
    const answers = (place: WorkspaceRef) => hosts.some((host) => host.serverId === place.hostId && host.status === "online");
    setMap({ now, shown: holdLeaving(map.shown, now, answers) });
  }
  const packed = useCallback((key: string) => setMap((last) => ({ ...last, shown: giveUp(last.shown, key) })), []);
  return [map.shown, packed];
}

/** Every workspace on every host as a place; the places of one project stand together. */
export function MapScreen({ theme, layout, host, navigation, openScreen }: PluginScreenProps) {
  const look = useLook();
  const game = useGame();
  const time = useTime(theme);
  const ink = useInk(theme);
  const t = useText();
  const now = useMinute();
  const hosts = useHosts();
  const away = useAwayHosts();
  const [estates, packed] = useEstates(hosts);
  const factsOf = useFacts(hosts.filter((each) => each.status === "online").map((each) => each.serverId));
  const hands = useHands();
  const crews = useMemo(() => byPlace(hands), [hands]);
  const errands = useMemo(() => errandsByPlace(hands), [hands]);

  const regions = useMemo(() => {
    const byHost = new Map<string, Estate[]>();
    for (const estate of estates) {
      const list = byHost.get(estate.hostId);
      if (list) list.push(estate);
      else byHost.set(estate.hostId, [estate]);
    }
    // This page's own host first, the rest in the reader's order.
    const order = [host.id, ...hosts.map((each) => each.serverId).filter((id) => id !== host.id)];
    return [...byHost].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
  }, [estates, hosts, host.id]);

  const openWorkspace = navigation?.openWorkspace;
  const open = useCallback((ref: WorkspaceRef) => openWorkspace?.({ workspaceId: ref.id, serverId: ref.hostId }), [openWorkspace]);
  const openOwn = useCallback((workspaceId: string) => openWorkspace?.({ workspaceId, serverId: host.id }), [openWorkspace, host.id]);
  const openLedger = useCallback(() => openScreen({ screenId: LEDGER_SCREEN }), [openScreen]);
  const grounded = Platform.OS === "web" && look !== null && look.mode !== "lite";
  const nameOf = (id: string) => hosts.find((each) => each.serverId === id)?.label ?? (id === host.id ? host.label : id);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.page, { padding: layout.compact ? PAGE_EDGE : 24 }, grounded && groundStyle(game, time)]}>
        <Yard ink={ink} time={time} compact={layout.compact} onOpen={openWorkspace ? openOwn : null} onLedger={openLedger} />
        {regions.map(([id, group]) => (
          <View key={id} style={styles.region}>
            {regions.length > 1 && (
              <Plate ink={ink} style={styles.sign}>
                <Words ink={ink} style={styles.strong}>{away.has(id) ? `${nameOf(id)} · ${t("offline")}` : nameOf(id)}</Words>
              </Plate>
            )}
            <View style={styles.projects}>
              {group.map((estate) => (
                <View key={estate.key} style={[styles.project, layout.compact && estate.spots.length === 1 && styles.alone, estate.spots.length > 1 && (grounded ? { borderColor: look.palette.wood, backgroundColor: game.soil } : { borderColor: ink.line })]}>
                  {estate.title ? (
                    <Plate ink={ink} style={styles.sign}><Words ink={ink} small lines={1}>{estate.title}</Words></Plate>
                  ) : null}
                  <View style={styles.places}>
                    {estate.spots.map(({ place, joined, leaving }) => {
                      const key = placeKey(place.hostId, place.id);
                      return (
                        <Plot key={place.key} place={place} joined={joined} hands={crews.get(key) ?? NOBODY} facts={factsOf(id).workspaces.get(place.id)} errands={errands.get(key)}
                          now={now} time={time} ink={ink} t={t} scene={game.scene} onOpen={away.has(id) ? null : open} onPacked={leaving ? packed : null} />
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const Plot = memo(function Plot({ place: ref, joined, hands, facts, errands, now, time, ink, t, scene, onOpen, onPacked }: {
  place: WorkspaceRef; joined: boolean; hands: readonly Hand[]; facts?: WorkspaceFacts; errands?: Errands; now: number; time: Time; ink: Ink; t: T; scene: Scene;
  onOpen: ((ref: WorkspaceRef) => void) | null;
  /** Set once the workspace is archived: the place is packed away and then says so. */
  onPacked: ((key: string) => void) | null;
}) {
  const workspace = useWorkspace(ref);
  // Agents elsewhere change all the time; the picture is painted again only when this place looks different.
  const drawn = workspace ? JSON.stringify(placeOf(workspace, hands, now, { facts, errands })) : null;
  const place = useMemo(() => (drawn === null ? null : JSON.parse(drawn) as Place), [drawn]);
  // An archived workspace takes its agents and its name with it, so the last look at it is kept.
  const last = useRef<{ workspace: PluginWorkspaceSnapshot; place: Place } | null>(null);
  if (!onPacked && workspace && place) last.current = { workspace, place };
  const seen = last.current;
  const away = onOpen === null;
  const shown = seen?.place;
  const paint = useCallback((raster: Raster, tick: number) => { if (shown) scene.plot(raster, shown, tick, time, away); }, [scene, shown, time, away]);
  const pack = useCallback((raster: Raster, step: number) => { if (shown) scene.pack(raster, shown, step, time); }, [scene, shown, time]);
  const packed = useCallback(() => onPacked?.(ref.key), [onPacked, ref.key]);
  const [first, setFirst] = useState(true);
  if (!seen || !shown) return null;
  const state = placeState(seen.workspace.indicator);
  const name = workspaceName(seen.workspace);
  const detail = [t(`states.${state}`), lasted(seen.workspace.statusEnteredAt, now, t)].filter(Boolean).join(" · ");
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} disabled={away || onPacked !== null} onPress={() => onOpen?.(ref)}
      // A row that is full starts another, where no road can lead back from.
      onLayout={(event: LayoutChangeEvent) => setFirst(event.nativeEvent.layout.x < GAP)}
      style={({ pressed }) => [styles.place, pressed && styles.pressed]}>
      {joined && !first && <Road scene={scene} time={time} />}
      {onPacked
        ? <PlayedOnce width={PLOT.width} height={PLOT.height} scale={SCALE} steps={PACK_STEPS} paint={pack} onDone={packed} />
        : <Picture width={PLOT.width} height={PLOT.height} scale={SCALE} moves={!away && scene.moves(shown)} paint={paint} />}
      <Plate ink={ink} style={styles.name}>
        <StateIcon state={state} ink={ink} />
        <View style={styles.words}>
          <Words ink={ink} lines={2}>{name}</Words>
          <Words ink={ink} small color={ink.muted} lines={1}>{detail}</Words>
        </View>
      </Plate>
    </Pressable>
  );
});

function Road({ scene, time }: { scene: Scene; time: Time }) {
  const paint = useCallback((raster: Raster) => scene.link(raster, time), [scene, time]);
  return <View style={styles.road}><Picture width={LINK.width} height={LINK.height} scale={SCALE} moves={false} paint={paint} /></View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, gap: 32 },
  region: { gap: 16 },
  projects: { flexDirection: "row", flexWrap: "wrap", gap: 20, alignItems: "flex-start" },
  project: { padding: PROJECT_EDGE, gap: 10, borderWidth: FRAME, borderColor: "transparent", maxWidth: "100%" },
  /** Without the edges two such projects fit beside each other on a phone. */
  alone: { padding: 0, borderWidth: 0 },
  places: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  road: { position: "absolute", top: 0, left: -GAP },
  place: { width: TILE, gap: 4 },
  pressed: { opacity: 0.7 },
  sign: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, maxWidth: TILE },
  name: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 5 },
  words: { flex: 1, minWidth: 0 },
  strong: { fontWeight: "600" },
});

import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { useHosts, useWorkspace, useWorkspaces, type PluginHostSummary, type PluginScreenProps, type WorkspaceRef } from "@getpaseo/plugin/client";
import { ScrollView } from "@getpaseo/plugin/client/ui";
import { GROUND_TILE, HOME, LINK, PACK_STEPS, PLOT, plotHeight, plotWidth, type Game, type Scene, type Season, type Time } from "../game";
import { LEDGER_SCREEN, Yard } from "../daily";
import { useGame } from "../look-store";
import { seedOf } from "../picture/dice";
import { Picture, PlayedOnce, scaleFor } from "../picture/picture";
import type { Raster } from "../picture/raster";
import { lasted, useText, type T } from "../strings";
import { Plate, StateIcon, useInk, useLookUnder, useSeason, Words, type Ink } from "../ui";
import { pictureUrl } from "../web/clock";
import { setOut } from "../web/device";
import { useDoings } from "../world/activity";
import { giveUp, holdLeaving, landsOf, linesOf, notePacked, settle, takePacked, type Estate } from "../world/estates";
import { useFacts, type WorkspaceFacts } from "../world/facts";
import { placeState, works, type Errands, type Place } from "../world/place";
import { useAwayHosts, useHands, useMinute, useTime } from "../world/use-world";
import { byPlace, comparePlaces, errandsByPlace, onMap, placeKey, placeOf, projectGroup, projectName, workspaceName, type Hand } from "../world/workspaces";

const [LAND_EDGE, FRAME] = [8, 2];
/** On each side of a land's places. */
const EDGE = LAND_EDGE + FRAME;
const LARGEST = 3;
const PLACES = { where: onMap, orderBy: comparePlaces, groupBy: projectGroup };
const STARTED = {
  where: (workspace: PluginWorkspaceSnapshot) => onMap(workspace) && workspace.parentWorkspace !== null,
  groupBy: (workspace: PluginWorkspaceSnapshot) => workspace.parentWorkspace!.key,
};
const NOBODY: readonly Hand[] = [];

const tiles = new Map<string, ViewStyle>();
/** A game's ground, repeated: the grass under the whole page, or the earth of a land. */
function tiled(game: Game, ground: "ground" | "earth", time: Time, season: Season, scale: number): ViewStyle {
  const key = `${game.id} ${ground} ${time} ${season} ${scale}`;
  let style = tiles.get(key);
  if (!style) {
    const url = pictureUrl(GROUND_TILE, (raster) => game.scene[ground](raster, time, season));
    style = { backgroundImage: `url(${url})`, backgroundSize: `${GROUND_TILE * scale}px ${GROUND_TILE * scale}px` } as ViewStyle;
    tiles.set(key, style);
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
  const packed = useCallback((key: string) => {
    notePacked(key);
    setMap((last) => ({ ...last, shown: giveUp(last.shown, key) }));
  }, []);
  return [map.shown, packed];
}

/** Every workspace on every host as a place; the places of one project share one piece of land. */
export function MapScreen({ theme, layout, host, navigation, openScreen }: PluginScreenProps) {
  const look = useLookUnder(theme);
  const game = useGame();
  const time = useTime(theme);
  const season = useSeason();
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
  const [width, setWidth] = useState(0);
  const agentsAt = useAgentsAt(crews);

  const regions = useMemo(() => {
    const byHost = new Map<string, Estate[]>();
    for (const estate of estates) {
      const list = byHost.get(estate.hostId);
      if (list) list.push(estate);
      else byHost.set(estate.hostId, [estate]);
    }
    // This page's own host first, the rest in the reader's order.
    const order = [host.id, ...hosts.map((each) => each.serverId).filter((id) => id !== host.id)];
    return [...byHost].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)).map(([id, group]) => [id, landsOf(group)] as const);
  }, [estates, hosts, host.id]);

  const openWorkspace = navigation?.openWorkspace;
  const open = useCallback((ref: WorkspaceRef) => {
    setOut(ref.key);
    openWorkspace?.({ workspaceId: ref.id, serverId: ref.hostId });
  }, [openWorkspace]);
  const openOwn = useCallback((workspaceId: string) => openWorkspace?.({ workspaceId, serverId: host.id }), [openWorkspace, host.id]);
  const openLedger = useCallback(() => openScreen({ screenId: LEDGER_SCREEN }), [openScreen]);
  const paintHome = useCallback((raster: Raster) => game.scene.home(raster, time, season), [game, time, season]);
  const dug = look !== null && look.mode !== "lite";
  const grounded = Platform.OS === "web" && dug;
  const nameOf = (id: string) => hosts.find((each) => each.serverId === id)?.label ?? (id === host.id ? host.label : id);
  // Two places always stand side by side; on a phone they are drawn smaller for it.
  const scale = scaleFor(plotWidth(2), width - EDGE * 2, LARGEST);
  const per = Math.max(2, Math.floor(((width - EDGE * 2) / scale + PLOT.gap) / (PLOT.width + PLOT.gap)));
  const land = dug && [{ borderColor: look.palette.wood, backgroundColor: game.earth[time] }, grounded && tiled(game, "earth", time, season, scale)];

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.page, { padding: layout.compact ? 12 : 24 }, grounded && tiled(game, "ground", time, season, scale)]}>
        <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)} />
        {width > 0 && <View style={[styles.regions, { width: plotWidth(per) * scale + EDGE * 2 }]}>
          <View style={styles.top}>
            {dug && per > 2 && <Picture width={HOME.width} height={HOME.height} scale={2} moves={false} paint={paintHome} />}
            <View style={styles.yard}><Yard ink={ink} time={time} compact={per === 2} onOpen={openWorkspace ? openOwn : null} onLedger={openLedger} /></View>
          </View>
          {regions.map(([id, lands]) => (
            <View key={id} style={styles.region}>
              {regions.length > 1 && (
                <Plate ink={ink} style={styles.sign}>
                  <Words ink={ink} style={styles.strong}>{away.has(id) ? `${nameOf(id)} · ${t("offline")}` : nameOf(id)}</Words>
                </Plate>
              )}
              {lands.map(({ key, title, spots }) => (
                <View key={key} style={[styles.land, { borderColor: ink.line }, land]}>
                  {title !== "" && <Plate ink={ink} style={[styles.sign, styles.project]}><Words ink={ink} small lines={1}>{title}</Words></Plate>}
                  {linesOf(spots, agentsAt, per).map(({ lots, rows, free }) => (
                    <View key={lots[0]!.spot.place.key} style={[styles.line, { gap: PLOT.gap * scale }]}>
                      {lots.map(({ spot: { place, joined, leaving }, span }, index) => (
                        <Plot key={place.key} place={place} span={span} rows={rows} joined={joined && index > 0} alone={title === ""} hands={crews.get(placeKey(place.hostId, place.id)) ?? NOBODY}
                          facts={factsOf(id).workspaces.get(place.id)} errands={errands.get(placeKey(place.hostId, place.id))}
                          scale={scale} now={now} time={time} season={season} ink={ink} t={t} scene={game.scene} onOpen={away.has(id) ? null : open} onPacked={leaving ? packed : null} />
                      ))}
                      {free > 0 && dug && <Free seed={seedOf(lots[0]!.spot.place.id)} span={free} rows={rows} scale={scale} time={time} season={season} scene={game.scene} />}
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))}
        </View>}
      </ScrollView>
    </View>
  );
}

/** How many agents a place has. An archived workspace takes them with it, so the last count stands while the place is packed. */
function useAgentsAt(crews: ReadonlyMap<string, readonly Hand[]>): (place: WorkspaceRef) => number {
  const last = useRef(new Map<string, number>());
  return useCallback((place) => {
    const key = placeKey(place.hostId, place.id);
    const count = crews.get(key)?.length;
    if (count !== undefined) last.current.set(key, count);
    return count ?? last.current.get(key) ?? 0;
  }, [crews]);
}

const Plot = memo(function Plot({ place: ref, span, rows, joined, alone, hands, facts, errands, scale, now, time, season, ink, t, scene, onOpen, onPacked }: {
  place: WorkspaceRef; span: number; rows: number; joined: boolean; hands: readonly Hand[]; facts?: WorkspaceFacts; errands?: Errands; scale: number; now: number; time: Time; season: Season; ink: Ink; t: T; scene: Scene;
  /** Its project has no other place, and no sign. */
  alone: boolean;
  onOpen: ((ref: WorkspaceRef) => void) | null;
  /** Set once the workspace is archived: the place is packed away and then says so. */
  onPacked: ((key: string) => void) | null;
}) {
  const workspace = useWorkspace(ref);
  // What an agent is at moves its picture, and on a phone none moves.
  const doings = useDoings(ref.hostId, Platform.OS === "web" ? hands.filter(works).map((hand) => hand.id).join(" ") : "");
  const crew = useMemo(() => hands.map((hand) => {
    const doing = doings.get(hand.id);
    return doing ? { ...hand, action: doing.action, asleep: doing.asleep } : hand;
  }), [hands, doings]);
  // Agents elsewhere change all the time; the picture is painted again only when this place looks different.
  const drawn = workspace ? JSON.stringify(placeOf(workspace, crew, now, { facts, errands })) : null;
  const place = useMemo(() => (drawn === null ? null : JSON.parse(drawn) as Place), [drawn]);
  // An archived workspace takes its agents and its name with it, so the last look at it is kept.
  const last = useRef<{ workspace: PluginWorkspaceSnapshot; place: Place } | null>(null);
  if (!onPacked && workspace && place) last.current = { workspace, place };
  const seen = last.current;
  const away = onOpen === null;
  const shown = seen?.place;
  const paint = useCallback((raster: Raster, tick: number) => { if (shown) scene.plot(raster, shown, tick, time, season, away); }, [scene, shown, time, season, away]);
  const pack = useCallback((raster: Raster, step: number) => { if (shown) scene.pack(raster, shown, step, time, season); }, [scene, shown, time, season]);
  const unpack = useCallback((raster: Raster, step: number) => pack(raster, PACK_STEPS - 1 - step), [pack]);
  const packed = useCallback(() => onPacked?.(ref.key), [onPacked, ref.key]);
  const [back, setBack] = useState(() => takePacked(ref.key));
  const unpacked = useCallback(() => setBack(false), []);
  if (!seen || !shown) return null;
  const size = { width: plotWidth(span), height: plotHeight(rows), scale };
  const state = placeState(seen.workspace.indicator);
  const name = workspaceName(seen.workspace);
  const detail = [alone && projectName(seen.workspace), t(`states.${state}`), lasted(seen.workspace.statusEnteredAt, now, t)].filter(Boolean).join(" · ");
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} disabled={away || onPacked !== null} onPress={() => onOpen?.(ref)}
      style={({ pressed }) => [{ width: size.width * scale }, pressed && styles.pressed]}>
      {onPacked ? <PlayedOnce {...size} steps={PACK_STEPS} paint={pack} onDone={packed} />
        : back ? <PlayedOnce {...size} steps={PACK_STEPS} paint={unpack} onDone={unpacked} />
          : <Picture {...size} moves={!away && scene.moves(shown)} paint={paint} />}
      {joined && <Road scene={scene} time={time} scale={scale} top={(size.height - LINK.height) * scale} />}
      <View style={styles.name}>
        <StateIcon state={state} ink={ink} />
        <View style={styles.words}>
          <Words ink={ink} lines={2} style={styles.strong}>{name}</Words>
          <Words ink={ink} small color={ink.muted} lines={1}>{detail}</Words>
        </View>
      </View>
    </Pressable>
  );
});

function Road({ scene, time, scale, top }: { scene: Scene; time: Time; scale: number; top: number }) {
  const paint = useCallback((raster: Raster) => scene.link(raster, time), [scene, time]);
  return <View style={[styles.road, { top, left: -(PLOT.gap + LINK.width) / 2 * scale }]}><Picture width={LINK.width} height={LINK.height} scale={scale} moves={false} paint={paint} /></View>;
}

function Free({ seed, span, rows, scale, scene, time, season }: { seed: number; span: number; rows: number; scale: number; scene: Scene; time: Time; season: Season }) {
  const paint = useCallback((raster: Raster) => scene.free(raster, seed, time, season), [scene, seed, time, season]);
  return <Picture width={plotWidth(span)} height={plotHeight(rows)} scale={scale} moves={false} paint={paint} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1 },
  top: { flexDirection: "row", alignItems: "flex-end", gap: 24 },
  yard: { flex: 1, minWidth: 0 },
  regions: { gap: 24, alignSelf: "center" },
  region: { gap: 20 },
  land: { padding: LAND_EDGE, gap: 6, borderWidth: FRAME },
  line: { flexDirection: "row", alignItems: "flex-start" },
  road: { position: "absolute" },
  pressed: { opacity: 0.7 },
  sign: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, maxWidth: "100%" },
  project: { marginTop: -LAND_EDGE - FRAME - 6 },
  name: { flexDirection: "row", alignItems: "flex-start", gap: 6, paddingTop: 4, paddingRight: 4, paddingBottom: 6 },
  words: { flex: 1, minWidth: 0 },
  strong: { fontWeight: "600" },
});

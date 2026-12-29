import { memo, useCallback, useMemo, useRef, useState, type RefObject } from "react";
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRpc, useTranslation, type PluginScreenProps } from "@getpaseo/plugin/client";
import { ScrollView } from "@getpaseo/plugin/client/ui";
import { archiveRpc, type Archived } from "../../../shared/archive";
import { cabinetHeight, cabinetWidth, floorHeight, HALL, type Game, type Season, type Time } from "../game";
import { useGame } from "../look-store";
import { Picture, scaleFor } from "../picture/picture";
import type { Raster } from "../picture/raster";
import { archivedText, useText, type T } from "../strings";
import { Plate, useInk, useLookUnder, useSeason, Words, type Ink } from "../ui";
import { tiled } from "../web/ground";
import { floorsOf, type Case, type Floor } from "../world/hall";
import { useMinute, useTime } from "../world/use-world";

export const HALL_SCREEN = "hall";
/** At two screen pixels to a dot a place is 44 wide, the least a finger can be sure of. */
const SMALLEST = 2;
const LARGEST = 3;
/** Eight places side by side are worth more than larger dots. */
const NARROWEST = cabinetWidth(8) + 8;
const FRAME = 2;
const MARGIN = 24;
/** How wide the card over a place may be, and the room it needs above that place. */
const CARD = { width: 260, height: 92 } as const;

/** What this host has archived: a cabinet for each project, and in it what each workspace is remembered by. */
export function HallScreen({ theme, layout, host, navigation }: PluginScreenProps) {
  const look = useLookUnder(theme);
  const game = useGame();
  const time = useTime(theme);
  const season = useSeason();
  const ink = useInk(theme);
  const t = useText();
  const now = useMinute();
  const read = useRpc(archiveRpc);
  const { data } = useQuery({ queryKey: ["games", "archive"], queryFn: async () => (await read({})).workspaces, staleTime: 0, refetchInterval: 60_000 });
  const [room, setRoom] = useState(0);
  const scrolled = useRef(0);
  const { compact } = layout;
  const scale = Math.max(SMALLEST, scaleFor(NARROWEST, room, LARGEST));
  const width = Math.floor(room / scale);
  const floors = useMemo(() => (data && width > 0 ? floorsOf(data, width) : []), [data, width]);
  const openWorkspace = navigation?.openWorkspace;
  const open = useCallback((workspaceId: string) => openWorkspace?.({ workspaceId, serverId: host.id }), [openWorkspace, host.id]);
  const dug = look !== null && look.mode !== "lite";
  let top = compact ? 0 : MARGIN;
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <ScrollView style={styles.fill} scrollEventThrottle={16} onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => { scrolled.current = event.nativeEvent.contentOffset.y; }}
        contentContainerStyle={[styles.page, !compact && styles.margin, Platform.OS === "web" && dug && tiled(game, "ground", time, season, LARGEST)]}>
        <View onLayout={(event: LayoutChangeEvent) => setRoom(event.nativeEvent.layout.width - (compact ? 0 : FRAME * 2))} />
        {data?.length === 0 && <Plate ink={ink} style={styles.nothing}><Words ink={ink} color={ink.muted}>{t("nothingArchived")}</Words></Plate>}
        {floors.length > 0 && (
          <View style={[styles.hall, !compact && { borderWidth: FRAME, borderColor: dug ? look.palette.wood : ink.line }]}>
            {floors.map((floor) => {
              const from = top;
              top += floorHeight(floor.shelves) * scale;
              return <HallFloor key={floor.cases[0]!.key} floor={floor} width={width} scale={scale} top={from} scrolled={scrolled} now={now} time={time} season={season} ink={ink} accent={theme.colors.accent} t={t} game={game} onOpen={openWorkspace ? open : null} />;
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const HallFloor = memo(function HallFloor({ floor, width, scale, top, scrolled, now, time, season, ink, accent, t, game, onOpen }: {
  floor: Floor; width: number; scale: number; /** How far down the page it begins. */ top: number; /** How far the page is scrolled. */ scrolled: RefObject<number>;
  now: number; time: Time; season: Season; ink: Ink; accent: string; t: T; game: Game; onOpen: ((workspaceId: string) => void) | null;
}) {
  const { scene } = game;
  const { cases, shelves } = floor;
  const paint = useCallback((raster: Raster) => scene.hall(raster, cases, time, season), [scene, cases, time, season]);
  const [told, setTold] = useState<{ id: string; above: boolean } | null>(null);
  const height = floorHeight(shelves);
  const topOf = (each: Case) => height - HALL.foot - cabinetHeight(each.shelves);
  const spots = cases.flatMap((each) => each.places.map((place, at) => ({
    place, left: (each.x + HALL.side + (at % each.columns) * HALL.cell) * scale, top: (topOf(each) + HALL.top + Math.floor(at / each.columns) * HALL.shelf) * scale,
  })));
  const [wide, high] = [HALL.cell * scale, (HALL.shelf - HALL.top) * scale];
  const over = spots.find(({ place }) => place.id === told?.id);
  return (
    <View style={{ width: width * scale, height: height * scale, zIndex: over ? 1 : 0 }}>
      <Picture width={width} height={height} scale={scale} moves={false} paint={paint} />
      {cases.map((each) => each.project !== "" && (
        <View key={each.key} style={[styles.sign, { left: each.x * scale, width: cabinetWidth(each.columns) * scale, bottom: (HALL.foot + cabinetHeight(each.shelves)) * scale - 4 }]}>
          <Plate ink={ink} style={styles.board}>
            <Words ink={ink} small lines={1} style={styles.project}>{each.project}</Words>
            {each.count !== null && <Words ink={ink} small color={ink.muted}>{each.count}</Words>}
          </Plate>
        </View>
      ))}
      {spots.map(({ place, left, top: down }) => (
        <Pressable key={place.id} accessibilityRole="button" accessibilityLabel={[place.name, place.project].filter(Boolean).join(", ")} disabled={!onOpen} onPress={() => onOpen!(place.id)}
          onHoverIn={() => setTold({ id: place.id, above: top + down - scrolled.current >= CARD.height })} onHoverOut={() => setTold((last) => (last?.id === place.id ? null : last))}
          style={[styles.spot, { left, top: down, width: wide, height: high, borderColor: told?.id === place.id ? accent : "transparent" }]} />
      ))}
      {over && told && <Told place={over.place} middle={over.left + wide / 2} room={width * scale} ink={ink} now={now} t={t} game={game}
        at={told.above ? { bottom: height * scale - over.top + 4 } : { top: over.top + high + 4 }} />}
    </View>
  );
});

/** Says which workspace the pointer rests on, above it or, where that is out of view, below. */
function Told({ place, middle, room, at, ink, now, t, game }: { place: Archived; middle: number; room: number; at: { top: number } | { bottom: number }; ink: Ink; now: number; t: T; game: Game }) {
  const { t: name } = useTranslation(game.words);
  const left = Math.max(4, Math.min(room - CARD.width - 4, middle - CARD.width / 2));
  const lean = middle - left - CARD.width / 2;
  const prize = game.scene.prize(place.agents);
  const count = place.agents.length;
  return (
    <View style={[styles.told, at, { left, alignItems: lean < 0 ? "flex-start" : lean > 0 ? "flex-end" : "center" }]}>
      <Plate ink={ink} style={styles.card}>
        <Words ink={ink} lines={2} style={styles.strong}>{place.name}</Words>
        <Words ink={ink} small color={ink.muted}>{[place.project, archivedText(place.archivedAt, now, t)].filter(Boolean).join(" · ")}</Words>
        <Words ink={ink} small color={ink.muted}>{prize === null ? t("noAgents") : [name(`prizes.${prize}`, { count }), count > 1 && t("agents", { count })].filter(Boolean).join(" · ")}</Words>
      </Plate>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1 },
  margin: { padding: MARGIN },
  hall: { alignSelf: "center" },
  nothing: { alignSelf: "flex-start", margin: 12, paddingHorizontal: 12, paddingVertical: 8 },
  sign: { position: "absolute", alignItems: "center", pointerEvents: "none" },
  board: { flexDirection: "row", gap: 6, maxWidth: "100%", paddingHorizontal: 10, paddingVertical: 2 },
  project: { flexShrink: 1, fontWeight: "600" },
  spot: { position: "absolute", borderWidth: 3 },
  told: { position: "absolute", width: CARD.width, pointerEvents: "none" },
  card: { maxWidth: "100%", paddingHorizontal: 12, paddingVertical: 6 },
  strong: { fontWeight: "600" },
});

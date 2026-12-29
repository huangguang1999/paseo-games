import { memo, useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRpc, useTranslation } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { runsRpc, schedulesRpc, type DailyRun, type DailySchedule } from "../../../shared/daily";
import { NEWS, POT, type Scene, type Time } from "../game";
import { useGame } from "../look-store";
import { seedOf } from "../picture/dice";
import { Picture } from "../picture/picture";
import type { Raster } from "../picture/raster";
import { Plate, PlateButton, Words, type Ink } from "../ui";
import { readSeen, writeSeen } from "../web/seen";
import { useMinute } from "../world/use-world";
import { clockText, growthOf, whenText } from "./schedule";
import { useDailyText, type DailyText } from "./words";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Above the map: a pot for each scheduled task of this host, the news of their last runs, and the ways to each day's ledger and to the hall. */
export function Yard({ ink, time, compact, onOpen, onLedger, onHall }: { ink: Ink; time: Time; compact: boolean; onOpen: ((workspaceId: string) => void) | null; onLedger(): void; onHall(): void }) {
  const { scene, words } = useGame();
  const { t: name } = useTranslation(words);
  const t = useDailyText();
  const now = useMinute();
  const readSchedules = useRpc(schedulesRpc);
  const { data: schedules = [] } = useQuery({ queryKey: ["games", "schedules"], queryFn: async () => (await readSchedules({})).schedules, refetchInterval: MINUTE });
  const news = useNews(schedules.length > 0);
  const { lit } = news;
  const paint = useCallback((raster: Raster, tick: number) => scene.news(raster, lit, tick, time), [scene, lit, time]);
  const pots = schedules.map((schedule) => <Pot key={schedule.id} schedule={schedule} wide={compact} now={now} ink={ink} time={time} scene={scene} t={t} />);
  const television = schedules.length > 0 && (
    <Pressable accessibilityRole="button" accessibilityLabel={name("news")} aria-expanded={news.open} onPress={news.toggle}>
      <Picture width={NEWS.width} height={NEWS.height} scale={2} moves={lit} first paint={paint} />
    </Pressable>
  );
  return (
    <View style={styles.yard}>
      <View style={styles.row}>
        {television}
        {!compact && pots}
        <View style={styles.ways}>
          <PlateButton ink={ink} label={name("ledger")} onPress={onLedger} />
          <PlateButton ink={ink} label={name("hall")} onPress={onHall} />
        </View>
      </View>
      {compact && pots.length > 0 && <View style={styles.pairs}>{pots}</View>}
      {news.open && news.runs && (
        <Plate ink={ink} style={styles.runs}>
          {news.runs.length === 0 && <Words ink={ink} small color={ink.muted}>{t("noRuns")}</Words>}
          {news.runs.map((run) => <Run key={`${run.name} ${run.startedAt}`} run={run} ink={ink} onOpen={onOpen} />)}
        </Plate>
      )}
    </View>
  );
}

/** Runs that ended since the reader last looked; opened again without any, those of the last day. */
function useNews(any: boolean) {
  const read = useRpc(runsRpc);
  const [seen, setSeen] = useState(readSeen);
  const [shown, setShown] = useState<number | null>(null);
  const since = new Date(shown ?? seen).toISOString();
  const { data: runs } = useQuery({ queryKey: ["games", "runs", since], queryFn: async () => (await read({ since })).runs, enabled: any, refetchInterval: MINUTE });
  const open = shown !== null;
  const lit = !open && (runs?.length ?? 0) > 0;
  const toggle = () => {
    const now = Date.now();
    setShown(open ? null : lit ? seen : now - DAY);
    setSeen(now);
    writeSeen(now);
  };
  return { open, lit, runs, toggle };
}

const Pot = memo(function Pot({ schedule, wide, now, ink, time, scene, t }: { schedule: DailySchedule; wide: boolean; now: number; ink: Ink; time: Time; scene: Scene; t: DailyText }) {
  const paused = schedule.status !== "active";
  const paint = useCallback((raster: Raster, tick: number) => scene.pot(raster, { seed: seedOf(schedule.id), paused, grown: growthOf(schedule, now) }, tick, time), [scene, schedule, paused, now, time]);
  return (
    <View style={[styles.pot, wide && styles.half]}>
      <Picture width={POT.width} height={POT.height} scale={2} moves={!paused} first paint={paint} />
      <Plate ink={ink} style={styles.label}>
        <Words ink={ink} small lines={1}>{schedule.name}</Words>
        <Words ink={ink} small color={ink.muted} lines={1}>{whenText(schedule, now, t)}</Words>
      </Plate>
    </View>
  );
});

function Run({ run, ink, onOpen }: { run: DailyRun; ink: Ink; onOpen: ((workspaceId: string) => void) | null }) {
  const { workspaceId } = run;
  const failed = run.status === "failed";
  return (
    <Pressable accessibilityRole="button" disabled={!workspaceId || !onOpen} onPress={() => onOpen!(workspaceId!)} style={styles.run}>
      <Icon icon={ink.icon(failed ? "CircleX" : "CircleCheck")} size={16} color={failed ? ink.danger : ink.muted} />
      <View style={styles.words}>
        <Words ink={ink} lines={1}>{run.name}</Words>
        {run.said !== "" && <Words ink={ink} small color={failed ? ink.danger : ink.muted} lines={2}>{run.said}</Words>}
      </View>
      <Words ink={ink} small color={ink.muted}>{clockText(run.endedAt)}</Words>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  yard: { gap: 12 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 16 },
  ways: { flexDirection: "row", gap: 8 },
  pairs: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  pot: { width: 128, alignItems: "center", gap: 2 },
  half: { width: "48.5%" },
  label: { width: "100%", alignItems: "center", paddingHorizontal: 6, paddingVertical: 2 },
  runs: { width: "100%", maxWidth: 640, paddingHorizontal: 12, paddingVertical: 8, gap: 10 },
  run: { flexDirection: "row", gap: 8 },
  words: { flex: 1, minWidth: 0 },
});

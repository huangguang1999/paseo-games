import { StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRpc, type PluginScreenProps } from "@getpaseo/plugin/client";
import { ScrollView } from "@getpaseo/plugin/client/ui";
import { ledgerRpc, type DayLedger } from "../../../shared/daily";
import { amountText } from "../chat/turn";
import { Plate, useInk, Words, type Ink } from "../ui";
import { useDailyText, type DailyText } from "./words";

export const LEDGER_SCREEN = "ledger";
const DAYS = 14;
const NOTHING: Omit<DayLedger, "date"> = { completed: 0, failed: 0, added: 0, removed: 0, outputTokens: 0, agents: 0, archived: 0, providers: {} };
const turnsOf = (day: Pick<DayLedger, "completed" | "failed">) => day.completed + day.failed;
const linesOf = (day: Pick<DayLedger, "added" | "removed">) => `+${day.added} −${day.removed}`;

/** What each day brought in, on this host. */
export function LedgerScreen({ theme, layout, host }: PluginScreenProps) {
  const ink = useInk(theme);
  const t = useDailyText();
  const read = useRpc(ledgerRpc);
  const { data } = useQuery({ queryKey: ["games", "ledger"], queryFn: () => read({ days: DAYS }), refetchInterval: 60_000 });
  const { compact } = layout;
  if (!data) return <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }} />;
  const { since, days } = data;
  const today = days.find((day) => day.date === data.today) ?? NOTHING;
  const most = Math.max(1, ...days.map(turnsOf));
  const numbers: ReadonlyArray<readonly [string, string | number]> = [
    [t("completedTurns"), today.completed], [t("failedTurns"), today.failed], [t("changedLines"), linesOf(today)],
    [t("outputTokens"), amountText(today.outputTokens)], [t("newAgents"), today.agents], [t("archivedWorkspaces"), today.archived],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.page, { padding: compact ? 12 : 24 }]}>
        <View style={styles.group}>
          <Words ink={ink} color={ink.muted}>{t("today")}</Words>
          <View style={styles.numbers}>
            {numbers.map(([label, value]) => (
              <Plate key={label} ink={ink} style={[styles.number, compact && styles.even]}>
                <Words ink={ink} style={{ fontSize: ink.size * (compact ? 1.5 : 2), lineHeight: ink.size * (compact ? 2 : 2.5) }}>{value}</Words>
                <Words ink={ink} small color={ink.muted} lines={1}>{label}</Words>
              </Plate>
            ))}
          </View>
        </View>
        {days.length > 0 && (
          <Plate ink={ink} style={styles.days}>
            {days.map((day) => <Day key={day.date} day={day} share={turnsOf(day) / most} compact={compact} ink={ink} t={t} />)}
          </Plate>
        )}
        {since && <Words ink={ink} small color={ink.muted}>{t("recordingSince", { date: since, host: host.label })}</Words>}
      </ScrollView>
    </View>
  );
}

/** On a narrow page the lines and the archive count stand below, at either end. */
function Day({ day, share, compact, ink, t }: { day: DayLedger; share: number; compact: boolean; ink: Ink; t: DailyText }) {
  return (
    <View style={styles.day}>
      <Words ink={ink} style={styles.date}>{day.date}</Words>
      <View style={styles.track}><View style={{ height: 8, width: `${Math.round(share * 100)}%`, backgroundColor: ink.muted }} /></View>
      <Words ink={ink} small style={styles.figure}>{t("turns", { count: turnsOf(day) })}</Words>
      <Words ink={ink} small style={compact ? styles.below : styles.lines}>{linesOf(day)}</Words>
      <Words ink={ink} small color={ink.muted} style={styles.figure}>{t("archivedCount", { count: day.archived })}</Words>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, gap: 24, width: "100%", maxWidth: 1040, alignSelf: "center" },
  group: { gap: 10 },
  numbers: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  number: { flexGrow: 1, minWidth: 140, paddingHorizontal: 12, paddingVertical: 8 },
  even: { flexBasis: 140 },
  days: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  day: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12 },
  date: { width: 96 },
  track: { flex: 1, minWidth: 80 },
  figure: { minWidth: 64, textAlign: "right" },
  lines: { minWidth: 110, textAlign: "right" },
  below: { flexGrow: 1, minWidth: 200 },
});

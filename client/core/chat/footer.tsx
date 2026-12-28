import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import type { PluginChatFooterItemProps } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useInk, useLookUnder, Words, type Ink } from "../ui";
import { ACTION_ICONS, actionCounts, amountText, durationText, fileTail, summarizeTurn, type TurnState, type TurnStep, type TurnSummary } from "./turn";
import { useTurn } from "./use-turn";
import { useWords, type Say } from "./words";

/** Under an agent's last turn: its steps while it works, and what it brought in afterwards. */
export function TurnFooter({ agentId, host, theme }: PluginChatFooterItemProps) {
  const look = useLookUnder(theme);
  const ink = useInk(theme);
  const t = useWords();
  const turn = useTurn(host.id, agentId, look !== null);
  const summary = useMemo(() => summarizeTurn(turn.calls), [turn.calls]);
  if (!look || turn.calls.length === 0) return null;
  if (!turn.running) return <Receipt key={turn.id} turn={turn} summary={summary} ink={ink} t={t} />;
  return look.mode === "lite" ? null : <Steps steps={summary.steps} ink={ink} t={t} />;
}

/** The widest a step gets with the space after it: its picture, "×99" and the gap. */
const STEP = 50;

/** The newest steps that fit, the last of them being done now. */
function Steps({ steps, ink, t }: { steps: readonly TurnStep[]; ink: Ink; t: Say }) {
  const [width, setWidth] = useState(0);
  // Nothing before the width is known, one step at the least after that. One step's room goes to the dots.
  const room = Math.floor(width / STEP);
  const shown = width === 0 ? [] : steps.length > room ? steps.slice(-Math.max(1, room - 1)) : steps;
  return (
    <View style={[styles.slip, { backgroundColor: ink.paper, borderColor: ink.line }]}>
      <View accessibilityLabel={t("steps")} style={styles.steps} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && shown.length < steps.length && <Words ink={ink} small color={ink.muted}>…</Words>}
        {shown.map((step, index) => {
          const color = index === shown.length - 1 ? ink.text : ink.muted;
          return (
            <View key={steps.length - shown.length + index} style={styles.step}>
              <Icon icon={ink.icon(ACTION_ICONS[step.action], color)} size={16} color={color} />
              {step.count > 1 && <Words ink={ink} small color={color}>{`×${step.count}`}</Words>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const FILES = 8;

function Receipt({ turn, summary, ink, t }: { turn: TurnState; summary: TurnSummary; ink: Ink; t: Say }) {
  const [open, setOpen] = useState(false);
  const { added, removed, files, steps } = summary;
  const line = [
    added + removed > 0 && `+${added} −${removed}`,
    t("tools", { count: turn.calls.length }),
    durationText(turn.startedAt, turn.endedAt, t),
    turn.outputTokens !== null && t("tokens", { amount: amountText(turn.outputTokens) }),
  ].filter(Boolean).join(" · ");
  return (
    <View style={[styles.slip, { backgroundColor: ink.paper, borderColor: ink.line }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t("receipt")}: ${line}`} aria-expanded={open} onPress={() => setOpen(!open)} style={styles.line}>
        <Words ink={ink} small color={ink.muted} style={styles.words}>{line}</Words>
        <Icon icon={ink.icon(open ? "ChevronDown" : "ChevronRight")} size={16} color={ink.muted} />
      </Pressable>
      {open && (
        <View style={styles.details}>
          <View style={styles.counts}>
            {[...actionCounts(steps)].map(([action, count]) => (
              <View key={action} style={styles.step}>
                <Icon icon={ink.icon(ACTION_ICONS[action])} size={16} color={ink.muted} />
                <Words ink={ink} small color={ink.muted}>{`${t(`actions.${action}`)} ×${count}`}</Words>
              </View>
            ))}
          </View>
          {files.slice(0, FILES).map((path) => <Words key={path} ink={ink} small color={ink.muted} lines={1}>{fileTail(path)}</Words>)}
          {files.length > FILES && <Words ink={ink} small color={ink.muted}>{t("moreFiles", { count: files.length - FILES })}</Words>}
        </View>
      )}
    </View>
  );
}

/**
 * A plugin that draws the replies pulls what is below them up by most of the 20 Paseo leaves over its own turn row.
 * On web it measures, and stops at a slip that comes first. A phone has nothing to measure, so there the slip stands
 * where that row would, clear of the pull.
 */
const ABOVE = Platform.OS === "web" ? 8 : 20;

const styles = StyleSheet.create({
  // As wide as the words above it, with a slip's torn edges; a framed board would compete with the reply.
  slip: { marginTop: ABOVE, marginHorizontal: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderStyle: "dashed" },
  steps: { flexDirection: "row", alignItems: "center", columnGap: 12, overflow: "hidden", minHeight: 20 },
  step: { flexDirection: "row", alignItems: "center", gap: 3 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  words: { flex: 1, minWidth: 0 },
  details: { marginTop: 4, gap: 2 },
  counts: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 2 },
});

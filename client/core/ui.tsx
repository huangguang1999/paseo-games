import { useMemo, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginIcon } from "@getpaseo/plugin/client";
import { Icon, ScrollView } from "@getpaseo/plugin/client/ui";
import type { Look, Season } from "./game";
import { useLook, wornUnder } from "./look-store";
import { drawnIcon } from "./skin/icon-svg";
import { useStore } from "./store";
import { keptSeason, seasonAt } from "./web/device";
import { STATE_ICONS, type PlaceState } from "./world/place";
import { useMinute } from "./world/use-world";

/** Marks a board for the skin's pixel edge (`skin/skin-css.ts`); other themes draw the plain border below. */
const PLATE = { dataSet: { gamesPlate: "" } } as object;

export interface Ink { text: string; muted: string; paper: string; line: string; danger: string; size: number; small: number;
  /** A Lucide icon in the game's drawing. In a browser the style sheet lays it over the icon, so there it stays a name. */
  icon(name: string, color?: string): PluginIcon;
}

const phoneWorn = (theme: PluginTheme) => (Platform.OS === "web" ? null : wornUnder(theme.colors.surface0));

/** The look of what stands under this theme, on a phone too; null for any other theme. */
export function useLookUnder(theme: PluginTheme): Look | null {
  return useLook() ?? phoneWorn(theme)?.look ?? null;
}

/** Phones keep no choice, so there nothing can change it. */
const season = Platform.OS === "web" ? keptSeason : { ...keptSeason, subscribe: () => () => {} };
export function useSeason(): Season {
  useStore(season);
  return seasonAt(new Date(useMinute()));
}

export function useInk(theme: PluginTheme): Ink {
  const look = useLookUnder(theme);
  return useMemo(() => {
    const { colors, fontSize: sizes } = theme;
    const onPhone = phoneWorn(theme);
    return {
      text: colors.foreground, muted: colors.foregroundMuted, line: colors.border, danger: colors.statusDanger,
      paper: look?.palette.paper ?? colors.surface1, size: sizes?.base ?? 14, small: sizes?.sm ?? 12,
      icon: (name, color = colors.foregroundMuted) => (onPhone && drawnIcon(onPhone, name, color)) || name,
    };
  }, [theme, look]);
}

export function StateIcon({ state, ink }: { state: PlaceState; ink: Ink }) {
  return <Icon icon={ink.icon(STATE_ICONS[state])} size={16} color={ink.muted} />;
}

/** A page of the plugin's own, which scrolls as a whole. What stands `over` it stays where it is. */
export function Page({ theme, style, over, children, ...scroll }: { theme: PluginTheme; style?: StyleProp<ViewStyle>; over?: ReactNode; children?: ReactNode } & Pick<ScrollViewProps, "onScroll" | "scrollEventThrottle">) {
  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.surface0 }]}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.page, style]} {...scroll}>{children}</ScrollView>
      {over}
    </View>
  );
}

/** The content of a page that is a column of rows. */
export const columnOf = (compact: boolean): ViewStyle => ({ gap: 24, width: "100%", maxWidth: 1040, alignSelf: "center", padding: compact ? 12 : 24 });

export function Plate({ ink, style, children }: { ink: Ink; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View {...PLATE} style={[styles.plate, { backgroundColor: ink.paper, borderColor: ink.line }, style]}>{children}</View>;
}

export function PlateButton({ ink, label, name, danger = false, disabled = false, onPress }: {
  ink: Ink; label: string; name?: string; danger?: boolean; disabled?: boolean; onPress(): void;
}) {
  return (
    <Pressable {...PLATE} accessibilityRole="button" accessibilityLabel={name ? `${label}: ${name}` : label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.plate, styles.button, { backgroundColor: ink.paper, borderColor: ink.line, opacity: disabled || pressed ? 0.55 : 1 }]}>
      <Words ink={ink} small color={danger ? ink.danger : ink.text}>{label}</Words>
    </Pressable>
  );
}

export function Words({ ink, small = false, color, lines, style, children }: {
  ink: Ink; small?: boolean; color?: string; lines?: number; style?: StyleProp<TextStyle>; children: ReactNode;
}) {
  const size = small ? ink.small : ink.size;
  return <Text numberOfLines={lines} style={[{ color: color ?? ink.text, fontSize: size, lineHeight: Math.round(size * 1.5) }, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1 },
  plate: { borderWidth: 1 },
  button: { paddingHorizontal: 10, minHeight: 28, justifyContent: "center" },
});

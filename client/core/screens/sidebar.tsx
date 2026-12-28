import { View } from "react-native";
import { useTranslation, useWorkspaces, type PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { Herald } from "../chat";
import { useGame } from "../look-store";
import { StripFeed } from "./strip";
import { useInk, Words } from "../ui";
import { readyToReview } from "../world/workspaces";

export const MAP_SCREEN = "map";
export const DESK_SCREEN = "desk";
const READY = { where: readyToReview };

/** The game's two pages in the sidebar. */
export function SidebarEntry({ theme, currentScreen, openScreen }: PluginSidebarItemProps) {
  const { t } = useTranslation(useGame().words);
  const ink = useInk(theme);
  const ready = useWorkspaces(READY).length;
  return (
    <View>
      <StripFeed />
      <Herald />
      <SidebarRow id="map" icon={ink.icon("Map")} label={t("map")} active={currentScreen?.screenId === MAP_SCREEN} onPress={() => openScreen({ screenId: MAP_SCREEN })} />
      <SidebarRow id="desk" icon={ink.icon("ShoppingBasket")} label={t("desk")} active={currentScreen?.screenId === DESK_SCREEN} onPress={() => openScreen({ screenId: DESK_SCREEN })}
        trailing={ready > 0 ? <Words ink={ink} small color={ink.muted}>{ready}</Words> : undefined} />
    </View>
  );
}

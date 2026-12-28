import { createElement } from "react";
import { Platform } from "react-native";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { assetRpc } from "../shared/assets";
import { contributeChat } from "./core/chat";
import { contributeDaily, LEDGER_SCREEN } from "./core/daily";
import { lookOf, themeOf, type Game } from "./core/game";
import { currentGame, setGames, setWorn, subscribeWorn, worn } from "./core/look-store";
import { followPage, setPace } from "./core/web/clock";
import { DeskScreen } from "./core/screens/desk";
import { MapScreen } from "./core/screens/map";
import { SettingsScreen } from "./core/screens/settings";
import { DESK_SCREEN, MAP_SCREEN, SidebarEntry } from "./core/screens/sidebar";
import { installPage } from "./core/web/dress";
import { StripFeed } from "./core/screens/strip";
import { keptMode, keptTime } from "./core/web/device";
import { startStrip } from "./core/web/strip";
import { messages } from "./core/strings";
import { GAMES } from "./games";

/** Adds every game's themes and dresses the page while one of them is picked; the map and the desk are there under any theme. */
export function contributeGames(client: PluginClientContext): () => void {
  setGames(GAMES);
  const stops: Array<() => unknown> = GAMES.map((game) => contributeTheme(client, game));
  stops.push(contributePages(client));
  if (Platform.OS === "web") {
    const keepPace = () => setPace(worn()?.look.mode ?? "standard");
    stops.push(followPage(), startStrip(), subscribeWorn(keepPace));
    keepPace();
    stops.push(client.addSettingsScreen({ id: "look", title: messages.message("settings"), icon: "Palette", Component: () => createElement(SettingsScreen, { client }) }));
  }
  stops.push(installPage({ games: GAMES, loadAsset: (asset) => client.rpc(assetRpc, { asset }), onWorn: setWorn }));
  return () => { for (const stop of stops.reverse()) void stop(); };
}

/**
 * One theme per game. A plugin cannot pick a theme for the reader, but Paseo
 * follows a picked one whose colours change, so the mode and the time are
 * settings. Phones have no page to dress and list the day and the night.
 */
function contributeTheme(client: PluginClientContext, game: Game): () => void {
  if (Platform.OS !== "web") {
    const removes = (["day", "night"] as const).map((time) => client.addTheme(themeOf(lookOf(game, "standard", time), time === "day" ? game.id : `${game.id}-${time}`, game.words.message(`theme.${time}`))));
    return () => { for (const remove of removes) void remove(); };
  }
  const add = () => client.addTheme(themeOf(lookOf(game, keptMode.read(), keptTime.read()), game.id, game.words.message("theme.day")));
  let remove = add();
  const change = () => {
    void remove();
    remove = add();
  };
  const stops = [keptMode.subscribe(change), keptTime.subscribe(change)];
  return () => {
    for (const stop of stops) stop();
    void remove();
  };
}

function contributePages(client: PluginClientContext): () => void {
  const stops: Array<() => unknown> = [
    client.addScreen({ id: MAP_SCREEN, title: () => currentGame().words.message("map"), Component: MapScreen }),
    client.addScreen({ id: DESK_SCREEN, title: () => currentGame().words.message("desk"), Component: DeskScreen }),
    // Keeps the strip fed while the sidebar is closed.
    client.addComposerPillItem({ id: "strip", title: messages.message("strip"), Component: StripFeed }),
    ...contributeChat(client),
    ...contributeDaily(client),
  ];

  // These titles are read once, so another game's words need them registered again.
  let named = currentGame();
  const addEntries = () => {
    const { words } = named;
    return [
      client.addSidebarHeaderItem({ id: "games", title: words.message("map"), Component: SidebarEntry }),
      client.addCommandCenterItem({ id: "open-map", title: words.message("openMap"), icon: "Map", context: "global", keywords: ["map", "game", "地图", "游戏"], onSelect: ({ openScreen }) => openScreen({ screenId: MAP_SCREEN }) }),
      client.addCommandCenterItem({ id: "open-desk", title: words.message("openDesk"), icon: "ShoppingBasket", context: "global", keywords: ["review", "archive", "待查看", "归档"], onSelect: ({ openScreen }) => openScreen({ screenId: DESK_SCREEN }) }),
      client.addCommandCenterItem({ id: "open-ledger", title: words.message("openLedger"), icon: "ScrollText", context: "global", keywords: ["ledger", "daily", "每日", "统计"], onSelect: ({ openScreen }) => openScreen({ screenId: LEDGER_SCREEN }) }),
    ];
  };
  let entries = addEntries();
  const removeEntries = () => { for (const remove of entries) void remove(); };
  stops.push(removeEntries, subscribeWorn(() => {
    if (currentGame() === named) return;
    named = currentGame();
    removeEntries();
    entries = addEntries();
  }));

  return () => { for (const stop of stops.reverse()) void stop(); };
}

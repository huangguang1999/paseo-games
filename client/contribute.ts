import { createElement } from "react";
import { Platform } from "react-native";
import type { PluginClientContext, PluginText } from "@getpaseo/plugin/client";
import { fontRpc } from "../shared/font";
import { contributeChat } from "./core/chat";
import { contributeDaily, LEDGER_SCREEN } from "./core/daily";
import { lookOf, themeOf, type Game } from "./core/game";
import { currentGame, setGames, setWorn, subscribeWorn, worn } from "./core/look-store";
import { followPage, setPace } from "./core/web/clock";
import { startBrands } from "./core/screens/brands";
import { DeskScreen } from "./core/screens/desk";
import { HALL_SCREEN, HallScreen } from "./core/screens/hall";
import { MapScreen } from "./core/screens/map";
import { SettingsScreen } from "./core/screens/settings";
import { DESK_SCREEN, MAP_SCREEN, SidebarEntry } from "./core/screens/sidebar";
import { installPage } from "./core/web/dress";
import { StripFeed } from "./core/screens/strip";
import { keptMode, keptTime, timeAt } from "./core/web/device";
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
    stops.push(followPage(), startStrip(), startBrands(client.paseo), subscribeWorn(keepPace));
    keepPace();
    stops.push(client.addSettingsScreen({ id: "look", title: messages.message("settings"), icon: "Palette", Component: () => createElement(SettingsScreen, { client }) }));
  }
  stops.push(installPage({ games: GAMES, loadFont: () => client.rpc(fontRpc, {}), onWorn: setWorn }));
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
  const now = () => lookOf(game, keptMode.read(), timeAt(new Date()));
  const add = () => client.addTheme(themeOf(look, game.id, game.words.message("theme.day")));
  let look = now();
  let remove = add();
  const change = () => {
    if (now() === look) return;
    look = now();
    void remove();
    remove = add();
  };
  // Nothing tells when the sun has set, nor that the computer slept through it.
  const clock = setInterval(change, 60_000);
  const stops = [() => clearInterval(clock), keptMode.subscribe(change), keptTime.subscribe(change)];
  return () => {
    for (const stop of stops) stop();
    void remove();
  };
}

function contributePages(client: PluginClientContext): () => void {
  const stops: Array<() => unknown> = [
    client.addScreen({ id: MAP_SCREEN, title: () => currentGame().words.message("map"), Component: MapScreen }),
    client.addScreen({ id: DESK_SCREEN, title: () => currentGame().words.message("desk"), Component: DeskScreen }),
    client.addScreen({ id: HALL_SCREEN, title: () => currentGame().words.message("hall"), Component: HallScreen }),
    // Keeps the strip fed while the sidebar is closed.
    client.addComposerPillItem({ id: "strip", title: messages.message("strip"), Component: StripFeed }),
    ...contributeChat(client),
    ...contributeDaily(client),
  ];

  /** A page in the Command Center. As an action it can also be given keys in Settings → Shortcuts; it comes without any, so none of the reader's are taken. */
  const addOpener = (page: string, title: PluginText, icon: string, keywords: readonly string[], screenId: string) => [
    client.addAction({ id: `open.${page}`, title, icon, context: "global", run: ({ openScreen }) => openScreen({ screenId }) }),
    client.addCommandCenterItem({ id: `open-${page}`, action: `open.${page}`, keywords }),
  ];

  // These titles are read once, so another game's words need them registered again.
  let named = currentGame();
  const addEntries = () => {
    const { words } = named;
    return [
      client.addSidebarHeaderItem({ id: "games", title: words.message("map"), Component: SidebarEntry }),
      ...addOpener("map", words.message("openMap"), "Map", ["map", "game", "地图", "游戏"], MAP_SCREEN),
      ...addOpener("desk", words.message("openDesk"), "ShoppingBasket", ["review", "archive", "待查看", "归档"], DESK_SCREEN),
      ...addOpener("ledger", words.message("openLedger"), "ScrollText", ["ledger", "daily", "每日", "统计"], LEDGER_SCREEN),
      ...addOpener("hall", words.message("openHall"), "Archive", ["archived", "history", "已归档", "历史"], HALL_SCREEN),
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

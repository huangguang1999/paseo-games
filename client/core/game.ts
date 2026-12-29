import type { PluginThemeContribution } from "@getpaseo/plugin";
import type { PluginText, PluginTranslations } from "@getpaseo/plugin/client";
import type { Raster } from "./picture/raster";
import type { IconName } from "./skin/icon-art";
import type { Rows } from "./skin/pixel-svg";
import type { Place, Worker } from "./world/place";

/**
 * What a game is. The core knows Paseo: it reads workspaces and agents, dresses
 * the page and lays out the screens. A game only says how things look. Add one
 * by writing a `Game` and listing it in `client/games.ts`.
 */

/** How much the page is dressed: `lite` keeps it quiet and still, `full` moves the most. */
export type Mode = "lite" | "standard" | "full";
export type Time = "day" | "night";
/** Dresses the land and never the page around the reader's text. */
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface Palette {
  /** Panel, and the quieter panel beside it. A look is known by its panel colour, so no two looks may share one. */
  panel: string;
  panelAlt: string;
  /** Raised paper: bubbles, inputs, the selected row. */
  paper: string;
  line: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  hover: string;
  /** Chips, quiet buttons and tracks; then the same pressed or standing out. */
  fill: string;
  fillStrong: string;
  /** Wood: outline, body, light edge, shaded edge. */
  outline: string;
  wood: string;
  woodLight: string;
  woodShade: string;
}

/** One way a game dresses the page. The reader picks the mode and the time in the plugin's settings. */
export interface Look {
  mode: Mode;
  time: Time;
  palette: Palette;
}

/** Drawings that carry a game's own story, so every game brings them; the rest of the icons are shared. */
export type OwnIconName = "running" | "review" | "input" | "failed" | "done" | "worker" | "map" | "desk";
export type AnyIconName = IconName | OwnIconName;
/** A game may also redraw any shared icon. */
export type GameIcons = Readonly<Record<OwnIconName, Rows> & Partial<Record<IconName, Rows>>>;

/** The words a game puts on what it adds to Paseo. States and buttons keep Paseo's own words. */
export type GameWords = {
  /** The game's theme in Settings → Appearance. By night it has a name of its own on phones, which list both. */
  readonly theme: { readonly day: string; readonly night: string };
  readonly map: string;
  readonly desk: string;
  /** What each day brought in. */
  readonly ledger: string;
  /** What brings the results of scheduled tasks. */
  readonly news: string;
  /** Where what was archived is kept. */
  readonly hall: string;
  readonly openMap: string;
  readonly openDesk: string;
  readonly openLedger: string;
  readonly openHall: string;
  /** What agents can leave behind, by the names `Scene.prize` answers with. */
  readonly prizes: Readonly<Record<string, string>>;
  /** What the reader's figure does while the agents work, and the one move it takes. */
  readonly pastime: string;
  readonly press: string;
};

/** Picture sizes, in picture pixels. The core lays out the pages, so every game draws at these. */

/** A place on the map: a square for each of its agents, in rows, with room above for what stands behind them. */
export const PLOT = { width: 68, gap: 4, cell: 16, row: 20, head: 16, foot: 6 } as const;
/** Places with many agents are two or three times as wide, and then grow downwards. */
export function plotSpan(agents: number, most: number): number {
  return Math.min(most, agents > 16 ? 3 : agents > 8 ? 2 : 1);
}
export function plotRows(agents: number, span: number): number {
  return Math.max(1, Math.ceil(agents / Math.floor((plotWidth(span) - 4) / PLOT.cell)));
}
export function plotWidth(span: number): number {
  return span * (PLOT.width + PLOT.gap) - PLOT.gap;
}
export function plotHeight(rows: number): number {
  return PLOT.head + rows * PLOT.row + PLOT.foot;
}

export const STRIP = { width: 214, height: 36 } as const;
/** How many screen pixels one of the strip's takes. */
export const STRIP_SCALE = 2;
/** The strip's right end stays this low: what stands there fits below the header, so the header's buttons may lie over it. */
export const STRIP_LOW_END = 32;
export const PLANT = { width: 20, height: 20 } as const;
export const GROUND_TILE = 48;
/** Where the reader's own things stand, above the places. */
export const HOME = { width: 128, height: 88 } as const;
/** Crosses the gap between two places, and a little of each. */
export const LINK = { width: PLOT.gap + 6, height: plotHeight(1) } as const;
export const POT = { width: 24, height: 28 } as const;
export const NEWS = { width: 28, height: 24 } as const;
/** Covers the new workspace page, whose form lies over the middle; the headers show its top. */
export const BACKDROP = { width: 640, height: 360 } as const;
/** Within so many steps the reader has walked from the strip's right end to where they stand. */
export const WALK_STEPS = 43;
/** How many pictures it takes to pack a place away. */
export const PACK_STEPS = 6;

/**
 * The hall of archived places. On each floor stand cabinets, one or more to a project, and on their shelves
 * a cell for each place. A cabinet has a frame round its shelves, a sign above it and the floor below.
 */
export const HALL = { cell: 22, shelf: 29, side: 4, top: 3, bottom: 2, head: 15, foot: 12 } as const;
export function cabinetWidth(columns: number): number {
  return columns * HALL.cell + HALL.side * 2;
}
export function cabinetHeight(shelves: number): number {
  return HALL.top + shelves * HALL.shelf + HALL.bottom;
}
export function floorHeight(shelves: number): number {
  return HALL.head + cabinetHeight(shelves) + HALL.foot;
}
export interface Cabinet {
  x: number;
  columns: number;
  shelves: number;
  /** The agents of each place in it, from the left and shelf by shelf. */
  cells: ReadonlyArray<readonly string[]>;
}

/** A scheduled task. */
export interface Pot {
  seed: number;
  /** The schedule is paused, or has run for the last time. */
  paused: boolean;
  /** How far it is from its last run to its next, from 0 to 1. */
  grown: number;
}

/** The head of an agent, beside what it says. */
export const PORTRAIT = { width: 14, height: 14 } as const;
/** A stretch of the strip that tells of an agent and opens it: the agent itself, or something of its own. */
export interface Lane { id: string; of: "worker" | "machines" | "tasks" | "queued"; x: number; width: number }
export interface Stretch { x: number; width: number }

/** What the reader's figure does to pass the time, in the strip and in place of the workspace. It takes one move: a press at the right moment. */
export interface Pastime {
  /** Where the figure is meanwhile. */
  readonly figure: Stretch;
  /** Goes on for some seconds; `pressed` if the reader has pressed in them. */
  step(seconds: number, pressed: boolean): void;
  paint(raster: Raster, time: Time, season: Season): void;
}

export interface Scene {
  /** The picture behind the page, on every pixel. */
  backdrop(raster: Raster, time: Time, season: Season): void;
  /** The ground under the whole map, repeated without a seam. */
  ground(raster: Raster, time: Time, season: Season): void;
  /** What stands above the places, on a clear ground. */
  home(raster: Raster, time: Time, season: Season): void;
  /** The ground between the places of one project, repeated without a seam. Names are written on it. */
  earth(raster: Raster, time: Time, season: Season): void;
  /** Ground no place has taken yet, at the end of a row, in a picture as large as the places beside it. */
  free(raster: Raster, seed: number, time: Time, season: Season): void;
  /** One workspace on the map, on a clear ground, in a picture of `plotWidth` and at least the `plotRows` it needs. `away` means its host cannot be reached. */
  plot(raster: Raster, place: Place, tick: number, time: Time, season: Season, away: boolean): void;
  /**
   * The workspace in front, seen from the side, beside its tabs, and the reader in it: `walked` of `WALK_STEPS` steps
   * on the way in, or null for a reader who wants no figure of their own. No agent may be taken for them.
   */
  strip(raster: Raster, place: Place, tick: number, time: Time, season: Season, walked: number | null): void;
  /** Where the reader stands in it; null where there is no room for them. */
  figure(place: Place): Stretch | null;
  /** Begins a pastime. All luck in it comes from the seed. */
  pastime(seed: number): Pastime;
  /** Where each agent is in that picture; with too many, whoever matters most. */
  lanes(place: Place): readonly Lane[];
  portrait(raster: Raster, worker: Worker, time: Time): void;
  /** The way from a place to the one on its right, which an agent of the first one started. */
  link(raster: Raster, time: Time): void;
  /** A place just archived, being packed away; `step` runs from 0 to `PACK_STEPS - 1`, where only what it is packed in is left. */
  pack(raster: Raster, place: Place, step: number, time: Time, season: Season): void;
  /** One floor of the hall, on every pixel, as wide as the page; its cabinets stand on the floor. */
  hall(raster: Raster, cabinets: readonly Cabinet[], time: Time, season: Season): void;
  /** Which of `words.prizes` stands in the hall for a place with these agents; null for one that had none. */
  prize(agents: readonly string[]): string | null;
  pot(raster: Raster, pot: Pot, tick: number, time: Time): void;
  /** What brings the results of last night's scheduled tasks; lit until the reader has looked. */
  news(raster: Raster, lit: boolean, tick: number, time: Time): void;
  /** What one finished workspace has to show, in the list of work to review. */
  plant(raster: Raster, place: Place, time: Time): void;
  /** Whether anything in this place moves; a still picture is painted once. */
  moves(place: Place): boolean;
}

export interface Game {
  id: string;
  looks: readonly Look[];
  words: PluginTranslations<GameWords>;
  icons: GameIcons;
  /** An agent at work: the frames on its mark, and one wave of the line beside it. */
  working: { frames: readonly Rows[]; wave: Rows };
  scene: Scene;
  /** The colour `scene.earth` is painted on, where a page cannot repeat a picture. */
  earth: Readonly<Record<Time, string>>;
}

export function lookOf(game: Game, mode: Mode, time: Time): Look {
  return game.looks.find((look) => look.mode === mode && look.time === time)!;
}

/** A game as a Paseo theme, in one of its looks. */
export function themeOf(look: Look, id: string, name: PluginText): PluginThemeContribution<PluginText> {
  const { palette: c } = look;
  return {
    id,
    name,
    appearance: look.time === "day" ? "light" : "dark",
    colors: {
      background: c.panel,
      foreground: c.text,
      raised: c.paper,
      control: c.panelAlt,
      border: c.line,
      accent: c.accent,
      mutedForeground: c.muted,
      ring: c.accent,
      // Lite tells the sidebar apart by its tone; the others by a frame.
      sidebar: look.mode === "lite" ? c.panelAlt : c.panel,
      sidebarHover: c.hover,
      sidebarSelected: c.paper,
      surface3: c.fill,
      surface4: c.fillStrong,
      foregroundExtraMuted: c.faint,
    },
  };
}

/** A game and the look of it the page wears. */
export interface Worn { game: Game; look: Look }

/** The look whose background the host is painting, or null for any other theme. */
export function wornFor(games: readonly Game[], background: string): Worn | null {
  const value = background.trim().toLowerCase();
  for (const game of games) {
    const look = game.looks.find((each) => each.palette.panel === value);
    if (look) return { game, look };
  }
  return null;
}

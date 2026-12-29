import type { AnyIconName, GameIcons, Time } from "../game";
import { ICON_ART, ICON_PALETTE, MONO_ART, NIGHT_ICON_PALETTE } from "./icon-art";
import { iconImage, type Rows } from "./pixel-svg";

/** Every colour drawing as one game shows it: the shared ones, with the game's own on top. */
export type Drawings = Readonly<Record<AnyIconName, Rows>>;
export const drawingsOf = (icons: GameIcons): Drawings => ({ ...ICON_ART, ...icons });

/** Which Lucide icons each drawing stands for, by Lucide's own class names. */
export const ICON_NAMES: Readonly<Record<AnyIconName, readonly string[]>> = {
  search: ["search", "scan-search", "file-search", "text-search"],
  "zoom-in": ["zoom-in"],
  "zoom-out": ["zoom-out"],
  plus: ["plus", "square-plus"],
  inbox: ["inbox"],
  done: ["star"],
  running: ["droplets"],
  review: ["sprout"],
  input: ["message-square-warning", "message-circle-question-mark"],
  failed: ["bug"],
  archive: ["archive", "database"],
  unarchive: ["archive-restore"],
  folder: ["folder", "folder-git-2", "folder-tree", "folder-search", "folder-kanban", "files"],
  "chest-plus": ["folder-plus"],
  "chest-minus": ["folder-minus"],
  palette: ["palette"],
  gear: ["settings", "bolt"],
  wrench: ["wrench"],
  hammer: ["hammer"],
  cloud: ["cloud"],
  laptop: ["laptop"],
  house: ["house", "server", "hard-drive"],
  calendar: ["calendar-clock", "calendar", "calendar-plus"],
  help: ["circle-question-mark", "book-open", "circle-help", "library-big"],
  heart: ["heart", "heart-pulse"],
  tool: ["pickaxe"],
  edit: ["file-pen", "file-diff", "diff", "git-compare-arrows"],
  bolt: ["zap", "rocket", "flame"],
  shield: ["shield"],
  "shield-check": ["shield-check"],
  "shield-plus": ["shield-plus"],
  "shield-alert": ["shield-alert"],
  "shield-off": ["shield-off", "shield-x"],
  "shield-dots": ["shield-ellipsis"],
  "shield-question": ["shield-question-mark", "shield-question"],
  brain: ["brain", "brain-circuit"],
  copy: ["copy", "clipboard-paste", "clipboard-copy", "clipboard"],
  "copy-plus": ["copy-plus"],
  fork: ["git-branch", "split", "workflow", "network"],
  merge: ["git-merge"],
  stats: ["chart-no-axes-column", "circle-gauge", "gauge", "activity"],
  mic: ["mic", "mic-vocal"],
  send: ["send"],
  refresh: ["rotate-cw", "refresh-cw"],
  "refresh-back": ["rotate-ccw", "refresh-ccw"],
  pencil: ["pencil", "square-pen", "pen-line"],
  quill: ["feather"],
  terminal: ["square-terminal", "terminal"],
  globe: ["globe", "languages"],
  pull: ["git-pull-request"],
  "pull-draft": ["git-pull-request-draft"],
  "pull-closed": ["git-pull-request-closed"],
  external: ["external-link", "app-window", "picture-in-picture-2", "panels-top-left"],
  alert: ["triangle-alert", "octagon-alert"],
  "check-badge": ["circle-check", "circle-check-big"],
  checkbox: ["square-check-big", "square-check"],
  "cross-badge": ["circle-x", "octagon-x", "copy-x", "circle-minus", "square-x"],
  "alert-badge": ["circle-alert"],
  info: ["info"],
  "paper-plus": ["file-plus"],
  paper: ["file-text", "file", "file-symlink", "message-square-text", "list-checks", "list-todo", "file-exclamation-point", "form", "scroll-text", "text-quote", "captions", "file-json", "file-x", "file-output", "clipboard-list", "layout-list", "quote"],
  worker: ["bot", "user-round", "user", "users", "user-round-cog"],
  screen: ["monitor"],
  desktop: ["computer"],
  tower: ["pc-case"],
  crates: ["boxes", "blocks"],
  sheets: ["layers"],
  eye: ["eye"],
  download: ["download", "import", "save"],
  sparkle: ["sparkles", "lightbulb"],
  sliders: ["settings-2", "sliders-horizontal", "arrow-down-wide-narrow"],
  funnel: ["list-filter", "funnel", "funnel-x", "filter"],
  trash: ["trash", "trash-2"],
  "chest-open": ["folder-open"],
  letter: ["message-square", "message-square-plus", "message-square-code", "message-circle", "mail", "messages-square"],
  keys: ["keyboard", "keyboard-off"],
  chain: ["link", "link-2"],
  clock: ["clock", "rotate-ccw-clock", "alarm-clock", "history", "timer"],
  hourglass: ["hourglass"],
  crate: ["package", "package-plus", "container"],
  pin: ["pin"],
  bell: ["bell", "megaphone"],
  lock: ["lock", "key"],
  picture: ["image", "camera", "film", "clapperboard"],
  board: ["square-kanban"],
  map: ["map", "map-pin", "map-pinned"],
  desk: ["gift", "shopping-basket"],
  plug: ["plug", "cable", "puzzle", "waypoints"],
  phone: ["smartphone", "qr-code"],
  tablet: ["tablet"],
  tag: ["tag"],
  chip: ["cpu"],
  clip: ["paperclip"],
  upload: ["upload"],
  scissors: ["scissors"],
  flask: ["flask-conical"],
  microscope: ["microscope"],
  tube: ["test-tube"],
  compass: ["compass"],
  "mic-off": ["mic-off"],
  "eye-off": ["eye-off"],
  "pin-off": ["pin-off"],
  "bell-off": ["bell-off"],
  "chain-off": ["unlink"],
  coin: ["coins", "circle-dollar-sign"],
};

/** One-colour drawings, and the turn each name needs from the drawing's own direction. */
export const MONO_NAMES: Readonly<Record<keyof typeof MONO_ART, Readonly<Record<string, number>>>> = {
  x: { x: 0 },
  check: { check: 0, "check-check": 0 },
  "chevron-down": { "chevron-down": 0, "chevron-left": 90, "chevron-up": 180, "chevron-right": 270 },
  "arrow-up": { "arrow-up": 0, "arrow-right": 90, "arrow-down": 180, "arrow-left": 270 },
  ellipsis: { ellipsis: 0, "ellipsis-vertical": 90, "more-vertical": 90 },
  "panel-left": { "panel-left": 0, "panel-right": 180 },
  undo: { "undo-2": 0, "corner-up-left": 0 },
  play: { play: 0 },
  pause: { pause: 0 },
  stop: { square: 0, "circle-stop": 0 },
  grip: { "grip-vertical": 0 },
  code: { code: 0, "code-xml": 0, braces: 0, "square-slash": 0 },
  list: { list: 0, "list-tree": 0, "list-collapse": 0, "text-align-justify": 0, summary: 0, "align-left": 0, "list-ordered": 0 },
  wrap: { "text-wrap": 0, "wrap-text": 0 },
  maximize: { maximize: 0, "maximize-2": 0 },
  frame: { scan: 0, focus: 0 },
  move: { move: 0 },
  minimize: { minimize: 0, "minimize-2": 0 },
  columns: { "columns-2": 0, "columns-3": 0, "rows-2": 90 },
  "to-line": { "arrow-right-to-line": 0, "arrow-down-to-line": 90, "arrow-left-to-line": 180, "arrow-up-to-line": 270, "log-in": 0, "log-out": 0 },
  diagonal: { "arrow-up-right": 0 },
  swap: { "arrow-right-left": 0, "arrow-left-right": 0, "arrow-down-up": 90, "arrow-up-down": 90, "arrow-down-az": 90, "arrow-up-za": 90, "arrow-up-narrow-wide": 90, "shuffle": 0 },
  circle: { circle: 0, "circle-slash": 0 },
  dashes: { "circle-dashed": 0 },
  "circle-dot": { "circle-dot": 0, "square-dot": 0, "git-commit-horizontal": 0, "locate-fixed": 0, radio: 0 },
  enter: { "corner-down-left": 0, "corner-left-up": 90 },
  wave: { "audio-lines": 0 },
  power: { power: 0 },
  minus: { minus: 0, "square-minus": 0 },
  chevrons: { "chevrons-right": 0, "chevrons-left": 180, "chevrons-up": 270, "chevrons-down": 90 },
  unfold: { "chevrons-up-down": 0, "list-chevrons-up-down": 0, "unfold-vertical": 0, "unfold-horizontal": 90 },
  fold: { "list-chevrons-down-up": 0, "fold-vertical": 0, "fold-horizontal": 90 },
  infinity: { infinity: 0 },
  type: { type: 0, pilcrow: 0, "text-cursor-input": 0, "hash": 0 },
  pointer: { "mouse-pointer-2": 0, "mouse-pointer-click": 0 },
};

/** The grid is 16 wide: a 12 to 15 pixel icon is drawn at 16, and this margin keeps it the room it had. */
export const ROOM = [[12, "-2px"], [13, "-1px -2px -2px -1px"], [14, "-1px"], [15, "0 -1px -1px 0"]] as const;

const select = (names: readonly string[]) => names.map((name) => `svg.lucide-${name}`).join(",");

/**
 * Replaces the host's Lucide icons in CSS alone: no node is touched, so an
 * icon that mounts later is drawn right at once and removing the sheet brings
 * every original back.
 */
export function iconCss(scope: string, time: Time, drawings: Drawings): string {
  const palette = time === "night" ? NIGHT_ICON_PALETTE : ICON_PALETTE;
  const all = [...Object.values(ICON_NAMES).flat(), ...Object.values(MONO_NAMES).flatMap((names) => Object.keys(names))];
  const rules = [
    // Icons without a drawing keep their shape, with square ends and corners.
    `${scope} svg.lucide{shape-rendering:crispEdges;stroke-linecap:butt;stroke-linejoin:miter}`,
    `${scope} :is(${select(all)})>*{display:none}`,
    ...ROOM.map(([size, margin]) =>
      `${scope} :is(${select(all)})[width="${size}"]{width:16px;height:16px;margin:${margin}}`),
  ];
  for (const [art, names] of Object.entries(ICON_NAMES) as [AnyIconName, readonly string[]][]) {
    rules.push(`${scope} :is(${select(names)}){background:${iconImage(drawings[art], palette)} center/contain no-repeat}`);
  }
  for (const [art, names] of Object.entries(MONO_NAMES) as [keyof typeof MONO_ART, Readonly<Record<string, number>>][]) {
    // The stroke holds the state colour (muted, selected, danger); a `var()` there cannot be read by `attr()`.
    rules.push(`${scope} :is(${select(Object.keys(names))}){background:attr(stroke type(<color>),var(--colors-foreground-muted));mask:${iconImage(MONO_ART[art], { k: "#000" })} center/contain no-repeat}`);
    for (const [name, turn] of Object.entries(names)) if (turn) rules.push(`${scope} svg.lucide-${name}{rotate:${turn}deg}`);
  }
  return rules.join("\n");
}

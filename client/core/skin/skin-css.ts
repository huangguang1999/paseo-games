import { PORTRAIT, STRIP, STRIP_SCALE, type AnyIconName, type Worn } from "../game";
import { BRAND_NAMES, brandImage, type BrandName } from "./brand-art";
import { ICON_PALETTE, NIGHT_ICON_PALETTE } from "./icon-art";
import { FILE_TYPES, labelPalette, labelRows, SHEET } from "./file-art";
import { drawingsOf, iconCss } from "./icon-css";
import { FRAME, filmImage, frameImage, iconImage, tileImage } from "./pixel-svg";

/** Set on `<html>` while a look is on; every rule below hangs off it. */
export const LOOK_ATTRIBUTE = "data-games";
/** Beside it in the macOS app, whose window buttons sit on the sidebar's top edge. */
export const MAC_APP_ATTRIBUTE = "data-games-mac";
export const PIXEL_FONT = "Paseo Games Pixel";
/** Filled in by the page: the reader's own interface font, and the scene once it is loaded. */
export const BODY_FONT_VAR = "--games-body-font";
export const SCENE_VAR = "--games-scene";
/** Runs on every tab row that appears, which is how the strip hears of one. */
export const ROW_ANIMATION = "games-tab-row";
/** A longer request in the strip ends in dots rather than push the picture away. */
export const LONGEST_CALL = 300;
/** Both move by `transform` alone, which the browser runs without touching the page's styles or layout. */
const WORK_ANIMATION = "games-work";
const WAVE_ANIMATION = "games-wave";

export const HTML = `html[${LOOK_ATTRIBUTE}]`;
export const id = (name: string) => `[data-testid="${name}"]`;
export const idStart = (name: string) => `[data-testid^="${name}"]`;

// A chat adds elements all the time, and the browser rechecks a `:has()` for every one its argument might
// match. So arguments name only test ids, roles and classes, and the element that has them is a named one too.
const SIDEBAR = `div:has(>${id("sidebar-footer")})`;
const SETTINGS_SIDEBAR = id("settings-sidebar");
const PANE = idStart("workspace-pane-");
const HEADER = id("composer-dock-header");
/** A pane's content: what follows its header and tab strip. */
const PANE_BODY = `${PANE}>div:last-child:not(:first-child)`;
/** The panes of a split share one header, which then stands beside the box that holds them. */
const SPLIT_HEADER = `:not(${PANE})>${HEADER}:has(${id("workspace-header-title")})`;
/** The header of a page beside the sidebar that is no workspace: settings, schedules, the plugins' pages. */
const PAGE_HEADER = `:not(${PANE})>${HEADER}:not(:has(${id("workspace-header-title")}))`;
const EXPLORER = id("workspace-explorer-sidebar");
const SPLIT_PANES = `${HEADER}+div:has(>${id("split-group-child")})`;
const HEADER_HEIGHT = 36;
/** The sheet behind a tab's menu, as large as the window, is a button of that name too; only a tab says whether it is selected. */
const TAB = `button${idStart("workspace-tab-")}[aria-selected]`;
/** Where Paseo lays a state over the corner of a mark: the mark is this box's first child. */
export const MARK_BOX = ">div>div:first-child>div";
const PALETTE_ROW = idStart("command-center-workspace-");
const NEW_PAGE = `div:has(>${id("new-workspace-header")})`;
const NEW_FORM = `${id("new-workspace-header")}+div>div>div:first-child`;
const ROW = `button${idStart("sidebar-workspace-row-")}`;
const ROW_ICON = id("sidebar-project-icon-box");
const SELECTED_ROW = `${idStart("sidebar-workspace-row-")}[aria-selected="true"]`;
/** The state over a pinned row's project icon. Paseo tells these apart by colour and by a label in the reader's language only. */
const ROW_BADGE = id("project-status-badge");
const BADGE_LABELS: ReadonlyArray<{ art: AnyIconName; labels: readonly string[] }> = [
  { art: "review", labels: ["Ready to review", "待查看", "レビュー待ち", "검토 대기", "Para revisar", "À relire", "На проверку", "جاهزة للمراجعة"] },
  { art: "failed", labels: ["Failed", "失败", "失敗", "실패", "Con error", "Échec", "Com falha", "Ошибка", "فشل"] },
  { art: "input", labels: ["Needs input", "需要输入", "入力待ち", "입력 필요", "Necesita datos", "Attend une réponse", "Precisa de resposta", "Ожидает ввода", "تحتاج إدخالاً"] },
];
/** Rows of Paseo's file tree, and files the command center finds. */
const FILE_ICONS = [`${idStart("file-explorer-row-")}:not([data-menu-item])>div>div:first-child>svg:not(.lucide)`, `${id("command-center-file-icon")}>svg`];
/** Paseo's own outlined buttons, which carry no mark but their names. */
const BOARD_BUTTONS = [`${idStart("worktree-setup-callout-")}>button`, idStart("command-center-unarchive-"), id("new-workspace-import-session"), id("schedules-empty-new")];
const BUBBLE = `${id("user-message")}>div>div:first-child`;
/** The colours of a fade at an edge, or under a row's buttons. */
const FADE = ':is([id^="edge-fade-"],[id^="trailing-action-scrim-"])>stop';
const COMPOSER = `${id("message-input-root")}>div>div:first-child>div:first-child`;
const PILL = `${id("composer-track-scroll")} button`;
const HEADER_BUTTONS = [id("plugin-surface-close"), id("workspace-explorer-toggle"), id("workspace-new-tab-button"), id("workspace-split-pane-menu")];
/** Menus, pickers, the command center and dialog cards; a bare dialog role is the host's full-screen layer. */
const FLOATING = ['#overlay-root [id]:has([data-menu-item="true"])', id("combobox-desktop-container"), id("command-center-panel"), '[role="dialog"][aria-modal][tabindex="-1"]'];

/** The game's drawing for each state, on the marks Paseo shows for it, and Better Paseo's task board where that is installed. */
const STATUS_ICONS: ReadonlyArray<{ art: AnyIconName; marks: readonly string[]; quiet?: boolean }> = [
  // The task board's own mark is a legend beside a count; what works right now is drawn by WORKING_MARKS.
  { art: "running", marks: ["status-running"] },
  { art: "clock", marks: ["workspace-status-indicator-waiting", "status-waiting-ring"] },
  { art: "input", marks: ["workspace-status-indicator-needs_input", "status-needs_input"] },
  { art: "review", marks: ["workspace-status-indicator-attention", "status-attention", "status-unread"] },
  { art: "failed", marks: ["workspace-status-indicator-failed", "status-failed"] },
  // Lite leaves finished work the host's quiet dot.
  { art: "done", marks: ["workspace-status-indicator-done", "status-done"], quiet: true },
];

/** Marks of an agent at work: the ring on tabs and sidebar rows, and the loader under a running reply. */
const WORKING = id("status-ring");
const LOADER = id("synced-loader");
const WORKING_MARKS = [WORKING, id("workspace-status-indicator-running"), LOADER];
/** One step of either animation, in milliseconds; a shared beat repaints both at once. */
const BEAT = 160;

/** A two-pixel outline with its corners left out, lit from the top left. */
function pixelEdge(outline: string, light: string, shade: string): string {
  return `box-shadow:0 -2px ${outline},0 2px ${outline},-2px 0 ${outline},2px 0 ${outline},inset 2px 2px ${light},inset -2px -2px ${shade}`;
}

export const brandVar = (brand: BrandName) => `--games-brand-${brand}`;

export function skinCss({ game, look }: Worn): string {
  const { mode, time, palette: c } = look;
  const { frames, wave } = game.working;
  const drawings = drawingsOf(game.icons);
  const night = time === "night";
  const lite = mode === "lite";
  const rules: string[] = [iconCss(HTML, time, drawings)];
  const add = (selectors: string | readonly string[], body: string, root = HTML) => {
    rules.push(`${[selectors].flat().map((selector) => `${root} ${selector}`).join(",")}{${body}}`);
  };

  const icons = night ? NIGHT_ICON_PALETTE : ICON_PALETTE;
  for (const { art, marks, quiet } of STATUS_ICONS) {
    if (lite && quiet) continue;
    add(marks.map(id), `background:${iconImage(drawings[art], icons)} center/16px 16px no-repeat`);
    add(marks.map((mark) => `${id(mark)}>*`), "visibility:hidden");
  }

  // At work: the mark moves, and a wave runs along the tab or beside the row, so a glance finds them.
  const film = filmImage(frames, icons);
  const [long, thick] = [wave[0]!.length, wave.length];
  rules.push(`@keyframes ${WORK_ANIMATION}{to{transform:translateX(-100%)}}`, `@keyframes ${WAVE_ANIMATION}{to{transform:none}}`);
  add(WORKING_MARKS, "position:relative;overflow:clip;overflow-clip-margin:1px");
  // Not `display:none`: the host's ring keeps turning, and without a box of its own it would do so on the main thread, at every frame.
  add(WORKING_MARKS.map((mark) => `${mark}>*`), "visibility:hidden");
  add(WORKING_MARKS.map((mark) => `${mark}::before`), `content:"";position:absolute;left:50%;top:50%;width:${16 * frames.length}px;height:16px;margin:-8px;background:${film} 0 0/100% 100% no-repeat;animation:${WORK_ANIMATION} ${BEAT * frames.length}ms steps(${frames.length}) infinite`);
  add([`${TAB}:has(${WORKING})`, `${ROW}:has(${WORKING})`], "position:relative;overflow:clip");
  add(`${TAB}:has(${WORKING})::after`, `content:"";position:absolute;left:0;right:-${long}px;bottom:0;height:${thick}px;background:${tileImage(wave, icons)} 0 0/${long}px ${thick}px repeat-x;transform:translateX(-${long}px);animation:${WAVE_ANIMATION} ${BEAT * long / 2}ms steps(${long / 2}) infinite`);
  add(`${ROW}:has(${WORKING})::after`, `content:"";position:absolute;left:0;top:0;bottom:-${long}px;width:${thick}px;background:${tileImage(wave, icons, true)} 0 0/${thick}px ${long}px repeat-y;transform:translateY(-${long}px);animation:${WAVE_ANIMATION} ${BEAT * long / 2}ms steps(${long / 2}) infinite`);
  // In a row the mark stands where the project's was; over its corner neither could be read.
  add(`${ROW_ICON}:has(${WORKING})>div:first-child`, "visibility:hidden");
  add(`${ROW_ICON}:has(${WORKING})>${ROW_BADGE}`, "inset:0!important;width:16px!important;height:16px!important;display:flex;align-items:center;justify-content:center");
  // Both give the mark its full 16 pixels, so nothing of the next frame may show beside it.
  add([`${TAB} ${WORKING}`, `${PALETTE_ROW} ${WORKING}`, `${ROW_ICON} ${WORKING}`], "width:16px!important;height:16px!important;overflow-clip-margin:0px");
  rules.push(`@media (prefers-reduced-motion:reduce){${[...WORKING_MARKS.map((mark) => `${HTML} ${mark}::before`), `${HTML} ${TAB}::after`, `${HTML} ${ROW}::after`].join(",")}{animation:none!important}}`);

  // A state takes the place of the mark whose corner Paseo lays it over, on tabs and in the command center.
  const ring = ':is([role="progressbar"],[aria-label="Agent waiting"])';
  // The host's "needs input" badge has no label of its own; it is known by its icon.
  const alert = "svg.lucide-circle-alert";
  const stated = [TAB, PALETTE_ROW].flatMap((place) => [`${place}:has(${ring})`, `${place}:has(${alert})`]);
  // A tab may also wear that icon as its own mark, with nothing laid over it.
  add(stated.map((place) => `${place}${MARK_BOX}>:first-child:not(${alert})`), "visibility:hidden");
  add([TAB, PALETTE_ROW].flatMap((place) => [`${place} ${ring}`, `${place}:has(${alert})${MARK_BOX}>div:last-child`]), "inset:-1px!important;display:flex;align-items:center;justify-content:center");
  add([TAB, PALETTE_ROW].map((place) => `${place} ${ring}>*`), "width:16px!important;height:16px!important");
  add([TAB, PALETTE_ROW].map((place) => `${place}${MARK_BOX}>div ${alert}`), `width:16px!important;height:16px!important;margin:0!important;background:${iconImage(drawings.input, icons)} center/16px 16px no-repeat!important`);
  // Work to look at and work that failed carry a dot there, which only a tab names.
  for (const [bucket, art] of [["attention", "review"], ["failed", "failed"]] as const) {
    const box = `${TAB} [data-status-bucket="${bucket}"]>div:first-child>div`;
    add(box, `width:16px!important;height:16px!important;margin:-1px;background:${iconImage(drawings[art], icons)} center/16px 16px no-repeat`);
    add(`${box}>*`, "visibility:hidden");
  }
  for (const { art, labels } of BADGE_LABELS) {
    const badge = `${ROW_BADGE}:is(${labels.map((label) => `[aria-label="${label}"]`).join(",")})`;
    add(`${ROW_ICON}:has(>${badge})>div:first-child`, "visibility:hidden");
    add(`${ROW_ICON}>${badge}`, `inset:0!important;width:16px!important;height:16px!important;border:0!important;background:${iconImage(drawings[art], icons)} center/16px 16px no-repeat!important`);
    add(`${ROW_ICON}>${badge}>*`, "visibility:hidden");
  }

  // The small marks under a workspace's name stand before words: they start where the name does and keep clear of the words.
  add(`${idStart("sidebar-workspace-row-")} svg.lucide[width="12"]`, "margin:-2px 0");

  // File types: a sheet of paper with the type's label on it, or a drawing of its own.
  add(FILE_ICONS, `--games-sheet:${iconImage(SHEET, icons)};background:var(--games-file,var(--games-sheet)) center/16px 16px no-repeat`);
  add(FILE_ICONS.map((icon) => `${icon}>*`), "visibility:hidden");
  for (const type of Object.values(FILE_TYPES)) {
    const picture = type.art ? iconImage(drawings[type.art], icons) : `${iconImage(labelRows(type.label!), labelPalette(type))} center/16px 16px no-repeat,var(--games-sheet)`;
    add(FILE_ICONS.map((icon) => `${icon}:has(path[d^="${type.path}"])`), `--games-file:${picture}`);
  }

  // Makers' marks, for the rules that `brand-css.ts` writes as providers and agents come and go.
  rules.push(`${HTML}{${BRAND_NAMES.map((brand) => `${brandVar(brand)}:${brandImage(brand, time)}`).join(";")}}`);

  // Corners: square everywhere; lite keeps the smallest rounding.
  add("body *", `border-radius:${lite ? 2 : 0}px!important`);
  add("::selection", `background:${c.accent};color:${c.panel}`);
  // The host mixes these two out of text and background, which turns them grey.
  rules.push(`${HTML}{--colors-surface-hover:${c.hover}!important;--colors-surface-selected:${c.fill}!important}`);

  // The strip on the free end of a pane's tab row, standing on the frame below it.
  const strip = "[data-games-strip]";
  rules.push(`@keyframes ${ROW_ANIMATION}{}`);
  add(id("workspace-tabs-row"), `animation:${ROW_ANIMATION} 1ms`);
  add(strip, "position:relative;flex:1 1 0;min-width:0;align-self:stretch;overflow-x:clip;overflow-y:visible;pointer-events:none");
  add(`${strip}>canvas`, `position:absolute;right:0;bottom:0;width:${STRIP.width * STRIP_SCALE}px;height:${STRIP.height * STRIP_SCALE}px;image-rendering:pixelated`);
  // Away from the row's end the ground slopes off in steps, as it does on the left.
  add(`${strip}[data-aside]>canvas`, `clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 12px) calc(100% - 8px),calc(100% - 12px) calc(100% - 6px),calc(100% - 8px) calc(100% - 6px),calc(100% - 8px) calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) calc(100% - 2px),100% calc(100% - 2px),100% 100%,0 100%)`);
  add(`${strip}>div`, `position:absolute;right:0;bottom:0;width:${STRIP.width * STRIP_SCALE}px;height:32px`);
  add(`${strip}>div>div`, "position:absolute;top:0;bottom:0;pointer-events:auto;cursor:pointer;-webkit-app-region:no-drag");
  // The reader's figure stays in front of the rest of the picture while both can be pressed.
  add(`${strip}>div>button`, "position:absolute;top:0;bottom:0;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer;-webkit-app-region:no-drag");
  add(`${strip}>div>button:first-child`, "z-index:1");
  add(`${strip}>button`, `position:absolute;top:50%;translate:0 -50%;max-width:min(calc(100% - 12px),${LONGEST_CALL}px);height:24px;padding:0 10px;border:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:12px/24px "${PIXEL_FONT}",var(--paseo-ui-font);color:${c.panel};background:${c.accent};box-shadow:0 0 0 1px ${c.outline};cursor:pointer;pointer-events:auto;-webkit-app-region:no-drag`);
  add(`${strip}>button[data-short]`, `width:24px;padding:0;font-size:0;background:${iconImage(drawings.input, icons)} center/16px 16px no-repeat ${c.paper}`);
  add(`${strip}>button[data-stuck]`, `color:${night ? c.text : c.panel};background-color:${c.outline}`);
  add(`${strip}>button[data-stuck][data-short]`, `background:${iconImage(drawings.failed, icons)} center/16px 16px no-repeat ${c.paper}`);
  add(`${strip} [hidden]`, "display:none");
  // The strip reaches up into the header, whose own buttons stay in front.
  add(HEADER, "z-index:1");

  // The scene fills the new workspace page as one picture, whatever the window's size.
  const fade = lite ? `linear-gradient(${c.panel} 22%,color-mix(in srgb,${c.panel} ${night ? 55 : 38}%,transparent)),` : "";
  add(NEW_PAGE, `background:${fade}var(${SCENE_VAR},none) 50% 100%/cover no-repeat ${c.panel}!important`);
  add(id("new-workspace-header"), "background:transparent!important");
  add(`${id("new-workspace-header")} *`, "border-color:transparent!important");

  // Paseo fades text out into the colour it gave the place; where another lies there, the fade takes that one.
  const fades = (place: string, color: string) => add(`${place} ${FADE}`, `stop-color:${color}`);
  fades(BUBBLE, c.paper);
  fades(`${TAB}+div`, lite ? c.hover : c.panelAlt);
  fades(`${TAB}[aria-selected="true"]+div`, c.paper);
  // On a tab it leaves the outline inside the edge uncovered.
  add(`${TAB}+div>div:first-child`, "clip-path:inset(2px 2px 2px 0)");

  if (lite) {
    // The pixel font is for titles; everything else keeps the reader's font.
    add([id("workspace-header-title"), id("sidebar-workspaces-section-header-title"), '[role="heading"]'], `font-family:"${PIXEL_FONT}",var(--paseo-ui-font)!important`);
    add([BUBBLE, `${TAB}[aria-selected="true"]`], `background:${c.paper}!important;box-shadow:inset 0 0 0 1px ${c.line}`);
    add(`${NEW_FORM}::before`, `content:"";position:absolute;inset:-20px -8px -16px;z-index:-1;background:${c.panel};box-shadow:0 0 0 1px ${c.line}`);
    return rules.join("\n");
  }

  const frame = mode === "full" ? FRAME.border * 2 : FRAME.border;
  const wood = (top = frame) => `border:${frame}px solid transparent;border-top-width:${top}px;border-image:${frameImage(c)} ${FRAME.border}/${top}px ${frame}px ${frame}px/0 round`;
  const edge = pixelEdge(c.outline, `color-mix(in srgb,#fff ${night ? 14 : 45}%,transparent)`, `color-mix(in srgb,${c.wood} 40%,transparent)`);

  rules.push(`${HTML}{--paseo-ui-font:"${PIXEL_FONT}",var(${BODY_FONT_VAR},system-ui)!important}`);
  // The host's font rule covers its two roots only; a dialog hangs beside them.
  add('[role="dialog"] *:not([data-pmono],[data-pmono] *,[role="math"],[role="math"] *,.katex,.katex *)', "font-family:var(--paseo-ui-font)");
  // Reading and writing stay in the reader's own font.
  add([id("agent-chat-scroll"), "[data-games-reading]", `${id("message-input-root")} textarea`, `${id("message-input-root")} [contenteditable]`], `--paseo-ui-font:var(${BODY_FONT_VAR},system-ui)!important`);

  add([SIDEBAR, SETTINGS_SIDEBAR], wood());
  add([SIDEBAR, SETTINGS_SIDEBAR], wood(FRAME.border), `html[${MAC_APP_ATTRIBUTE}]`);
  add([PANE_BODY, `${EXPLORER}>div:last-child`, `${PAGE_HEADER}+div`], `${wood()};background:${c.panel}`);
  const sky = (place: string) => `background:var(${SCENE_VAR},none) ${place} no-repeat ${c.panelAlt}!important`;
  add([HEADER, `${HEADER} *`, id("workspace-tabs-row")], "border-color:transparent!important");
  add([HEADER, id("workspace-tabs-row")], "background:transparent!important");
  // The sky shows behind a pane's header and tabs, and as one picture behind all panes of a split.
  add(PANE, sky("50% 0/cover"));
  add(`${HEADER}+div ${PANE}`, "background:transparent!important");
  add([SPLIT_HEADER, PAGE_HEADER], sky("0 0/100% auto"));
  add(EXPLORER, sky("50% 0/cover"));
  add(`${EXPLORER}>div:first-child>div`, "background:transparent!important");
  add(SPLIT_PANES, sky(`0 -${HEADER_HEIGHT}px/100% auto`));
  // Text on the sky is outlined, as a game draws it; buttons get a board of their own.
  const halo = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([x, y]) => `${x}px ${y}px 0 ${c.panel}`).join(",");
  add([id("workspace-header-title"), id("workspace-header-subtitle"), `${PAGE_HEADER} [data-testid$="-title"]`], `overflow:visible!important;color:${c.text}!important;text-shadow:${halo}`);
  add(HEADER_BUTTONS, `background:${c.panel};${edge}`);
  add(`${HEADER} button:not(${id("workspace-header-menu-trigger")},${HEADER_BUTTONS.join(",")})`, `background:${c.panel};box-shadow:0 0 0 1px ${c.outline}`);
  add(TAB, `background:${c.panelAlt}!important;${edge}`);
  add(`${TAB}[aria-selected="true"]`, `background:${c.paper}!important`);
  add([SELECTED_ROW, ...BOARD_BUTTONS], edge);
  add(BOARD_BUTTONS, "border-color:transparent!important");

  add([BUBBLE, COMPOSER], `background:${c.paper}!important;border-color:transparent!important;${edge}`);
  // The pills' row clips what stands outside it.
  add(PILL, `background:${c.paper}!important;border-color:transparent!important;box-shadow:inset 0 0 0 1px ${c.outline}`);
  add([...FLOATING, "[data-games-plate]"], edge);
  add("[data-games-plate]", "border-color:transparent!important");

  // What the people of the strip say, in a box below it.
  const speech = "[data-games-speech]";
  add(speech, `position:fixed;z-index:1000;display:flex;gap:12px;align-items:center;max-width:360px;padding:10px 14px 10px 10px;background:${c.paper};color:${c.text};font:12px/20px "${PIXEL_FONT}",var(--paseo-ui-font);pointer-events:none;${edge}`);
  add(`${speech}>canvas`, `flex:none;width:${PORTRAIT.width * 4}px;height:${PORTRAIT.height * 4}px;image-rendering:pixelated;box-shadow:0 0 0 2px ${c.outline}`);
  add(`${speech}>div`, "min-width:0;overflow-wrap:anywhere");
  add(`${speech} strong`, `display:block;font-weight:400;color:${c.accent}`);
  add(`${speech} p`, "margin:2px 0 0");
  add(`${speech} [hidden]`, "display:none");
  add(`${NEW_FORM}::before`, `content:"";position:absolute;inset:-34px -22px -30px;z-index:-1;background:${c.panel};${wood()}`);
  return rules.join("\n");
}

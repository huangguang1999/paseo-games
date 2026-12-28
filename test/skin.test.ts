import { findSvgIconProblem } from "@getpaseo/plugin";
import { describe, expect, it } from "vitest";
import { ACTION_ICONS } from "../client/core/chat/turn";
import type { Worn } from "../client/core/game";
import { FILE_TYPES, labelPalette, labelRows, SHEET } from "../client/core/skin/file-art";
import { ICON_ART, ICON_PALETTE, MONO_ART, NIGHT_ICON_PALETTE } from "../client/core/skin/icon-art";
import { drawingsOf, ICON_NAMES, iconCss, MONO_NAMES } from "../client/core/skin/icon-css";
import { drawnIcon } from "../client/core/skin/icon-svg";
import { ROW_ANIMATION, skinCss } from "../client/core/skin/skin-css";
import { STATE_ICONS } from "../client/core/world/place";
import { GAMES } from "../client/games";
import { contrast } from "./helpers";

const WORN: readonly Worn[] = GAMES.flatMap((game) => game.looks.map((look) => ({ game, look })));

describe("pixel icons", () => {
  const drawings = [...Object.entries(ICON_ART), ...Object.entries(MONO_ART)] as Array<[string, readonly string[]]>;

  it.each(drawings)("%s fits the grid in known colours", (_name, rows) => {
    expect(rows.length).toBeLessThanOrEqual(16);
    for (const row of rows) {
      expect(row).toHaveLength(16);
      for (const letter of row) if (letter !== ".") expect(ICON_PALETTE).toHaveProperty(letter);
    }
  });

  it("gives each Lucide name one drawing, and each drawing a name", () => {
    const names = [...Object.values(ICON_NAMES).flat(), ...Object.values(MONO_NAMES).flatMap((turns) => Object.keys(turns))];
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
    for (const { icons } of GAMES) expect(Object.keys(ICON_NAMES).sort()).toEqual(Object.keys(drawingsOf(icons)).sort());
    expect(Object.keys(MONO_NAMES).sort()).toEqual(Object.keys(MONO_ART).sort());
    expect(Object.keys(NIGHT_ICON_PALETTE).sort()).toEqual(Object.keys(ICON_PALETTE).sort());
  });

  it.each([
    ["a picture's buttons", ["zoom-in", "zoom-out", "scan", "external-link", "x"]],
    ["permission modes", ["shield", "shield-check", "shield-plus", "shield-alert", "shield-off", "shield-ellipsis", "shield-question-mark"]],
    ["file actions", ["folder-open", "folder-plus", "folder-minus", "folder-tree", "file-plus", "file-text", "copy", "copy-plus", "trash"]],
    ["pull requests", ["git-pull-request", "git-pull-request-draft", "git-pull-request-closed", "git-merge"]],
    ["devices", ["smartphone", "tablet", "monitor", "laptop", "computer", "pc-case", "server"]],
    ["tab actions", ["rotate-cw", "rotate-ccw", "focus", "move", "copy", "files", "git-branch", "git-compare-arrows", "git-pull-request"]],
    ["marks to choose from", ["hammer", "wrench", "settings", "flask-conical", "microscope", "test-tube", "boxes", "layers", "package", "feather", "pencil"]],
    ["the archive", ["archive", "archive-restore"]],
  ])("tells %s apart", (_place, names) => {
    const drawn = new Map([
      ...Object.entries(ICON_NAMES).flatMap(([art, all]) => all.map((name) => [name, art] as const)),
      ...Object.entries(MONO_NAMES).flatMap(([art, all]) => Object.entries(all).map(([name, turn]) => [name, `${art} ${turn}`] as const)),
    ]);
    for (const name of names) expect(drawn.has(name), name).toBe(true);
    expect(new Set(names.map((name) => drawn.get(name))).size).toBe(names.length);
  });
});

describe("icons on phones", () => {
  const own = ["Map", "ShoppingBasket", "ChevronDown", "ChevronRight", "CircleX", "CircleCheck", ...Object.values(STATE_ICONS), ...Object.values(ACTION_ICONS)];

  it.each(WORN.map((worn) => [`${worn.game.id}, ${worn.look.mode}, ${worn.look.time}`, worn] as const))("draws every icon of the plugin's own pages, as Paseo takes it: %s", (_name, worn) => {
    for (const name of own) {
      const drawn = drawnIcon(worn, name, "#123456");
      expect(drawn, name).not.toBeNull();
      expect(findSvgIconProblem(drawn!.svg), name).toBeNull();
      expect(drawn!.svg).toContain("<path");
    }
    expect(drawnIcon(worn, "Map", "#123456")).toBe(drawnIcon(worn, "Map", "#123456"));
  });

  it.each([["steps", ACTION_ICONS], ["states", STATE_ICONS]])("tells a workspace's %s apart", (_what, icons) => {
    const drawn = Object.values(icons).map((name) => drawnIcon(WORN[0]!, name, "#123456")!.svg);
    expect(new Set(drawn).size).toBe(drawn.length);
  });

  it("turns one drawing for each direction, in the colour asked for", () => {
    const [down, right] = ["ChevronDown", "ChevronRight"].map((name) => drawnIcon(WORN[0]!, name, "#123456")!.svg);
    expect(down).toContain("fill='#123456'");
    expect(right).toContain("rotate(270 8 8)");
    expect(drawnIcon(WORN[0]!, "NoSuchIcon", "#123456")).toBeNull();
  });
});

describe("file types", () => {
  const types = Object.entries(FILE_TYPES);

  it("tells every type by an outline no other begins with", () => {
    const paths = types.map(([, type]) => type.path);
    for (const path of paths) expect(paths.filter((other) => other.startsWith(path))).toEqual([path]);
  });

  it.each(types)("%s has a drawing, or a readable label on the sheet", (_name, type) => {
    if (type.art) return expect(ICON_ART).toHaveProperty(type.art);
    const palette = labelPalette(type);
    const rows = labelRows(type.label!);
    expect(rows).toHaveLength(16);
    for (const row of rows) expect(row).toMatch(/^[.bo]{16}$/);
    expect(rows.join("")).toContain("o");
    expect(contrast(palette.b!, palette.o!)).toBeGreaterThanOrEqual(4);
  });

  it("ends each label where the sheet ends", () => {
    const right = Math.max(...SHEET.map((row) => row.replace(/\.+$/, "").length));
    for (const [, { label }] of types) if (label) expect(Math.max(...labelRows(label).map((row) => row.replace(/\.+$/, "").length))).toBeGreaterThanOrEqual(right);
  });

  it("reaches the page in every look, over the host's own drawing", () => {
    for (const worn of WORN) for (const [, type] of types) expect(skinCss(worn)).toContain(`path[d^="${type.path}"]`);
  });
});

describe("the skin's style sheet", () => {
  it("dresses tabs alone, not the sheet behind a tab's menu, which shares their name and covers the window", () => {
    for (const worn of WORN) expect(skinCss(worn).match(/\[data-testid\^="workspace-tab-"\](?!\[aria-selected)/g)).toBeNull();
  });

  it.each(WORN.map((worn) => [`${worn.game.id}, ${worn.look.mode}, ${worn.look.time}`, skinCss(worn)] as const))("%s touches nothing unless the page wears it", (_name, css) => {
    // An animation moves nothing until a rule names it, and this one is empty: it only announces tab rows.
    // The other two move what an agent at work shows; readers who ask for less motion get the still picture.
    const rules = css.split("\n").filter((rule) => rule !== `@keyframes ${ROW_ANIMATION}{}` && !/^@keyframes games-(work|wave)\{to\{transform:[^{}]+\}\}$/.test(rule))
      .map((rule) => rule.replace(/^@media \(prefers-reduced-motion:reduce\)\{(.*)\}$/, "$1"));
    for (const rule of rules) expect(rule).toMatch(/^html\[data-games(-mac)?\][ {]/);
    expect(css.split("{")).toHaveLength(css.split("}").length);
    expect(css).not.toMatch(/undefined|NaN|\[object/);
  });

  it("can be read on the calls beside the strip, by day and by night", () => {
    for (const worn of WORN) for (const kind of ["", "[data-stuck]"]) {
      const said = skinCss(worn).split("\n").filter((rule) => ["", kind].some((of) => rule.includes(`[data-games-strip]>button${of}{`))).join("");
      const last = (property: string) => [...said.matchAll(new RegExp(`[;{]${property}:(#[0-9a-f]{6})`, "g"))].at(-1)![1]!;
      expect(contrast(last("color"), last("background(?:-color)?")), `${worn.look.mode} ${worn.look.time} ${kind}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("draws wood for standard and full, and none for lite", () => {
    for (const worn of WORN) expect(skinCss(worn).includes("border-image")).toBe(worn.look.mode !== "lite");
  });

  it("asks :has() only for named elements, so a streaming chat rechecks nothing", () => {
    for (const worn of WORN) {
      const css = skinCss(worn);
      const asked = css.split(":has(").slice(1).map((rest) => {
        let depth = 1;
        let end = 0;
        for (; depth > 0; end += 1) depth += rest[end] === "(" ? 1 : rest[end] === ")" ? -1 : 0;
        return rest.slice(0, end - 1);
      });
      expect(asked.length).toBeGreaterThan(0);
      for (const argument of asked) for (const part of argument.replace(/"[^"]*"/g, "").split(/[\s>+~,]+/).filter(Boolean)) expect(part).toMatch(/[[.#]/);
    }
  });

  it("moves the marks of an agent at work by transform alone, and stands still on request", () => {
    for (const worn of WORN) {
      const css = skinCss(worn);
      const moved = css.split("\n").filter((rule) => /animation:games-(work|wave)/.test(rule));
      expect(moved.length).toBe(3);
      for (const name of ["games-work", "games-wave"]) expect(css).toMatch(new RegExp(`@keyframes ${name}\\{to\\{transform:[^;{}]+\\}\\}`));
      const still = css.split("\n").filter((rule) => rule.startsWith("@media (prefers-reduced-motion:reduce)")).join("");
      expect(still).toContain("animation:none!important");
      for (const mark of ["status-ring", "synced-loader", "workspace-tab-", "sidebar-workspace-row-"]) expect(still).toContain(mark);
    }
  });

  it("knows a pinned row's state in every language Paseo speaks, each word once", () => {
    const words = [...skinCss(WORN[0]!).matchAll(/project-status-badge"\]:is\(([^)]*)\)\{inset/g)].map((rule) => [...rule[1]!.matchAll(/aria-label="([^"]+)"/g)].map((label) => label[1]));
    expect(words).toHaveLength(3);
    expect(words.flat().filter((word, at, all) => all.indexOf(word) !== at)).toEqual([]);
  });

  it("fades text out into the colour that lies there", () => {
    for (const worn of WORN) {
      const rules = skinCss(worn).split("\n");
      const { paper, hover, panelAlt } = worn.look.palette;
      const painted = (place: string) => rules.find((rule) => rule.includes(`${place} :is([id^="edge-fade-"]`))?.match(/stop-color:([^;}]+)/)?.[1];
      expect(painted('"user-message"]>div>div:first-child')).toBe(paper);
      expect(painted('[aria-selected="true"]+div')).toBe(paper);
      expect(painted('button[data-testid^="workspace-tab-"][aria-selected]+div')).toBe(worn.look.mode === "lite" ? hover : panelAlt);
    }
  });

  it("dresses every pane, whatever its id", () => {
    for (const worn of WORN) expect(skinCss(worn)).not.toContain('"workspace-pane-main"');
  });

  it("fills the new workspace page with one picture", () => {
    for (const worn of WORN) expect(skinCss(worn)).toContain("50% 100%/cover no-repeat");
  });

  it("scopes icon rules too", () => {
    expect(iconCss("html[x]", "day", drawingsOf(WORN[0]!.game.icons)).split("\n").every((rule) => rule.startsWith("html[x] "))).toBe(true);
  });
});

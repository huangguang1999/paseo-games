// @vitest-environment happy-dom
import * as fc from "fast-check";
import { createElement, useLayoutEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cabinetWidth, HALL, STRIP, STRIP_LOW_END, STRIP_SCALE, type Scene } from "../client/core/game";
import { Picture, scaleFor } from "../client/core/picture/picture";
import type { Raster } from "../client/core/picture/raster";
import { Brands, startBrands } from "../client/core/screens/brands";
import { HallScreen } from "../client/core/screens/hall";
import { playPicture, setPace } from "../client/core/web/clock";
import { createSpeech } from "../client/core/web/speech";
import { showStrip, startStrip, type StripInfo } from "../client/core/web/strip";
import { setGames } from "../client/core/look-store";
import { GAMES } from "../client/games";
import type { Archived } from "../shared/archive";
import { archivedRunsRpc, scheduleRunsRpc } from "../shared/runs";
import { always, always10 } from "./arbitrary";
import { aPlace, aWorker } from "./helpers";

/** What went wrong on the page before, in a page with sizes of our own: nothing here lays anything out. */

const shown = vi.hoisted(() => ({ ratio: 1, archived: [] as unknown[], agents: [] as unknown[] }));
vi.mock("react-native", async () => {
  const { createElement: element, useLayoutEffect: laid } = await import("react");
  const flat = (style: unknown): object => (Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : typeof style === "function" ? flat(style({ pressed: false })) : style || {}) as object;
  const Box = ({ style, onLayout, onHoverIn, accessibilityLabel, children }: Record<string, any>) => {
    laid(() => { onLayout?.({ nativeEvent: { layout: { width: innerWidth } } }); }, []);
    return element("div", { "data-style": JSON.stringify(flat(style)), "aria-label": accessibilityLabel, onClick: onHoverIn }, children);
  };
  return { Platform: { OS: "web" }, PixelRatio: { get: () => shown.ratio }, StyleSheet: { create: (styles: object) => styles }, View: Box, Pressable: Box, Text: Box };
});
vi.mock("@getpaseo/plugin/client", () => ({ defineTranslations: (words: unknown) => words, openExternalUrl: vi.fn(), useRpc: () => vi.fn(), useTranslation: () => ({ t: (key: string) => key }), useHosts: () => [], useAgents: () => shown.agents, getPaseoClient: vi.fn() }));
vi.mock("@getpaseo/plugin/client/ui", async () => {
  const { createElement: element } = await import("react");
  return { Icon: () => null, ScrollView: ({ onScroll, children }: Record<string, any>) => element("section", { onClick: ({ target, detail }: any) => { if (target.tagName === "SECTION") onScroll({ nativeEvent: { contentOffset: { y: detail } } }); } }, children) };
});
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: shown.archived }) }));

/** What each canvas shows. It is wiped when it is given a size, also the one it has. */
const drawn = new WeakMap<object, string>();
const sizes = new WeakMap<Element, () => { left: number; right: number; top: number; bottom: number }>();
let resized = () => {};
let looked: (entries: ReadonlyArray<{ target: Element; isIntersecting: boolean }>) => void = () => {};
beforeEach(() => {
  setGames(GAMES);
  setPace("standard");
  vi.stubGlobal("ImageData", function image(this: object, data: Uint8ClampedArray) { return { data }; });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", function observer(this: object, look: typeof looked) { looked = look; return { observe() {}, unobserve() {} }; });
  vi.stubGlobal("ResizeObserver", function observer(this: object, settle: () => void) { resized = settle; return { observe() {}, disconnect() {} }; });
  const set = HTMLCanvasElement.prototype.setAttribute;
  vi.spyOn(HTMLCanvasElement.prototype, "setAttribute").mockImplementation(function wiping(this: HTMLCanvasElement, name: string, value: string) { if (name === "width" || name === "height") drawn.delete(this); set.call(this, name, value); });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function context(this: HTMLCanvasElement) { return { putImageData: ({ data }: ImageData) => { drawn.set(this, data.slice(0, 4).join()); } }; } as never);
  const boxOf = (of: Element) => { const box = sizes.get(of)?.() ?? { left: 0, right: 0, top: 0, bottom: 0 }; return { ...box, width: box.right - box.left, height: box.bottom - box.top } as DOMRect; };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function box(this: Element) { return boxOf(this); });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get(this: Element) { return boxOf(this).width; } });
  HTMLElement.prototype.checkVisibility = () => true;
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

const settled = () => new Promise((done) => { setTimeout(done, 0); });

describe("a picture on the page", () => {
  it("is never empty when the page is shown, however its size, paint and motion change", () => always(
    fc.array(fc.record({ width: fc.integer({ min: 1, max: 3 }), height: fc.integer({ min: 1, max: 3 }), color: fc.constantFrom("#010101", "#020202"), moves: fc.boolean() }), { minLength: 1, maxLength: 6 }), async (pictures) => {
      const paints = new Map(["#010101", "#020202"].map((color) => [color, (raster: Raster) => raster.rect(0, 0, 9, 9, color)]));
      const seen: Array<string | undefined> = [];
      // A parent's layout effect runs after its children's, and before the browser shows the page.
      const Page = ({ color, ...size }: (typeof pictures)[number]) => {
        useLayoutEffect(() => { seen.push(drawn.get(document.querySelector("canvas")!)); });
        return createElement(Picture, { ...size, scale: 1, paint: paints.get(color)! });
      };
      document.body.innerHTML = "<main></main>";
      const root = createRoot(document.querySelector("main")!);
      for (const each of pictures) {
        root.render(createElement(Page, each));
        await settled();
      }
      root.unmount();
      expect(seen).toEqual(pictures.map(({ color }) => `${Array(3).fill(Number(color.slice(1, 3))).join()},255`));
    },
  ), 20_000);

  it("moves only while it is in view", () => {
    vi.useFakeTimers();
    const pictures = [0, 1].map(() => ({ canvas: document.createElement("canvas"), paint: vi.fn() }));
    const stops = pictures.map(({ canvas, paint }) => playPicture(canvas, paint, true));
    const painted = (seen: readonly boolean[]) => {
      looked(pictures.map(({ canvas }, at) => ({ target: canvas, isIntersecting: seen[at]! })));
      for (const { paint } of pictures) paint.mockClear();
      vi.advanceTimersByTime(1000);
      return pictures.map(({ paint }) => paint.mock.calls.length > 0);
    };
    for (const seen of [[true, false], [false, false], [true, true], [false, true]]) expect(painted(seen)).toEqual(seen);
    for (const stop of stops) stop();
    expect(painted([true, true])).toEqual([false, false]);
  });

  it("is as large as its room allows, in whole pixels of the screen", () => always(fc.integer({ min: 1, max: 600 }), fc.integer({ min: 1, max: 3000 }), fc.constantFrom(1, 1.5, 2, 3), (width, room, ratio) => {
    shown.ratio = ratio;
    const scale = scaleFor(width, room, 3);
    if (scale < 3) expect(scale * ratio).toBeCloseTo(Math.round(scale * ratio));
    if (scale * ratio > 1.001) expect(width * scale).toBeLessThanOrEqual(room + 0.001);
    if (scale < 3) expect(width * (scale + 1 / ratio)).toBeGreaterThan(room);
  }));
});

describe("the strip beside the tabs", () => {
  /** A tab row whose free end is so wide, below a header whose buttons begin so far from its right end. */
  const [WINDOW, TOP] = [1600, 100];
  const page = { free: 0, buttons: 0 };
  function build() {
    document.body.innerHTML = `<div data-testid="composer-dock-header"><div><b></b><i></i></div></div><div data-testid="workspace-tabs-row"><div><div data-testid="workspace-tabs-scroll"></div></div></div>`;
    const at = (selector: string, box: () => { left: number; right: number; top: number; bottom: number }) => sizes.set(document.querySelector(selector)!, box);
    at("[data-testid=composer-dock-header]", () => ({ left: 0, right: WINDOW, top: 0, bottom: TOP }));
    at("i", () => ({ left: WINDOW - page.buttons, right: WINDOW, top: 0, bottom: TOP }));
    at("[data-testid=workspace-tabs-row]", () => ({ left: 0, right: WINDOW, top: TOP, bottom: TOP + 36 }));
    at("[data-testid=workspace-tabs-row]>div", () => ({ left: 0, right: WINDOW, top: TOP, bottom: TOP + 36 }));
  }
  const paints = vi.fn();
  const scene: Scene = { ...GAMES[0]!.scene, pastime: (seed) => ({ ...GAMES[0]!.scene.pastime(seed), paint: paints }) };
  const info = (fields: Partial<StripInfo> = {}): StripInfo => ({
    key: "a", scene, place: aPlace({ workers: [aWorker("w")] }), time: "day", season: "summer", pictured: true, reader: true, call: null, hands: [], words: async () => null,
    awaited: { asks: false, working: [] }, pastime: { start: "", press: "", stop: "" }, ...fields,
  });
  const strip = () => document.querySelector<HTMLElement>("[data-games-strip]");
  const start = () => {
    const stop = startStrip();
    showStrip(info());
    if (strip()) sizes.set(strip()!, () => ({ left: WINDOW - page.free, right: WINDOW, top: TOP - 36, bottom: TOP + 36 }));
    resized();
    return stop;
  };
  const wide = STRIP.width * STRIP_SCALE;

  it("shows a whole picture or none, and lets the header's buttons cover its low end alone while there is room", () => always(fc.nat(1200), fc.nat(500), (free, buttons) => {
    Object.assign(page, { free, buttons });
    build();
    const stop = start();
    const canvas = strip()!.querySelector("canvas")!;
    const aside = parseInt(canvas.style.right, 10);
    expect(canvas.hidden).toBe(free < wide);
    if (!canvas.hidden) {
      expect(wide + aside).toBeLessThanOrEqual(free);
      const covered = buttons - aside - STRIP_LOW_END * STRIP_SCALE;
      if (covered > 0) expect(free).toBeLessThan(wide + buttons - STRIP_LOW_END * STRIP_SCALE + 6);
    }
    stop();
  }));

  it("goes on with a pastime only while it can be seen, and drops it when something calls the reader", () => {
    const event = fc.oneof(
      fc.record({ kind: fc.constant("width" as const), free: fc.constantFrom(0, 100, wide - 1, wide, 900) }), fc.record({ kind: fc.constant("rows" as const), there: fc.boolean() }),
      fc.record({ kind: fc.constant("info" as const), next: fc.constantFrom(null, info(), info({ key: "b" }), info({ pictured: false }), info({ reader: false }), info({ awaited: { asks: true, working: [] } })) }),
      fc.record({ kind: fc.constant("figure" as const) }),
    );
    return always10(fc.array(event, { maxLength: 12 }), (events) => {
      vi.useFakeTimers();
      Object.assign(page, { free: 900, buttons: 0 });
      build();
      const stop = start();
      const [root, row] = [strip()!, document.querySelector("[data-testid=workspace-tabs-row]")!];
      const [figure, press] = root.querySelectorAll<HTMLElement>(":scope>div:last-child>button") as unknown as [HTMLElement, HTMLElement];
      let last: StripInfo | null = info();
      try {
        for (const each of events) {
          if (each.kind === "width") page.free = each.free;
          if (each.kind === "rows") { if (each.there) document.body.append(row); else row.remove(); }
          if (each.kind === "info") showStrip(each.next);
          else if (each.kind === "figure") { if (root.isConnected && !figure.parentElement!.hidden) figure.click(); } else resized();
          paints.mockClear();
          vi.advanceTimersByTime(100);
          const seen = root.isConnected && !root.querySelector("canvas")!.hidden;
          if (paints.mock.calls.length > 0) expect(seen && !press.hidden).toBe(true);
          if (each.kind !== "info") continue;
          const { next } = each;
          if (!next?.pictured || !next.reader || next.key !== last?.key || (next.awaited.asks && !last.awaited.asks)) expect(paints).not.toHaveBeenCalled();
          last = next;
        }
      } finally {
        stop();
      }
      paints.mockClear();
      vi.advanceTimersByTime(100);
      expect(paints).not.toHaveBeenCalled();
      vi.useRealTimers();
    });
  });

  it("speaks in a box that stays in the window, wherever the speaker stands", () => always(fc.nat(1500), fc.integer({ min: 1, max: 200 }), fc.integer({ min: 40, max: 320 }), fc.integer({ min: 360, max: 1600 }), async (left, width, box, window) => {
    vi.stubGlobal("innerWidth", window);
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, value: box });
    const spot = document.createElement("div");
    document.body.append(spot);
    sizes.set(spot, () => ({ left: Math.min(left, window - width), right: Math.min(left, window - width) + width, top: 0, bottom: 30 }));
    const speech = createSpeech();
    await speech.say(spot, { name: "", portrait() {}, words: async () => "" });
    const at = parseInt(document.querySelector<HTMLElement>("[data-games-speech]")!.style.left, 10);
    expect(at).toBeGreaterThanOrEqual(8);
    expect(at + box).toBeLessThanOrEqual(window - 8);
    speech.hush();
    spot.remove();
  }));
});

describe("whose marks the page shows", () => {
  it("knows an agent after it is archived, and asks about schedules only while there are any to see", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let schedules = { tasks: [["s1", "kimi"]], reminders: [["s2", "a1"], ["s3", "stranger"]] };
    const rpc = vi.fn(async (contract: unknown) => (contract === archivedRunsRpc ? { runs: [["old", "kimi"], ["other", "claude"]] } : schedules));
    const stop = startBrands({
      rpc,
      paseo: {
        providers: { subscribe: () => () => {}, snapshot: async () => ({ entries: [{ provider: "kimi", source: "custom", extends: "claude", models: [] }] }) },
        config: { get: async () => ({ config: { agentProfiles: [{ id: "p1", provider: "kimi" }] } }) },
        observeEvents: () => ({ subscribe() {}, release: async () => {} }),
      },
    } as never);
    const places = () => [...document.head.querySelectorAll("style")].map((style) => style.textContent).join("");
    const root = createRoot(document.body.appendChild(document.createElement("main")));
    const show = async (...agents: ReadonlyArray<readonly [string, string]>) => {
      shown.agents = agents.map((run) => ({ key: JSON.stringify(run) }));
      root.render(createElement(Brands));
      await settled();
    };
    await show();
    for (const name of ['"old"', '"schedule-row-s1"', '"model-profile-row-p1"']) expect(places()).toContain(name);
    expect(places()).not.toMatch(/"other"|schedule-row-s[23]/);
    await show(["a1", "kimi"]);
    expect(places()).toContain('"schedule-row-s2"');
    await show();
    expect(places()).toContain('"a1"');

    const asked = () => rpc.mock.calls.filter(([contract]) => contract === scheduleRunsRpc).length;
    vi.advanceTimersByTime(60_000);
    expect(asked()).toBe(1);
    schedules = { tasks: [["s4", "kimi"]], reminders: [] };
    document.querySelector("main")!.insertAdjacentHTML("afterend", '<p data-testid="schedule-row-s4"></p>');
    vi.advanceTimersByTime(5000);
    await settled();
    expect(asked()).toBe(2);
    expect(places()).toContain('"schedule-row-s4"');
    expect(places()).not.toContain("schedule-row-s1");

    root.unmount();
    stop();
    vi.advanceTimersByTime(60_000);
    expect(asked()).toBe(2);
    expect(places()).toBe("");
  });
});

describe("the hall's page", () => {
  const styleOf = (element: Element): Record<string, number> => JSON.parse(element.getAttribute("data-style")!) as Record<string, number>;
  let root: Root | null = null;
  afterEach(() => root?.unmount());

  it("gives every place a square large enough for a finger, and tells of it within the window", () => always(
    fc.array(fc.integer({ min: 1, max: 30 }), { minLength: 1, maxLength: 5 }), fc.integer({ min: 320, max: 1500 }), fc.constantFrom(1, 2, 3), fc.nat(1000), fc.nat(1000), async (projects, window, ratio, pick, down) => {
      vi.stubGlobal("innerWidth", window);
      shown.ratio = ratio;
      shown.archived = projects.flatMap((count, project) => Array.from({ length: count }, (_, at): Archived => ({ id: `${project} ${at}`, name: `${project} ${at}`, projectId: `${project}`, project: "", archivedAt: "2026-12-01T00:00:00Z", agents: [] })));
      document.body.innerHTML = "<main></main>";
      root = createRoot(document.querySelector("main")!);
      root.render(createElement(HallScreen, { theme: { colors: { surface0: "#ffffff" } }, layout: { compact: true }, host: { id: "h" }, navigation: { openWorkspace() {} } } as never));
      await settled();
      const spots = [...document.querySelectorAll("[aria-label]")];
      expect(spots).toHaveLength(shown.archived.length);
      for (const { width, height, left } of spots.map(styleOf)) {
        expect(Math.min(width!, height!)).toBeGreaterThanOrEqual(HALL.cell * 2);
        expect(left! + width!).toBeLessThanOrEqual(window);
      }
      const spot = spots[pick % spots.length]!;
      const floors = [...spot.parentElement!.parentElement!.children];
      const top = floors.slice(0, floors.indexOf(spot.parentElement!)).reduce((sum, floor) => sum + styleOf(floor).height!, 0) + styleOf(spot).top!;
      // The reader has scrolled, and sees this place at least.
      const scrolled = Math.min(down, top);
      document.querySelector("section")!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: scrolled }));
      (spot as HTMLElement).click();
      await settled();
      const card = [...spot.parentElement!.querySelectorAll(":scope>[data-style]")].map(styleOf).find(({ width, left }) => width === 260 && left !== undefined)!;
      expect(card.left).toBeGreaterThanOrEqual(0);
      expect(card.left! + 260).toBeLessThanOrEqual(window);
      const [HIGHEST, floor] = [88, styleOf(spot.parentElement!)];
      if (card.bottom === undefined) expect(card.top).toBeGreaterThan(styleOf(spot).top!);
      else expect(top - styleOf(spot).top! + floor.height! - card.bottom - HIGHEST - scrolled).toBeGreaterThanOrEqual(0);
      root.unmount();
      root = null;
    },
  ), 30_000);

  it("has room for at least eight side by side on any phone", () => expect((cabinetWidth(8) + 8) * 2).toBeLessThanOrEqual(393));
});

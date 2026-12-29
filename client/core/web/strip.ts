import { openExternalUrl } from "@getpaseo/plugin/client";
import { STRIP, STRIP_LOW_END, STRIP_SCALE, WALK_STEPS, type Lane, type Pastime, type Scene, type Season, type Stretch, type Time } from "../game";
import { calm, FIRST_TICK, playLive, playOnce, playPicture, stands } from "./clock";
import { arrivedAt } from "./device";
import { createSpeech } from "./speech";
import { LONGEST_CALL, ROW_ANIMATION } from "../skin/skin-css";
import type { Raster } from "../picture/raster";
import type { Readable } from "../store";
import type { Place } from "../world/place";
import { callsReader, type Awaited } from "../world/workspaces";

/**
 * The strip: a picture of the workspace in front on the free end of its tab
 * row, with what its agents ask. Paseo offers plugins no place there,
 * so this file finds the row and hangs one element behind the tabs, inside the
 * box that already stretches to the row's end. Nothing of Paseo's is changed.
 */

/** What wants the reader: something an agent asks, or one that is stuck. */
export interface StripCall { text: string; url: string; stuck: boolean }
export interface StripInfo {
  /** Which workspace it is. */
  key: string;
  scene: Scene;
  place: Place;
  time: Time;
  season: Season;
  /** Lite shows only what is asked. */
  pictured: boolean;
  /** The reader has a figure of their own in it. */
  reader: boolean;
  call: StripCall | null;
  hands: ReadonlyArray<{ id: string; title: string; url: string }>;
  /** What a stretch of the picture says to the pointer. */
  words(lane: Lane): Promise<string | null>;
  awaited: Awaited;
  /** What the reader's figure does when clicked, the one move that takes, and how it ends. */
  pastime: { start: string; press: string; stop: string };
}

const ROW = '[data-testid="workspace-tabs-row"]';
const TABS = '[data-testid="workspace-tabs-scroll"]';
const HEADER = '[data-testid="composer-dock-header"]';
const WIDTH = STRIP.width * STRIP_SCALE;
/** How long a step of the reader takes, at which everything else goes on at about its own pace. */
const WALK = { step: 66, rest: 66 };
const STEPS_PER_TICK = 3;
/** Between the request and what stands beside it. */
const GAP = 6;

/** The page the window is on. */
export const path: Readable<string> = {
  read: () => location.pathname,
  subscribe(listener) {
    const pages = (globalThis as { navigation?: EventTarget }).navigation;
    pages?.addEventListener("currententrychange", listener);
    addEventListener("popstate", listener);
    return () => {
      pages?.removeEventListener("currententrychange", listener);
      removeEventListener("popstate", listener);
    };
  },
};

let show: ((info: StripInfo | null) => void) | null = null;
export function showStrip(info: StripInfo | null): void {
  show?.(info);
}

/** The visible row nearest the window's top right corner, where a split keeps one strip in view. */
function findSlot(): HTMLElement | null {
  const rows = [...document.querySelectorAll<HTMLElement>(ROW)].filter((row) => row.clientWidth > 0 && row.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  const boxes = rows.map((row) => ({ row, box: row.getBoundingClientRect() })).sort((a, b) => a.box.top - b.box.top || b.box.right - a.box.right);
  return boxes[0]?.row.querySelector(TABS)?.parentElement ?? null;
}

/** The buttons at the right end of the header above the row; the strip reaches up between them and the title. */
function findButtons(slot: HTMLElement): Element | null {
  const top = slot.getBoundingClientRect().top;
  const header = [...document.querySelectorAll(HEADER)].find((each) => each.clientWidth > 0 && Math.abs(each.getBoundingClientRect().bottom - top) < 2);
  let line = header;
  while (line?.children.length === 1) line = line.children[0];
  return line?.lastElementChild ?? null;
}

export function startStrip(): () => void {
  const root = document.createElement("div");
  root.setAttribute("data-games-strip", "");
  const canvas = document.createElement("canvas");
  canvas.width = STRIP.width;
  canvas.height = STRIP.height;
  canvas.setAttribute("aria-hidden", "true");
  const people = document.createElement("div");
  const call = document.createElement("button");
  call.type = "button";
  // The reader's own: their figure begins and ends a pastime, and meanwhile the whole picture is one button.
  const own = document.createElement("div");
  const [figure, press] = [document.createElement("button"), document.createElement("button")];
  figure.type = press.type = "button";
  press.style.inset = "0";
  own.append(figure, press);
  root.append(call, canvas, people, own);
  const speech = createSpeech();
  let info: StripInfo | null = null;
  let lanes: readonly Lane[] = [];
  let laid = "";
  let stopPicture = () => {};
  let pastime: Pastime | null = null;
  let pressed = false;

  const play = () => {
    stopPicture();
    stopPicture = () => {};
    if (!info?.pictured) return;
    if (pastime) {
      const [{ time, season }, playing] = [info, pastime];
      stopPicture = playLive(canvas, (raster, seconds) => {
        playing.step(seconds, pressed);
        pressed = false;
        playing.paint(raster, time, season);
      });
      return;
    }
    const { key, scene, place, time, season, reader } = info;
    const paint = (raster: Raster, tick: number, walked: number) => scene.strip(raster, place, tick, time, season, reader ? walked : null);
    const arrived = reader && !stands() ? arrivedAt(key) : null;
    // What is new in the workspace starts the picture again; the reader goes on from where they are.
    const from = arrived === null ? WALK_STEPS : Math.floor((Date.now() - arrived) / WALK.step);
    stopPicture = from >= WALK_STEPS
      ? playPicture(canvas, (raster, tick) => paint(raster, tick, WALK_STEPS), scene.moves(place))
      : playOnce(canvas, (raster, at) => paint(raster, FIRST_TICK + Math.floor((from + at) / STEPS_PER_TICK), from + at), WALK_STEPS - from, play, WALK);
  };

  const openOnClick = (event: MouseEvent) => {
    const url = (event.target as HTMLElement).closest<HTMLElement>("[data-url]")?.dataset.url;
    if (url) void openExternalUrl(url);
  };
  root.addEventListener("click", openOnClick);
  const listen = (event: Event) => {
    const spot = event.target as HTMLElement;
    const lane = lanes[[...people.children].indexOf(spot)];
    const worker = info?.place.workers.find(({ id }) => id === lane?.id);
    if (!info || !lane || !worker) return;
    const { scene, time, words, hands } = info;
    void speech.say(spot, { name: hands.find(({ id }) => id === lane.id)?.title ?? "", portrait: (raster) => scene.portrait(raster, worker, time), words: () => words(lane) });
  };
  people.addEventListener("pointerover", listen);
  people.addEventListener("pointerleave", speech.hush);
  people.addEventListener("click", speech.hush);

  figure.addEventListener("click", () => {
    speech.hush();
    pastime = pastime || !info ? null : info.scene.pastime(Date.now());
    pressed = false;
    play();
    settle();
  });
  press.addEventListener("pointerdown", () => { pressed = true; });
  // Keys and screen readers click without a pointer.
  press.addEventListener("click", ({ detail }) => { if (detail === 0) pressed = true; });
  // The reader goes on writing where they were.
  own.addEventListener("mousedown", (event) => event.preventDefault());

  const lay = ({ style }: HTMLElement, { x, width }: Stretch) => {
    style.left = `${x * STRIP_SCALE}px`;
    style.width = `${width * STRIP_SCALE}px`;
  };
  const seatReader = () => {
    const at = info?.pictured && info.reader && !canvas.hidden && !calm() ? pastime?.figure ?? info.scene.figure(info.place) : null;
    own.hidden = at === null;
    press.hidden = pastime === null;
    if (!info || !at) return;
    lay(figure, at);
    figure.title = figure.ariaLabel = pastime ? info.pastime.stop : info.pastime.start;
    press.ariaLabel = info.pastime.press;
  };

  const endUnseen = () => {
    if (!pastime) return;
    pastime = null;
    play();
  };

  const settle = () => {
    const slot = info && (info.pictured || info.call) ? findSlot() : null;
    if (!slot) {
      speech.hush();
      endUnseen();
      return root.remove();
    }
    if (root.parentElement !== slot) slot.append(root);
    // The request goes first, down to its icon alone; half a picture says less than none.
    root.style.minWidth = info!.call ? `${24 + GAP * 2}px` : "";
    call.removeAttribute("data-short");
    const asked = info!.call ? Math.min(call.scrollWidth, LONGEST_CALL) + GAP * 2 : 0;
    canvas.hidden = !info!.pictured || root.clientWidth < WIDTH + asked;
    if (canvas.hidden) endUnseen();
    people.hidden = canvas.hidden || pastime !== null;
    seatReader();
    call.toggleAttribute("data-short", root.clientWidth < asked);
    // Where there is room, the picture moves out from under the header's buttons.
    const buttons = findButtons(slot);
    if (buttons) sizes.observe(buttons);
    const covered = buttons ? root.getBoundingClientRect().right - buttons.getBoundingClientRect().left - STRIP_LOW_END * STRIP_SCALE + GAP : 0;
    const aside = !canvas.hidden && covered > 0 && root.clientWidth >= WIDTH + asked + covered ? Math.round(covered) : 0;
    root.toggleAttribute("data-aside", aside > 0);
    canvas.style.right = people.style.right = own.style.right = `${aside}px`;
    call.style.right = `${canvas.hidden ? GAP : WIDTH + aside + GAP}px`;
  };

  // Rows come, go and resize as panes split and close; the free end also shrinks with every new tab.
  const sizes = new ResizeObserver(settle);
  sizes.observe(root);
  const onRow = (event: AnimationEvent) => {
    if (event.animationName !== ROW_ANIMATION) return;
    sizes.observe(event.target as Element);
    settle();
  };
  document.addEventListener("animationstart", onRow);

  show = (next) => {
    if (!next?.pictured || !next.reader || next.key !== info?.key || callsReader(info.awaited, next.awaited)) pastime = null;
    info = next;
    play();
    if (info?.pictured) {
      lanes = info.scene.lanes(info.place);
      // Who stands under the pointer goes on speaking while the others work.
      const now = JSON.stringify(lanes);
      if (now !== laid) {
        laid = now;
        speech.hush();
        people.replaceChildren(...lanes.map((lane) => {
          const spot = document.createElement("div");
          spot.dataset.url = info!.hands.find(({ id }) => id === lane.id)?.url ?? "";
          spot.style.left = `${lane.x * STRIP_SCALE}px`;
          spot.style.width = `${lane.width * STRIP_SCALE}px`;
          return spot;
        }));
      }
    }
    call.hidden = !info?.call;
    call.toggleAttribute("data-stuck", info?.call?.stuck ?? false);
    call.textContent = call.title = info?.call?.text ?? "";
    call.dataset.url = info?.call?.url ?? "";
    settle();
  };

  return () => {
    show = null;
    stopPicture();
    speech.hush();
    sizes.disconnect();
    document.removeEventListener("animationstart", onRow);
    root.remove();
  };
}

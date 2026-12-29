import type { Mode } from "../game";
import { createRaster, type Raster } from "../picture/raster";

/** The canvases and their shared clock. Web only: phones show still pictures. */

/** Scenes are timed for six pictures a second; a slower clock skips ahead instead of slowing the picture down. */
const PICTURE_MS = 1000 / 6;
const TICKS: Readonly<Record<Mode, number>> = { lite: 0, standard: 2, full: 1 };

/** Where every picture begins, and stays where nothing moves. */
export const FIRST_TICK = 7;
let tick = FIRST_TICK;
let step = TICKS.standard;
let timer: ReturnType<typeof setInterval> | null = null;
const players = new Set<{ canvas: HTMLCanvasElement; draw(): void }>();
/** A long map is mostly out of view, and what is there stands still. */
const outOfView = new WeakSet<Element>();
let watching: IntersectionObserver | null = null;
const watcher = () => (watching ??= new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) outOfView[isIntersecting ? "delete" : "add"](target);
}));

/** The reader asks for less motion. */
export const calm = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
const stillPage = () => document.visibilityState === "hidden" || calm();

function wind(): void {
  const run = step > 0 && players.size > 0 && !stillPage();
  if (timer !== null) clearInterval(timer);
  timer = run ? setInterval(() => {
    tick += step;
    for (const { canvas, draw } of [...players]) if (!outOfView.has(canvas)) draw();
  }, PICTURE_MS * step) : null;
}

/** Sets the pace a mode moves at; lite stands still. */
export function setPace(mode: Mode): void {
  step = TICKS[mode];
  wind();
}

/** Stops the clock while the page is hidden or the reader asks for less motion. Returns its cleanup. */
export function followPage(): () => void {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("visibilitychange", wind);
  motion.addEventListener("change", wind);
  return () => {
    document.removeEventListener("visibilitychange", wind);
    motion.removeEventListener("change", wind);
    if (timer !== null) clearInterval(timer);
    timer = null;
  };
}

/** Paints one picture; what the number counts is the caller's: ticks, or the steps of a scene played once. */
export type Paint = (raster: Raster, at: number) => void;

function brush(canvas: HTMLCanvasElement, paint: Paint): ((at: number) => void) | null {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const raster = createRaster(canvas.width, canvas.height);
  const image = new ImageData(raster.data, raster.width, raster.height);
  return (at) => {
    paint(raster, at);
    context.putImageData(image, 0, 0);
  };
}

/** Paints a canvas now, and again on every tick while the picture moves. Returns its cleanup. */
export function playPicture(canvas: HTMLCanvasElement, paint: Paint, moves: boolean): () => void {
  const paintAt = brush(canvas, paint);
  if (!paintAt) return () => {};
  const draw = () => paintAt(tick);
  draw();
  if (!moves) return () => {};
  const player = { canvas, draw };
  players.add(player);
  watcher().observe(canvas);
  if (timer === null) wind();
  return () => {
    players.delete(player);
    watcher().unobserve(canvas);
    outOfView.delete(canvas);
    if (players.size === 0) wind();
  };
}

/** Whether pictures stand still now: in lite, on a hidden page, and for readers who ask for less motion. */
export const stands = (): boolean => step === 0 || stillPage();

/** How long each picture of a scene stays, and the last one, so it is seen. */
const PACE = { step: 180, rest: 600 };

/** Plays a scene once and then says so. Where nothing moves it is over at once. Returns its cleanup. */
export function playOnce(canvas: HTMLCanvasElement, paint: Paint, steps: number, done: () => void, pace: typeof PACE = PACE): () => void {
  const paintAt = brush(canvas, paint);
  if (!paintAt || stands()) {
    done();
    return () => {};
  }
  let next: ReturnType<typeof setTimeout>;
  const play = (at: number) => {
    paintAt(at);
    next = at + 1 < steps ? setTimeout(play, pace.step, at + 1) : setTimeout(done, pace.rest);
  };
  play(0);
  return () => clearTimeout(next);
}

const LIVE_MS = 33;
/** After a longer gap the picture goes on from where it was, as if no time had passed. */
const LONGEST_MS = 100;

/** Plays what the reader takes part in, faster than any scene, and only while they can see it. `paint` learns how many seconds have passed. Returns its cleanup. */
export function playLive(canvas: HTMLCanvasElement, paint: Paint): () => void {
  const paintAfter = brush(canvas, paint);
  if (!paintAfter) return () => {};
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    if (document.visibilityState !== "hidden") paintAfter(Math.min(LONGEST_MS, now - last) / 1000);
    last = now;
  }, LIVE_MS);
  return () => clearInterval(timer);
}

/** Enlarged so a scaled screen keeps its pixels square. */
const TILE_SCALE = 4;

/** A small painting as an image address, for a background that repeats. */
export function pictureUrl(size: number, paint: (raster: Raster) => void): string {
  const raster = createRaster(size, size);
  paint(raster);
  const small = document.createElement("canvas");
  small.width = small.height = size;
  small.getContext("2d")!.putImageData(new ImageData(raster.data, size, size), 0, 0);
  const large = document.createElement("canvas");
  large.width = large.height = size * TILE_SCALE;
  const context = large.getContext("2d")!;
  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, large.width, large.height);
  return large.toDataURL();
}

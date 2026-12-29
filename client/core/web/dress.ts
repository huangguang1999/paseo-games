import { Platform } from "react-native";
import { BACKDROP, wornFor, type Game, type Season, type Worn } from "../game";
import { createRaster } from "../picture/raster";
import { keptFont, keptSeason, seasonAt } from "./device";
import { BODY_FONT_VAR, LOOK_ATTRIBUTE, MAC_APP_ATTRIBUTE, PIXEL_FONT, SCENE_VAR, skinCss } from "../skin/skin-css";

const HOST_FONT_VAR = "--paseo-ui-font";
/** Enlarging a backdrop first keeps its pixels square at any window size. */
const BACKDROP_SCALE = 4;
const inMacApp = () => /Electron/.test(navigator.userAgent) && /Mac/.test(navigator.userAgent);

export interface PageOptions {
  games: readonly Game[];
  loadFont(): Promise<Uint8Array>;
  onWorn(worn: Worn | null): void;
}

async function backdropUrl({ game, look }: Worn, season: Season): Promise<string> {
  const raster = createRaster(BACKDROP.width, BACKDROP.height);
  game.scene.backdrop(raster, look.time, season);
  const bitmap = await createImageBitmap(new ImageData(raster.data, raster.width, raster.height));
  const canvas = document.createElement("canvas");
  canvas.width = raster.width * BACKDROP_SCALE;
  canvas.height = raster.height * BACKDROP_SCALE;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingEnabled = false;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  if (!blob) throw new Error("Could not draw the backdrop");
  return URL.createObjectURL(blob);
}

/** The page's clothes: the style sheet, the pixel font and the backdrops. One bundle at a time wears them. */
function createDress(loadFont: PageOptions["loadFont"]) {
  const html = document.documentElement;
  let style: HTMLStyleElement | null = null;
  let font: Promise<FontFace | null> | null = null;
  /** By game, time and season: the modes share a picture. */
  const backdrops = new Map<string, Promise<string | null>>();
  let showing: string | null = null;

  const report = (what: string) => (error: unknown) => {
    console.error(`[Paseo Games] Could not show the ${what}`, error);
    return null;
  };
  // Every rule names the pixel font before the reader's own, so without it the page falls back by itself.
  const wantsFont = () => style !== null && keptFont.read() === "pixel";
  const showFont = () => {
    if (wantsFont()) font ??= loadFont().then((bytes) => new FontFace(PIXEL_FONT, bytes as BufferSource).load()).catch(report("pixel font"));
    void font?.then((face) => { if (face) document.fonts[wantsFont() ? "add" : "delete"](face); });
  };
  const stopFont = keptFont.subscribe(showFont);
  const showBackdrop = async (worn: Worn | null) => {
    const season = seasonAt(new Date());
    const name = worn && `${worn.game.id} ${worn.look.time} ${season}`;
    if (name === showing) return;
    showing = name;
    if (!worn || !name) return html.style.removeProperty(SCENE_VAR);
    if (!backdrops.has(name)) backdrops.set(name, backdropUrl(worn, season).catch(report("backdrop")));
    const url = await backdrops.get(name);
    if (url && showing === name) html.style.setProperty(SCENE_VAR, `url("${url}")`);
  };

  let dressed: Worn | null = null;
  const turn = () => void showBackdrop(dressed);
  // Nothing tells when a month has gone by.
  const calendar = setInterval(turn, 60_000);
  const stopSeason = keptSeason.subscribe(turn);

  // The reader's own interface font, which the pixel font stands in front of.
  const readBodyFont = () => {
    const own = html.style.getPropertyValue(HOST_FONT_VAR);
    if (own && html.style.getPropertyValue(BODY_FONT_VAR) !== own) html.style.setProperty(BODY_FONT_VAR, own);
  };
  const fontWatch = new MutationObserver(readBodyFont);

  const undress = () => {
    fontWatch.disconnect();
    style?.remove();
    style = null;
    html.removeAttribute(LOOK_ATTRIBUTE);
    html.removeAttribute(MAC_APP_ATTRIBUTE);
    html.style.removeProperty(BODY_FONT_VAR);
  };
  return {
    wear(worn: Worn | null) {
      undress();
      dressed = worn;
      turn();
      if (!worn) return;
      readBodyFont();
      fontWatch.observe(html, { attributes: true, attributeFilter: ["style"] });
      style = document.createElement("style");
      style.textContent = skinCss(worn);
      document.head.append(style);
      showFont();
      html.setAttribute(LOOK_ATTRIBUTE, `${worn.look.mode} ${worn.look.time}`);
      html.toggleAttribute(MAC_APP_ATTRIBUTE, inMacApp());
    },
    stop() {
      undress();
      clearInterval(calendar);
      stopSeason();
      void showBackdrop(null);
      stopFont();
      showFont();
      for (const backdrop of backdrops.values()) void backdrop.then((url) => { if (url) URL.revokeObjectURL(url); });
    },
  };
}

let brands: HTMLStyleElement | null = null;
/** The rules of `brandCss`. The copy of this plugin on every host writes those it knows; where two know the same place, they say the same. */
export function wearBrands(css: string | null): void {
  if (css === null) {
    brands?.remove();
    brands = null;
    return;
  }
  brands ??= document.head.appendChild(document.createElement("style"));
  // Paseo tells of its providers more often than they change, and new rules make it look at the whole page again.
  if (brands.textContent !== css) brands.textContent = css;
}

/** Every connected host runs its own copy of this plugin; the first one listed dresses the page. */
interface PageWearer { lead(): void }
const wearers = (): PageWearer[] => {
  const holder = globalThis as typeof globalThis & { __paseoGamesWearers?: PageWearer[] };
  return (holder.__paseoGamesWearers ??= []);
};

/** Dresses the page in the look whose theme the host is painting, and undresses it for any other theme. */
export function installPage({ games, loadFont, onWorn }: PageOptions): () => void {
  if (Platform.OS !== "web" || typeof document === "undefined") return () => {};
  // A theme change runs a transition on the host's own background colour, so it is heard without polling.
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;width:0;height:0;pointer-events:none;background-color:var(--colors-surface0);transition:background-color 1ms";

  let worn: Worn | null = null;
  let dress: ReturnType<typeof createDress> | null = null;
  const refresh = () => {
    const next = wornFor(games, getComputedStyle(document.documentElement).getPropertyValue("--colors-surface0"));
    if (next?.look === worn?.look) return;
    worn = next;
    dress?.wear(worn);
    onWorn(worn);
  };
  const self: PageWearer = {
    lead() {
      dress = createDress(loadFont);
      dress.wear(worn);
    },
  };

  const all = wearers();
  all.push(self);
  if (all[0] === self) self.lead();
  document.body.append(probe);
  probe.addEventListener("transitionrun", refresh);
  refresh();

  return () => {
    probe.remove();
    all.splice(all.indexOf(self), 1);
    if (dress) {
      dress.stop();
      all[0]?.lead();
    }
    onWorn(null);
  };
}

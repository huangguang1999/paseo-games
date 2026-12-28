import { PORTRAIT } from "../game";
import type { Raster } from "../picture/raster";
import { playPicture } from "./clock";

/** What the box shows of whoever the pointer rests on. */
export interface Speech {
  name: string;
  portrait(raster: Raster): void;
  /** Read when asked for; null when there is nothing to say. */
  words(): Promise<string | null>;
}

const EDGE = 8;

/** One box below the strip, as a game lets its people speak. It takes no clicks: those belong to whoever speaks. */
export function createSpeech() {
  const box = document.createElement("div");
  box.setAttribute("data-games-speech", "");
  const canvas = document.createElement("canvas");
  canvas.width = PORTRAIT.width;
  canvas.height = PORTRAIT.height;
  canvas.setAttribute("aria-hidden", "true");
  const text = document.createElement("div");
  const [name, words] = [document.createElement("strong"), document.createElement("p")];
  text.append(name, words);
  box.append(canvas, text);
  let speaker: HTMLElement | null = null;

  const hush = () => {
    speaker = null;
    box.remove();
  };
  return {
    hush,
    /** It comes once its words are there, so it never changes its size in sight. */
    async say(spot: HTMLElement, speech: Speech): Promise<void> {
      if (speaker === spot) return;
      hush();
      speaker = spot;
      const said = await speech.words().catch(() => null);
      if (speaker !== spot) return;
      if (!spot.isConnected) return hush();
      playPicture(canvas, speech.portrait, false);
      name.textContent = speech.name;
      words.textContent = said;
      words.hidden = !said;
      // Measured from the left edge, where nothing squeezes it.
      box.style.left = "0";
      document.body.append(box);
      const under = spot.getBoundingClientRect();
      const left = under.left + (under.width - box.offsetWidth) / 2;
      box.style.left = `${Math.round(Math.max(EDGE, Math.min(left, innerWidth - box.offsetWidth - EDGE)))}px`;
      box.style.top = `${Math.round(under.bottom + EDGE * 2)}px`;
    },
  };
}

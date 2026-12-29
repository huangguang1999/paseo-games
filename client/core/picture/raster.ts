import type { Rows } from "../skin/pixel-svg";

/** Colours by letter; a letter without one is transparent. Never changed once it was drawn with. */
export type Inks = Readonly<Record<string, string>>;

export interface SpriteOptions {
  flip?: boolean;
  /** Draws a one-pixel outline round the shape in this colour. */
  outline?: string;
  /** Shines by itself at night. */
  glow?: boolean;
}

/** A small picture in memory, painted pixel by pixel and copied to a canvas as it is. */
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  /** Begins a picture on a clear ground. By night everything that does not shine is dimmed, towards blue. */
  clear(night?: boolean): void;
  /** Whether what is drawn from here on is pale, as seen through mist. */
  haze(on: boolean): void;
  /** Everything stands at whole pixels. */
  dot(x: number, y: number, color: string, glow?: boolean): void;
  rect(x: number, y: number, width: number, height: number, color: string, glow?: boolean): void;
  sprite(rows: Rows, x: number, y: number, inks: Inks, options?: SpriteOptions): void;
}

interface Light { pixel(hex: string): number; table(inks: Inks): Uint32Array }

/** Colours as the four bytes of a pixel: a picture has few of them, and very many pixels. */
function createLight(night: boolean, hazy: boolean): Light {
  const known = new Map<string, number>();
  const tables = new WeakMap<Inks, Uint32Array>();
  const pixel = (hex: string): number => {
    let bytes = known.get(hex);
    if (bytes === undefined) {
      const parts = Uint8ClampedArray.of(...[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)), 255);
      const mix = (keep: number[], add: number[]) => keep.forEach((share, at) => { parts[at] = parts[at]! * share + add[at]!; });
      if (hazy) mix([0.55, 0.55, 0.55], [100, 105, 107]);
      if (night) mix([0.56, 0.6, 0.74], [0, 0, 22]);
      known.set(hex, bytes = new Uint32Array(parts.buffer)[0]!);
    }
    return bytes;
  };
  return {
    pixel,
    /** By the letter's code. */
    table(inks) {
      let table = tables.get(inks);
      if (!table) {
        tables.set(inks, table = new Uint32Array(128));
        for (const letter in inks) table[letter.charCodeAt(0)] = pixel(inks[letter]!);
      }
      return table;
    },
  };
}
const CLEAR = { day: createLight(false, false), night: createLight(true, false) };
const HAZY = { day: createLight(false, true), night: createLight(true, true) };

/** A function and not a class: the older phone engine compiles no classes. */
export function createRaster(width: number, height: number): Raster {
  const pixels = new Uint32Array(width * height);
  let [air, time]: [typeof CLEAR, keyof typeof CLEAR] = [CLEAR, "day"];
  const lit = (glow: boolean) => air[glow ? "day" : time];

  const rect = (x: number, y: number, wide: number, high: number, color: string, glow = false) => {
    const pixel = lit(glow).pixel(color);
    const [left, right, bottom] = [Math.max(0, x), Math.min(width, x + wide), Math.min(height, y + high)];
    for (let row = Math.max(0, y); row < bottom; row += 1) for (let at = row * width + left; at < row * width + right; at += 1) pixels[at] = pixel;
  };

  return {
    width,
    height,
    data: new Uint8ClampedArray(pixels.buffer),
    clear(night = false) {
      [air, time] = [CLEAR, night ? "night" : "day"];
      pixels.fill(0);
    },
    haze(on) { air = on ? HAZY : CLEAR; },
    dot(x, y, color, glow = false) {
      if (x >= 0 && y >= 0 && x < width && y < height) pixels[y * width + x] = lit(glow).pixel(color);
    },
    rect,
    sprite(rows, x, y, inks, { flip = false, outline, glow = false } = {}) {
      const table = lit(glow).table(inks);
      const [from, step] = flip ? [x + (rows[0]?.length ?? 0) - 1, -1] : [x, 1];
      const inside = (at: number, row: number) => at >= 0 && row >= 0 && at < width && row < height;
      // The outline goes round every pixel, and then the pixels over it.
      for (let around = outline ? lit(false).pixel(outline) : 0, last = around === 0; ; around = 0, last = true) {
        rows.forEach((letters, down) => {
          for (let column = 0; column < letters.length; column += 1) {
            const pixel = table[letters.charCodeAt(column)];
            if (!pixel) continue;
            const [left, row] = [from + column * step, y + down];
            if (around === 0) {
              if (inside(left, row)) pixels[row * width + left] = pixel;
              continue;
            }
            if (inside(left - 1, row)) pixels[row * width + left - 1] = around;
            if (inside(left + 1, row)) pixels[row * width + left + 1] = around;
            if (inside(left, row - 1)) pixels[(row - 1) * width + left] = around;
            if (inside(left, row + 1)) pixels[(row + 1) * width + left] = around;
          }
        });
        if (last) return;
      }
    },
  };
}

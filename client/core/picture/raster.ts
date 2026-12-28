import type { Rows } from "../skin/pixel-svg";

/** Colours by letter; a letter without one is transparent. */
export type Inks = Readonly<Record<string, string>>;

export interface SpriteOptions {
  flip?: boolean;
  /** Draws a one-pixel outline round the shape in this colour. */
  outline?: string;
  /** Shines by itself at night. */
  glow?: boolean;
}

const parsed = new Map<string, readonly [number, number, number]>();
function rgb(hex: string): readonly [number, number, number] {
  let value = parsed.get(hex);
  if (!value) {
    value = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    parsed.set(hex, value);
  }
  return value;
}

/** A small picture in memory, painted pixel by pixel and copied to a canvas as it is. */
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  clear(): void;
  dot(x: number, y: number, color: string, glow?: boolean): void;
  rect(x: number, y: number, width: number, height: number, color: string, glow?: boolean): void;
  sprite(rows: Rows, x: number, y: number, inks: Inks, options?: SpriteOptions): void;
  /** Dims everything that does not shine, towards blue. */
  night(): void;
}

/** A function and not a class: the older phone engine compiles no classes. */
export function createRaster(width: number, height: number): Raster {
  const data = new Uint8ClampedArray(width * height * 4);
  /** Pixels that shine by themselves and stay out of the night's tint. */
  const shining = new Uint8Array(width * height);

  const dot = (x: number, y: number, color: string, glow = false) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const at = y * width + x;
    const [r, g, b] = rgb(color);
    data[at * 4] = r;
    data[at * 4 + 1] = g;
    data[at * 4 + 2] = b;
    data[at * 4 + 3] = 255;
    shining[at] = glow ? 1 : 0;
  };

  return {
    width,
    height,
    data,
    dot,
    clear() {
      data.fill(0);
      shining.fill(0);
    },
    rect(x, y, wide, high, color, glow = false) {
      for (let row = y; row < y + high; row += 1) for (let column = x; column < x + wide; column += 1) dot(column, row, color, glow);
    },
    sprite(rows, x, y, inks, { flip = false, outline, glow = false } = {}) {
      const wide = rows[0]?.length ?? 0;
      const at = (column: number, row: number) => {
        const letter = rows[row]?.[flip ? wide - 1 - column : column];
        return letter === undefined ? undefined : inks[letter];
      };
      for (let row = -1; row <= rows.length; row += 1) {
        for (let column = -1; column <= wide; column += 1) {
          const color = at(column, row);
          if (color) dot(x + column, y + row, color, glow);
          else if (outline && (at(column - 1, row) || at(column + 1, row) || at(column, row - 1) || at(column, row + 1))) dot(x + column, y + row, outline);
        }
      }
    },
    night() {
      for (let at = 0; at < shining.length; at += 1) {
        if (shining[at] || data[at * 4 + 3] === 0) continue;
        data[at * 4] = data[at * 4]! * 0.56;
        data[at * 4 + 1] = data[at * 4 + 1]! * 0.6;
        data[at * 4 + 2] = data[at * 4 + 2]! * 0.74 + 22;
      }
    },
  };
}

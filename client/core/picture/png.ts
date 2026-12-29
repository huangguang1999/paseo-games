import { base64Of } from "./base64";
import type { Raster } from "./raster";

/** A raster as a PNG address, for phones: they have no canvas, and blur what they enlarge, so it is enlarged here. */

/** Deflate's fixed codes, turned round as the stream wants them: [bits, how many]. */
const CODES = Array.from({ length: 286 }, (_, symbol): readonly [number, number] => {
  const [code, size] = symbol < 144 ? [0x30 + symbol, 8] : symbol < 256 ? [0x190 + symbol - 144, 9] : symbol < 280 ? [symbol - 256, 7] : [0xc0 + symbol - 280, 8];
  let turned = 0;
  for (let bit = 0; bit < size; bit += 1) if (code & (1 << bit)) turned |= 1 << (size - 1 - bit);
  return [turned, size];
});
const END = 256;
const LONGEST = 258;

/** Packs bytes that are mostly zeros, which are only counted: an enlarged picture is far too many to visit one by one. */
function packer() {
  const out = [0x78, 0x01];
  let [held, holding, zeros] = [0, 0, 0];
  let [low, high] = [1, 0];
  const put = (bits: number, size: number) => {
    held |= bits << holding;
    holding += size;
    while (holding >= 8) {
      out.push(held & 255);
      held >>>= 8;
      holding -= 8;
    }
  };
  const symbol = (at: number) => put(CODES[at]![0], CODES[at]![1]);
  /** Repeats the byte before. */
  const repeat = (length: number) => {
    const over = length - 3;
    const extra = over < 8 || length === LONGEST ? 0 : 29 - Math.clz32(over);
    symbol(length === LONGEST ? 285 : 257 + (extra << 2) + (over >> extra));
    if (extra) put(over & ((1 << extra) - 1), extra);
    put(0, 5);
  };
  const flush = () => {
    if (zeros === 0) return;
    high = (high + zeros * low) % 65521;
    symbol(0);
    let left = zeros - 1;
    for (; left >= 3; left -= Math.min(left, LONGEST)) repeat(Math.min(left, LONGEST));
    for (; left > 0; left -= 1) symbol(0);
    zeros = 0;
  };
  put(0b011, 3);
  return {
    skip(count: number) { zeros += count; },
    byte(value: number) {
      if (value === 0) {
        zeros += 1;
        return;
      }
      flush();
      low = (low + value) % 65521;
      high = (high + low) % 65521;
      symbol(value);
    },
    end(): readonly number[] {
      flush();
      symbol(END);
      if (holding > 0) put(0, 8 - holding);
      return out.concat(word(high * 65536 + low));
    },
  };
}

const word = (value: number) => [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];

const CHECKS = Array.from({ length: 256 }, (_, at) => {
  let value = at;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function chunk(name: string, content: readonly number[]): readonly number[] {
  const body = [...name].map((letter) => letter.charCodeAt(0)).concat(content);
  return word(content.length).concat(body, word(~body.reduce((check, byte) => CHECKS[(check ^ byte) & 255]! ^ (check >>> 8), -1)));
}

const FROM_LEFT = 1;
const FROM_ABOVE = 2;
/** So many colours fit; any more would all show as the last one. */
export const MOST_COLORS = 256;

/** Every dot becomes a square of `times` by `times`. Dots are written as the change from their neighbour, so the squares are zeros. */
export function pngUri({ width, height, data }: Pick<Raster, "width" | "height" | "data">, times: number): string {
  const pack = packer();
  const dots = new Uint32Array(data.buffer);
  const numbers = new Map<number, number>();
  for (let row = 0; row < height; row += 1) {
    pack.byte(FROM_LEFT);
    let [last, before, same] = [-1, 0, 0];
    for (let at = row * width; at < (row + 1) * width; at += 1) {
      const dot = dots[at]!;
      if (dot === last) {
        same += times;
        continue;
      }
      let number = numbers.get(dot);
      if (number === undefined) numbers.set(dot, number = Math.min(numbers.size, MOST_COLORS - 1));
      pack.skip(same);
      pack.byte((number - before) & 255);
      [last, before, same] = [dot, number, times - 1];
    }
    pack.skip(same);
    for (let copy = 1; copy < times; copy += 1) {
      pack.byte(FROM_ABOVE);
      pack.skip(width * times);
    }
  }
  const colors = [...numbers.keys()].slice(0, MOST_COLORS);
  const file = [137, 80, 78, 71, 13, 10, 26, 10].concat(
    chunk("IHDR", [...word(width * times), ...word(height * times), 8, 3, 0, 0, 0]),
    chunk("PLTE", colors.flatMap((color) => [color & 255, (color >> 8) & 255, (color >> 16) & 255])), chunk("tRNS", colors.map((color) => color >>> 24)),
    chunk("IDAT", pack.end()), chunk("IEND", []),
  );
  return `data:image/png;base64,${base64Of(file)}`;
}

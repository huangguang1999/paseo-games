import { crc32, inflateSync } from "node:zlib";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MOST_COLORS, pngUri } from "../client/core/picture/png";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { GAMES } from "../client/games";
import { always } from "./arbitrary";
import { aPlace, aWorker, plotRaster } from "./helpers";

/** Reads a PNG as strictly as a phone may: every check has to be right. */
function readPng(uri: string) {
  const file = Buffer.from(uri.replace("data:image/png;base64,", ""), "base64");
  expect(file.subarray(0, 8)).toEqual(Buffer.from("\x89PNG\r\n\x1a\n", "latin1"));
  const chunks = new Map<string, Buffer>();
  for (let at = 8; at < file.length;) {
    const end = at + 8 + file.readUInt32BE(at);
    expect(file.readUInt32BE(end)).toBe(crc32(file.subarray(at + 4, end)));
    chunks.set(file.toString("latin1", at + 4, at + 8), file.subarray(at + 8, end));
    at = end + 4;
  }
  expect([...chunks.keys()]).toEqual(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);
  const [colors, clear] = [chunks.get("PLTE")!, chunks.get("tRNS")!];
  const [width, height] = [chunks.get("IHDR")!.readUInt32BE(0), chunks.get("IHDR")!.readUInt32BE(4)];
  const lines = inflateSync(chunks.get("IDAT")!);
  expect(lines.length).toBe(height * (width + 1));
  const numbers = new Uint8Array(height * width);
  const pixels = new Uint8Array(height * width * 4);
  for (let row = 0; row < height; row += 1) for (let at = 0; at < width; at += 1) {
    const here = row * width + at;
    const before = lines[row * (width + 1)] === 1 ? (at === 0 ? 0 : numbers[here - 1]!) : numbers[here - width]!;
    numbers[here] = lines[here + row + 1]! + before;
    pixels.set([...colors.subarray(numbers[here]! * 3, numbers[here]! * 3 + 3), clear[numbers[here]!]!], here * 4);
  }
  return { width, height, pixels, size: file.length };
}

function enlarged({ width, height, data }: Raster, times: number): Uint8Array {
  const pixels = new Uint8Array(width * height * 4 * times * times);
  for (let at = 0; at < pixels.length; at += 1) {
    const [x, y] = [Math.floor(at / 4) % (width * times), Math.floor(at / 4 / (width * times))];
    pixels[at] = data[(Math.floor(y / times) * width + Math.floor(x / times)) * 4 + at % 4]!;
  }
  return pixels;
}

describe("pictures for phones", () => {
  /** A picture by the numbers of its colours; 0 is clear. */
  const numbered = (width: number, numbers: readonly number[]) => {
    const raster = createRaster(width, numbers.length / width);
    numbers.forEach((number, at) => raster.data.set(number === 0 ? [0, 0, 0, 0] : [number, 255 - number, 7, 255], at * 4));
    return raster;
  };
  const survives = (raster: Raster, times: number) => {
    const png = readPng(pngUri(raster, times));
    expect([png.width, png.height]).toEqual([raster.width * times, raster.height * times]);
    expect(Buffer.compare(png.pixels, enlarged(raster, times))).toBe(0);
  };

  it.each([1, 2, 3, 5, 6])("writes every step from one colour to another at %i times its size", (times) => {
    // First each colour in turn, then from the first to each and back.
    const colors = Array.from({ length: MOST_COLORS }, (_, number) => number);
    survives(numbered(MOST_COLORS * 2, [...colors.flatMap((each) => [each, each]), ...colors.flatMap((each) => [0, each])]), times);
  });

  const picture = fc.tuple(fc.integer({ min: 1, max: 40 }), fc.integer({ min: 1, max: 12 }), fc.constantFrom(1, 3, MOST_COLORS - 1))
    .chain(([width, height, colors]) => fc.array(fc.nat(colors), { minLength: width * height, maxLength: width * height }).map((numbers) => numbered(width, numbers)));
  it("keeps every dot of any picture", () => always(picture, fc.integer({ min: 1, max: 6 }), survives));

  it("writes runs of every length", () => {
    for (let width = 1; width <= 300; width += 1) {
      const raster = createRaster(width, 1);
      raster.data[width * 4 - 1] = 9;
      survives(raster, 1);
    }
  });

  it.each(GAMES.map((game) => [game.id, game] as const))("draws a place of %s, small enough to hold many", (_id, { scene }) => {
    const place = aPlace({ workers: [aWorker("a"), aWorker("b")] });
    const raster = plotRaster(place);
    scene.plot(raster, place, 7, "night", "summer", false);
    const png = readPng(pngUri(raster, 5));
    expect(Buffer.compare(png.pixels, enlarged(raster, 5))).toBe(0);
    expect(png.size).toBeLessThan(8 * 1024);
  });
});

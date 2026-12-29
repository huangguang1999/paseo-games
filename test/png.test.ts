import { crc32, inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { pngUri } from "../client/core/picture/png";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { GAMES } from "../client/games";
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
  it.each([1, 2, 3, 5, 6])("keeps every dot of a noisy picture at %i times its size", (times) => {
    const raster = createRaster(23, 9);
    for (let at = 0; at < raster.data.length; at += 1) raster.data[at] = (at * at * 31 + at * 7) % (at % 5 === 0 ? 1 : 256);
    const png = readPng(pngUri(raster, times));
    expect([png.width, png.height]).toEqual([23 * times, 9 * times]);
    expect(Buffer.compare(png.pixels, enlarged(raster, times))).toBe(0);
  });

  it("writes runs of every length", () => {
    for (let width = 1; width <= 300; width += 1) {
      const raster = createRaster(width, 1);
      raster.data[width * 4 - 1] = 9;
      expect(Buffer.compare(readPng(pngUri(raster, 1)).pixels, enlarged(raster, 1))).toBe(0);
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

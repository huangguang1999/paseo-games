import { crc32, inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { PLOT } from "../client/core/game";
import { pngUri } from "../client/core/picture/png";
import { createRaster, type Raster } from "../client/core/picture/raster";
import { GAMES } from "../client/games";
import { aPlace, aWorker } from "./helpers";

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
  expect([...chunks.keys()]).toEqual(["IHDR", "IDAT", "IEND"]);
  const [width, height] = [chunks.get("IHDR")!.readUInt32BE(0), chunks.get("IHDR")!.readUInt32BE(4)];
  const line = width * 4;
  const lines = inflateSync(chunks.get("IDAT")!);
  expect(lines.length).toBe(height * (line + 1));
  const pixels = new Uint8Array(height * line);
  for (let row = 0; row < height; row += 1) {
    const filter = lines[row * (line + 1)];
    for (let at = 0; at < line; at += 1) {
      const before = filter === 1 ? (at < 4 ? 0 : pixels[row * line + at - 4]!) : pixels[(row - 1) * line + at]!;
      pixels[row * line + at] = lines[row * (line + 1) + 1 + at]! + before;
    }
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
    const raster = createRaster(PLOT.width, PLOT.height);
    scene.plot(raster, aPlace({ workers: [aWorker("a"), aWorker("b")] }), 7, "night", false);
    const png = readPng(pngUri(raster, 5));
    expect(Buffer.compare(png.pixels, enlarged(raster, 5))).toBe(0);
    expect(png.size).toBeLessThan(48 * 1024);
  });
});

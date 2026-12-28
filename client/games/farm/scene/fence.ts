import type { Raster } from "../../../core/picture/raster";

export function fence(raster: Raster, x: number, y: number, width: number): void {
  raster.rect(x, y + 1, width, 1, "#d9a05c");
  raster.rect(x, y + 3, width, 1, "#b9783a");
  for (let post = x; post < x + width; post += 8) {
    raster.rect(post, y - 1, 2, 6, "#8a5426");
    raster.dot(post, y - 1, "#e8bd80");
  }
}

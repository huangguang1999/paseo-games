import { createElement, memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Image, PixelRatio, Platform, View } from "react-native";
import { FIRST_TICK, playOnce, playPicture, type Paint } from "../web/clock";
import { pngUri } from "./png";
import { soon } from "./queue";
import { createRaster } from "./raster";

interface Size { width: number; height: number; scale: number }
/** `first`: stands at the top of the page but comes onto it late, and is painted before the others all the same. */
type PictureProps = Size & { moves: boolean; first?: boolean; paint: Paint };

/** The largest scale at which `width` dots fit in `room`, every dot a whole number of the screen's pixels. */
export function scaleFor(width: number, room: number, largest: number): number {
  const ratio = PixelRatio.get();
  return room >= width * largest ? largest : Math.max(1, Math.floor((room / width) * ratio)) / ratio;
}

/** Decoration only: the words beside it say the same. */
function canvasOf(ref: RefObject<HTMLCanvasElement | null>, { width, height, scale }: Size) {
  return createElement("canvas", {
    ref, width, height, "aria-hidden": true,
    style: { display: "block", width: width * scale, height: height * scale, imageRendering: "pixelated" },
  });
}

function Moving({ moves, paint, ...size }: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // A canvas is wiped when its size changes, so it is painted again before the page is shown.
  useLayoutEffect(() => (canvas.current ? playPicture(canvas.current, paint, moves) : undefined), [paint, moves, size.width, size.height]);
  return canvasOf(canvas, size);
}

/** Counts the pictures as they come onto the page, from the top. One that changes keeps its number, and so is not painted after all the others. */
let turns = 0;
const AHEAD = 1e6;

/** Phones have no canvas and show the picture as it stands. */
function Still({ width, height, scale, first, paint }: PictureProps) {
  const [uri, setUri] = useState<string | null>(null);
  const [turn] = useState(() => turns++ - (first ? AHEAD : 0));
  const ratio = PixelRatio.get();
  // A little more, for a scale that is itself so many pixels divided by the ratio.
  const times = Math.max(1, Math.floor(scale * ratio + 0.01));
  useEffect(() => soon(turn, () => {
    const raster = createRaster(width, height);
    paint(raster, FIRST_TICK);
    setUri(pngUri(raster, times));
  }), [turn, paint, width, height, times]);
  const size = { width: width * times / ratio, height: height * times / ratio };
  return uri === null ? <View style={size} /> : <Image source={{ uri, ...size }} style={size} fadeDuration={0} accessible={false} />;
}

/** A pixel picture at a whole multiple of its size. */
export const Picture = memo(Platform.OS === "web" ? Moving : Still);

/** A picture that plays its steps once. On a phone, where nothing moves, it is over at once. */
export const PlayedOnce = memo(function PlayedOnce({ steps, paint, onDone, ...size }: Size & { steps: number; paint: Paint; onDone(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => (canvas.current ? playOnce(canvas.current, paint, steps, onDone) : onDone()), [paint, steps, onDone]);
  return Platform.OS === "web" ? canvasOf(canvas, size) : null;
});

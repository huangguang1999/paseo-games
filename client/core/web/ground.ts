import type { ViewStyle } from "react-native";
import { GROUND_TILE, type Game, type Season, type Time } from "../game";
import { pictureUrl } from "./clock";

const tiles = new Map<string, ViewStyle>();
/** A game's ground, repeated: the grass under the whole page, or the earth of a land. */
export function tiled(game: Game, ground: "ground" | "earth", time: Time, season: Season, scale: number): ViewStyle {
  const key = `${game.id} ${ground} ${time} ${season} ${scale}`;
  let style = tiles.get(key);
  if (!style) {
    const url = pictureUrl(GROUND_TILE, (raster) => game.scene[ground](raster, time, season));
    style = { backgroundImage: `url(${url})`, backgroundSize: `${GROUND_TILE * scale}px ${GROUND_TILE * scale}px` } as ViewStyle;
    tiles.set(key, style);
  }
  return style;
}

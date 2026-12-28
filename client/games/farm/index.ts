import type { Game } from "../../core/game";
import { FARM_ICONS } from "./icons";
import { FARM_LOOKS } from "./looks";
import { farmScene } from "./scene";
import { EARTH } from "./scene/ground";
import { farmWords } from "./words";
import { POUR_FRAMES, WATER } from "./working-art";

/** Every workspace is a farm: agents work the field, finished work ripens, and what is left waiting grows weeds. */
export const farm: Game = {
  id: "farm",
  looks: FARM_LOOKS,
  words: farmWords,
  icons: FARM_ICONS,
  working: { frames: POUR_FRAMES, wave: WATER },
  scene: farmScene,
  earth: EARTH,
};

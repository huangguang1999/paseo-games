import type { PluginSvgIcon } from "@getpaseo/plugin";
import type { AnyIconName, Worn } from "../game";
import { ICON_PALETTE, MONO_ART, NIGHT_ICON_PALETTE } from "./icon-art";
import { drawingsOf, ICON_NAMES, MONO_NAMES } from "./icon-css";
import { iconSvg } from "./pixel-svg";

const made = new Map<string, PluginSvgIcon | null>();

function make({ game, look }: Worn, lucide: string, color: string): PluginSvgIcon | null {
  const drawing = (Object.keys(ICON_NAMES) as AnyIconName[]).find((art) => ICON_NAMES[art].includes(lucide));
  if (drawing) return { svg: iconSvg(drawingsOf(game.icons)[drawing], look.time === "night" ? NIGHT_ICON_PALETTE : ICON_PALETTE) };
  const mono = (Object.keys(MONO_NAMES) as Array<keyof typeof MONO_ART>).find((art) => lucide in MONO_NAMES[art]);
  return mono ? { svg: iconSvg(MONO_ART[mono], { k: color }, MONO_NAMES[mono][lucide]) } : null;
}

/** A game's drawing for a Lucide icon ("ChevronDown") as a picture of its own, for phones, where no style sheet can lay one over it. */
export function drawnIcon(worn: Worn, name: string, color: string): PluginSvgIcon | null {
  const key = [worn.game.id, worn.look.time, name, color].join();
  if (!made.has(key)) made.set(key, make(worn, name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase(), color));
  return made.get(key)!;
}

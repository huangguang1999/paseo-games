import type { Time } from "../game";
import { AGENTS } from "./brands/agents";
import { HOSTS } from "./brands/hosts";
import { MAKERS } from "./brands/makers";
import { ICON_PALETTE, NIGHT_ICON_PALETTE } from "./icon-art";
import { iconImage, type Rows } from "./pixel-svg";

/**
 * Pixel versions of the marks of model makers, of those who serve models and
 * of coding agents. The marks belong to their owners; see `THIRD_PARTY_NOTICES.md`.
 */

export interface Brand {
  /** What a provider's id or label says when it is this one's, in small letters and with `-` between words. */
  names: readonly string[];
  /** Where Paseo draws the mark itself: an element that no other of its icons holds. */
  drawn?: readonly string[];
  rows: Rows;
  /** Letters beside `k`, the outline every icon has, and `K`, a plain ink that turns light on a dark theme. */
  inks?: Readonly<Record<string, string>>;
  /** Those that would vanish on a dark theme. */
  nightInks?: Readonly<Record<string, string>>;
}

const ALL = { ...MAKERS, ...HOSTS, ...AGENTS };
export type BrandName = keyof typeof ALL;
export const BRANDS: Readonly<Record<BrandName, Brand>> = ALL;
export const BRAND_NAMES = Object.keys(ALL) as BrandName[];

/** Longest first, so that `github-copilot` is Copilot and not GitHub. */
const NAMES = BRAND_NAMES.flatMap((brand) => BRANDS[brand].names.map((name) => [name, brand] as const)).sort(([a], [b]) => b.length - a.length);
/** `kimi-k2`, `kimik2` and `kimicode` are Kimi, but `metadata` is not Meta. */
const ENDS = /^(ai|api|cli|cloud|code|coder|local)?(?![a-z](?!\d))/;
const fits = (words: string, at: number, name: string) => words.startsWith(name, at)
  && (name > "\u007f" || (!/[a-z0-9]/.test(words[at - 1] ?? "") && ENDS.test(words.slice(at + name.length))));

/** Every brand a text names, in its order. */
function brandsIn(text: string): BrandName[] {
  const words = text.toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g, "-");
  const found: BrandName[] = [];
  for (let at = 0; at < words.length; at += 1) {
    const named = NAMES.find(([name]) => fits(words, at, name));
    if (!named) continue;
    found.push(named[1]);
    at += named[0].length - 1;
  }
  return found;
}

/** Whose models a provider runs. One that runs Kimi through Claude Code says both, so the one it `extends` does not count. */
export function brandOf({ provider, label = "", base = "" }: { provider: string; label?: string; base?: string }): BrandName | null {
  const [borrowed] = brandsIn(base);
  return [...brandsIn(provider), ...brandsIn(label)].find((brand) => brand !== borrowed) ?? null;
}

export function brandPalette(name: BrandName, time: Time): Readonly<Record<string, string>> {
  const { inks, nightInks } = BRANDS[name];
  const night = time === "night";
  return { k: (night ? NIGHT_ICON_PALETTE : ICON_PALETTE).k!, K: night ? "#e9e4f7" : "#2d2430", ...inks, ...(night && nightInks) };
}

export function brandImage(name: BrandName, time: Time): string {
  return iconImage(BRANDS[name].rows, brandPalette(name, time));
}

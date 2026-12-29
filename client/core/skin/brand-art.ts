import type { Time } from "../game";
import { ICON_PALETTE, NIGHT_ICON_PALETTE } from "./icon-art";
import { iconImage, type Rows } from "./pixel-svg";

/**
 * Pixel versions of model makers' marks. Paseo gives a provider that `extends`
 * another the other's icon, so all that extend Claude would look the same.
 * The marks belong to their makers; see `THIRD_PARTY_NOTICES.md`.
 */

interface Brand {
  /** What the ids of its providers contain. */
  names: readonly string[];
  rows: Rows;
  /** Letters beside `k`, the outline every icon has. */
  inks: Readonly<Record<string, string>>;
  /** Those that would vanish on a dark theme. */
  nightInks?: Readonly<Record<string, string>>;
}

export const BRANDS = {
  kimi: {
    names: ["kimi", "moonshot"],
    inks: { K: "#2d2430", U: "#1f86f5" },
    nightInks: { K: "#e9e4f7" },
    rows: [
      "............UUU.",
      "............UUU.",
      ".KKK....KKK.UU..",
      ".KKK...KKK......",
      ".KKK..KKK.......",
      ".KKK.KKK........",
      ".KKKKKK.........",
      ".KKKKKKK........",
      ".KKK.KKKK.......",
      ".KKK...KKKK.....",
      ".KKK....KKKKK...",
      ".KKK......KKK...",
    ],
  },
  seed: {
    names: ["seed", "doubao"],
    inks: { V: "#a970f5", B: "#2f4be8", T: "#3fd6b4" },
    rows: [
      "....kkkkk.......",
      "...kVVVVVkk.....",
      "..kVVVVVVVVk....",
      ".kVVVVVVVVBBk...",
      ".kVVVVVVVVBBBk..",
      ".kVVVVVkkTTBBBk.",
      ".kVVVVk.kTTTTTk.",
      ".kVVBk..kTTTTTk.",
      ".kVBBk..kTTTTTk.",
      ".kBBBk..kTTTTk..",
      ".kBBBk.kTTTTk...",
      ".kBBBBkTTTTk....",
      "..kBBBBTTTk.....",
      "...kBBBTkk......",
      "....kkkk........",
    ],
  },
  deepseek: {
    names: ["deepseek"],
    inks: { D: "#4d6bf0", W: "#fffaf0", e: "#1d2a6b" },
    rows: [
      "...........k....",
      ".....kkk..kDkkk.",
      "..kkkDDDkkkDkDDk",
      ".kDDDDDDDDkDDDk.",
      ".kDDDDDDDDkDDDk.",
      "kDDDDDDDDDDDDk..",
      "kDWWWDDDDDDDDk..",
      "kDWWWWDDWeDDDk..",
      "kDWWWWWDDDDDDk..",
      ".kDWWWWWDDDDk...",
      ".kDDWWDWWDDDDk..",
      "..kDDDDDDDDkk...",
      "...kDDDDDkk.....",
      "....kkkkk.......",
    ],
  },
  qwen: {
    names: ["qwen"],
    inks: { Q: "#6168f5" },
    rows: [
      "......QQQ.......",
      ".....QQQQQ......",
      "....QQQQQQQQQQ..",
      "....QQQQQQQQQQQ.",
      ".QQ..QQQQQQQQQ..",
      "QQQQ............",
      "QQQQQ......QQ...",
      ".QQQQQ....QQQQ..",
      ".QQQQQ....QQQQQ.",
      "..QQQQQ..QQQQQQQ",
      ".QQQQQQ..QQQQQQQ",
      ".QQQQQ..QQQQQQQ.",
      ".QQQQQ.QQQQQ....",
      "..QQQ..QQQQQ....",
      ".......QQQQ.....",
      "........QQ......",
    ],
  },
  antigravity: {
    names: ["antigravity", "agy"],
    inks: { Y: "#f2c23c", O: "#f2913c", R: "#ea5a45", G: "#7fc45c", T: "#4fb8b0", P: "#8a7fd8", U: "#4a92ee" },
    rows: [
      ".......kk.......",
      "......kYOk......",
      ".....kYYORk.....",
      "....kGYYORRk....",
      "....kGGYORRk....",
      "....kGGPPRRk....",
      "...kTTPPPPRPk...",
      "...kTTUPPPPPk...",
      "...kUUUkkPPUk...",
      "..kUUUUkkUUUUk..",
      "..kUUUk..kUUUk..",
      ".kUUUk....kUUUk.",
      ".kUUk......kUUk.",
      "kUUUk......kUUUk",
      ".kkk........kkk.",
    ],
  },
} satisfies Record<string, Brand>;

export type BrandName = keyof typeof BRANDS;
export const BRAND_NAMES = Object.keys(BRANDS) as BrandName[];

export function brandOf(provider: string): BrandName | null {
  return BRAND_NAMES.find((brand) => BRANDS[brand].names.some((name) => provider.includes(name))) ?? null;
}

export function brandPalette(name: BrandName, time: Time): Readonly<Record<string, string>> {
  const { inks, nightInks }: Brand = BRANDS[name];
  const night = time === "night";
  return { k: (night ? NIGHT_ICON_PALETTE : ICON_PALETTE).k!, ...inks, ...(night && nightInks) };
}

export function brandImage(name: BrandName, time: Time): string {
  return iconImage(BRANDS[name].rows, brandPalette(name, time));
}

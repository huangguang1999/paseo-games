import type { Season, Time } from "../../core/game";
import { dice } from "../../core/picture/dice";
import type { Inks } from "../../core/picture/raster";

/** Four shades of foliage, from shadow to sunlit crown. */
export type Tones = readonly [string, string, string, string];
export type Pair = readonly [shade: string, light: string];

export interface SeasonColors {
  grass: string;
  grassEdge: string;
  horizonLight: string;
  stripTop: string;
  tuftLight: string;
  tuftDark: string;
  shadow: string;
  leaf: Tones;
  youngLeaf: Tones;
  /** Optional alternate crowns chosen by tree seed: blossoms in spring, foliage in autumn. */
  crowns: readonly Tones[];
  /** Out of 10, how many broadleaf trees wear `crowns` instead of `leaf` / `youngLeaf`. */
  crownShare: number;
  needle: Tones;
  farLeaves: readonly Tones[];
  farOutline: string;
  farRidge: Pair;
  midRidge: Pair;
  hills: Pair;
  fruit: string | undefined;
  fruitLight: string;
  petals: readonly string[];
  /** Wild flowers in the grass. */
  flowers: "none" | "few" | "many";
  windowFlowers: readonly [string, string, string] | null;
  dormerGable: string;
  earthFrost: Readonly<Record<Time, string>> | null;
  bushInks: Inks;
  fallenLeaves: readonly string[];
  snow: readonly [shade: string, mid: string, light: string];
  river: {
    verge: string;
    bankLight: string;
    bankShade: string;
    water: string;
    waterEdge: string;
    ripples: readonly [string, string, string];
    bridgeShadow: string;
  };
  trail: { edge: string; fill: string; stone: string; light: string };
}

const SNOW: readonly [string, string, string] = ["#9cb0c6", "#c6d6e6", "#e6eff8"];

export const SEASONS: Readonly<Record<Season, SeasonColors>> = {
  spring: {
    grass: "#9ed85c",
    grassEdge: "#7cbc44",
    horizonLight: "#c6f08c",
    stripTop: "#ace468",
    tuftLight: "#b6ea74",
    tuftDark: "#88c64a",
    shadow: "#7cbc44",
    leaf: ["#38752c", "#509438", "#72b846", "#a2dc64"],
    youngLeaf: ["#467e30", "#62a03a", "#88c64c", "#b6e670"],
    crowns: [
      ["#b85278", "#d97298", "#f29cbc", "#ffd4e4"],
      ["#a88e9c", "#ccb4c0", "#eedde4", "#fff9fb"],
    ],
    crownShare: 4,
    needle: ["#25584a", "#35735a", "#4f946a", "#7fbf82"],
    farLeaves: [
      ["#468248", "#589a50", "#76b85e", "#98d270"],
      ["#9e5874", "#be7692", "#dc9cb4", "#f4c6d8"],
    ],
    farOutline: "#3f7044",
    farRidge: ["#82a2c6", "#a4bed8"],
    midRidge: ["#6ea394", "#8ac0ab"],
    hills: ["#98cc66", "#aee076"],
    fruit: undefined,
    fruitLight: "#ffb3a0",
    petals: ["#ec8fb4", "#fffaf0", "#ffe07a", "#f7b6d0", "#8fb0f0", "#e4573f"],
    flowers: "many",
    windowFlowers: ["#ec8fb4", "#fffaf0", "#ffe07a"],
    dormerGable: "#ee6c4a",
    earthFrost: null,
    bushInks: { g: "#488c34", G: "#8ed452", Y: "#ff9cbc" },
    fallenLeaves: [],
    snow: SNOW,
    river: {
      verge: "#6cac3e", bankLight: "#d9bd86", bankShade: "#c9a76b",
      water: "#4e98d8", waterEdge: "#326ab0", ripples: ["#cbf0fa", "#3f84c6", "#82caef"], bridgeShadow: "#315f8c",
    },
    trail: { edge: "#b08d52", fill: "#d9bd86", stone: "#c9a76b", light: "#ead7a6" },
  },
  summer: {
    grass: "#8fce5e",
    grassEdge: "#6fae45",
    horizonLight: "#b6e486",
    stripTop: "#9ad968",
    tuftLight: "#a4dc72",
    tuftDark: "#7dbf4f",
    shadow: "#6fae45",
    leaf: ["#2f6b2c", "#43873a", "#62a944", "#8fce5e"],
    youngLeaf: ["#3b7030", "#558f38", "#7bb648", "#a9da68"],
    crowns: [],
    crownShare: 0,
    needle: ["#25584a", "#35735a", "#4f946a", "#7fbf82"],
    farLeaves: [["#3f7a48", "#4f8f4d", "#6aa85a", "#86c06a"]],
    farOutline: "#3a6a42",
    farRidge: ["#7f9cc0", "#9db7d2"],
    midRidge: ["#6d9c98", "#86b3a4"],
    hills: ["#8bbf6a", "#9ccc74"],
    fruit: "#e4573f",
    fruitLight: "#ffb3a0",
    petals: ["#e4573f", "#ffe07a", "#ec8fb4", "#fffaf0", "#8fb0f0"],
    flowers: "few",
    windowFlowers: ["#e4573f", "#ffe07a", "#ec8fb4"],
    dormerGable: "#ee6c4a",
    earthFrost: null,
    bushInks: { g: "#3d7d2f", G: "#7cc04a", Y: "#ffe07a" },
    fallenLeaves: [],
    snow: SNOW,
    river: {
      verge: "#5f9c3e", bankLight: "#d9bd86", bankShade: "#c9a76b",
      water: "#4a90cf", waterEdge: "#2f64a6", ripples: ["#c4ecf8", "#3b7dbd", "#7cc3ec"], bridgeShadow: "#2f5a86",
    },
    trail: { edge: "#b08d52", fill: "#d9bd86", stone: "#c9a76b", light: "#ead7a6" },
  },
  autumn: {
    grass: "#b2a850",
    grassEdge: "#8a8038",
    horizonLight: "#d4ca74",
    stripTop: "#c2b860",
    tuftLight: "#c6bc62",
    tuftDark: "#978d3e",
    shadow: "#8a8038",
    leaf: ["#8c3818", "#b85220", "#de782c", "#f4a242"],
    youngLeaf: ["#8f621c", "#b88424", "#dca832", "#f6cc52"],
    crowns: [
      ["#8c3818", "#b85220", "#de782c", "#f4a242"],
      ["#732022", "#9e302a", "#c94a38", "#e67052"],
      ["#8f621c", "#b88424", "#dca832", "#f6cc52"],
    ],
    crownShare: 10,
    needle: ["#25584a", "#35735a", "#4f946a", "#7fbf82"],
    farLeaves: [
      ["#7e4326", "#9e592f", "#c2773c", "#de9a52"],
      ["#6e2c2b", "#8f3c36", "#b25445", "#cf725c"],
      ["#7d6228", "#9e7e32", "#bf9c42", "#dabd5a"],
    ],
    farOutline: "#5c3a24",
    farRidge: ["#8696b4", "#a6b4cc"],
    midRidge: ["#8e8368", "#aa9d7e"],
    hills: ["#b5924a", "#caa85e"],
    fruit: undefined,
    fruitLight: "#ffb3a0",
    petals: [],
    flowers: "none",
    windowFlowers: ["#d96b27", "#e6a832", "#c4452b"],
    dormerGable: "#ee6c4a",
    earthFrost: null,
    bushInks: { g: "#8c3818", G: "#d97228", Y: "#f4b842" },
    fallenLeaves: ["#d96226", "#c23b2a", "#e4a42e"],
    snow: SNOW,
    river: {
      verge: "#8a8038", bankLight: "#d4b47c", bankShade: "#bfa066",
      water: "#4382be", waterEdge: "#2b5b96", ripples: ["#bce2f0", "#3570ad", "#6fb4de"], bridgeShadow: "#2b527a",
    },
    trail: { edge: "#a68248", fill: "#d4b57e", stone: "#c29f63", light: "#e4ce9c" },
  },
  winter: {
    grass: "#b4c6d9",
    grassEdge: "#8da2b8",
    horizonLight: "#d4e2ef",
    stripTop: "#cad9e8",
    tuftLight: "#cad9e8",
    tuftDark: "#9ab0c6",
    shadow: "#8da2b8",
    leaf: ["#74889e", "#95aac0", "#b8cbe0", "#dfeaf4"],
    youngLeaf: ["#7b8fa4", "#9cb1c7", "#bfd1e4", "#e4eef7"],
    crowns: [],
    crownShare: 0,
    needle: ["#234e44", "#316654", "#488462", "#6ea876"],
    farLeaves: [["#7d90a6", "#98acc2", "#b5c7dc", "#d4e2f0"]],
    farOutline: "#5e7186",
    farRidge: ["#9cb1ca", "#cfddec"],
    midRidge: ["#aabed4", "#d6e3f0"],
    hills: ["#b6c8dc", "#dce7f3"],
    fruit: undefined,
    fruitLight: "#e6eff8",
    petals: [],
    flowers: "none",
    windowFlowers: null,
    dormerGable: "#c48c4e",
    earthFrost: { day: "#eef4fa", night: "#6c6884" },
    bushInks: { g: "#316654", G: "#488462", Y: "#6ea876" },
    fallenLeaves: [],
    snow: SNOW,
    river: {
      verge: "#9fb3c8", bankLight: "#d4e1ee", bankShade: "#aec1d6",
      water: "#8fbcd9", waterEdge: "#709ec0", ripples: ["#e6f2fa", "#7daed0", "#bedcf0"], bridgeShadow: "#6690b2",
    },
    trail: { edge: "#92a3b4", fill: "#bdb7ac", stone: "#a4a7a4", light: "#d4dde6" },
  },
};

export function crownOf(colors: SeasonColors, seed: number, young = false): Tones {
  if (colors.crownShare > 0) {
    const roll = dice(seed * 13 + 11);
    if (roll(10) < colors.crownShare) return colors.crowns[roll(colors.crowns.length)]!;
  }
  return young ? colors.youngLeaf : colors.leaf;
}

/** Bushes turn with the trees in autumn and never blossom. */
export function bushCrownOf(colors: SeasonColors, seed: number, young = false): Tones {
  if (colors.crownShare === 10) return crownOf(colors, seed, young);
  return young ? colors.youngLeaf : colors.leaf;
}

export function farCrownOf(colors: SeasonColors, seed: number): Tones {
  if (colors.farLeaves.length <= 1) return colors.farLeaves[0]!;
  const roll = dice(seed + 53);
  if (colors.farLeaves.length === 2) return roll(4) === 0 ? colors.farLeaves[1]! : colors.farLeaves[0]!;
  return colors.farLeaves[roll(colors.farLeaves.length)]!;
}


import type { Rows } from "../../core/skin/pixel-svg";
import { dice, seedOf } from "../../core/picture/dice";
import type { Inks } from "../../core/picture/raster";

/**
 * The plants, one for each agent. All drawn for this plugin. A plant stands
 * with its lowest row on the soil of its cell, which is 16 wide; tall ones
 * reach over the row behind.
 */

export const LEAF: Inks = { L: "#b6ea7c", l: "#83cc4c", g: "#4c9a3a", d: "#2f6b33", w: "#a8713a", z: "#6f4522", W: "#fffaf0", k: "#2f1a12" };

/** How a plant grows before anything hangs on it. */
export type Habit = "root" | "bush" | "stalk" | "trellis";
export type Rarity = "common" | "uncommon" | "rare" | "wonder";
export interface Plant { name: PlantName; rarity: Rarity; habit: Habit; ripe: Rows; inks: Inks; /** Before it is ripe, with buds in its own colour. */ young: Inks; /** The colours that shine by themselves at night. */ glows?: Inks }

export const SPROUT: Rows = ["...l..l...", "..lgl.gl..", "...gglg...", "....gd....", "....gd...."];
/** Seeds in the open soil. */
export const SEEDS: Rows = ["..W...W..", ".........", "....W...."];

/** Leaves without fruit: growing for the first time, or again after a harvest. `B` marks where buds come. */
export const LEAVES: Readonly<Record<Habit, Rows>> = {
  root: [
    "..l...l...l.", ".lgl.lgl.lgl", "..gl.lgB.lg.", "l..ggBgl.g..", "gl..dggggd.l", ".ggBgdggBggg", "..dgggggggd.", "....dddd....",
  ],
  bush: [
    "....lll.....", "..llggBll...", ".lgBgglggll.", ".gglggBgglg.", "lgggdgggBggl", "gBgglgggdggg", "dgggBgglgggd", ".dgggggBggd.", "..ddggggdd..", "....zwwz....",
  ],
  stalk: [
    ".....l......", "....lgl..l..", "..B..g..lgl.", ".lgl.g..g...", "...gl.g.g...", "...dgggB....", ".l...ggg..l.", "lgl..ggd.lgl", "d.gl.gd.lg.d", "...ggggggd..", "....dggd....", ".....gd.....", ".....gd.....",
  ],
  trellis: [
    "w..........w", "wwwwwwwwwwww", "wlgBl..lgl.w", "wggdglBggd.w", "w.dg.lgd.gBw", "w.Bglg.dgl.w", "wlgg.dgBggdw", "wgdglggd.glw", "w.lgBg.dgg.w", "wlgd.gBglgdw", "w.dgggggd..w", "w...ggd....w", "z....d.....z",
  ],
};
/** What stays of a harvested plant once its session is closed: cut short, and dull. */
export const STUBBLE: Rows = ["..t...t...t.", ".tT..tT..tT.", "..T.tTt..T..", "..TtTTTttT..", "...TTTTTT..."];
export const STUBBLE_INKS: Inks = { t: "#a99a5c", T: "#7d7440" };
/** Broken and brown. */
export const WITHERED: Rows = ["......qq....", "..q..qQQq...", ".qQq.Q..Qq..", ".Q.Q.Q...Q..", "...QqQ..qQ..", "....QQ......", "..q.QQ.qq...", ".qQqQQqQ.q..", "....QQQ.....", "....QQ......"];
export const WITHERED_INKS: Inks = { q: "#c79a63", Q: "#7a5a3c" };

const RIPE = {
  // ---- Common ----
  parsnip: { habit: "root", inks: { A: "#fff6dc", B: "#f2dfae", C: "#c9a565" }, ripe: [
    "..l....l....", ".lgl..lgl...", "..gg.lgg..l.", "..dgggld.lg.", "...dggd.ggd.", "....dgggd...", "...CBAABC...", "..CBAAABBC..", "..CBABABBC..", "...CBABBC...", "....CBBC....", ".....CC.....",
  ] },
  radish: { habit: "root", inks: { A: "#ffb3cd", B: "#f25a86", C: "#d6386c", D: "#a11f51" }, ripe: [
    "..lg....gl..", ".lggl..lggl.", "..dggllggd..", "...dgggggd..", "....dggd....", "...DCCCCD...", "..DCAABBCD..", "..DCABBBCD..", "..DCBBBBCD..", "...DCCCCD...", "....DWWD....",
  ] },
  potato: { habit: "bush", inks: { A: "#f4d79a", B: "#dcae62", C: "#a4743a", F: "#ffffff" }, ripe: [
    "....lF.l....", "..lggglgFl..", ".lggdgggdgl.", ".dggggdgggd.", "...dggggd...", ".AAB.dd.AAB.", "ABBBCAABABBC", "ABBCAABBBBBC", ".CCCABBBCCC.", "....CCCC....",
  ] },
  wheat: { habit: "stalk", inks: { A: "#ffe588", B: "#f0b83c", C: "#c4841f", e: "#c8a545" }, ripe: [
    "..A...A...A.", ".ABC.ABC.ABC", ".BAB.BAB.BAB", ".ABC.ABC.ABC", ".BAB.BAB.BAB", ".ABC.ABC.ABC", "..C...C...C.", "..e...e...e.", "..e.l.e.l.e.", ".lel..el.le.", "..e...e..e..", "...e..e.e...", "...ee.eee...", "....eeee....",
  ] },
  scallion: { habit: "root", inks: { A: "#ffffff", B: "#d5dcc6", C: "#a9b596" }, ripe: [
    ".l...l....l.", ".gl..gl..lg.", ".dg..gl..gd.", "..gl.gg.lg..", "..dg.gg.gd..", "...glgggg...", "...dggggd...", "....gggd....", "....AABC....", "....AABC....", "....AABC....", "....ABBC....", ".....CC.....",
  ] },
  bean: { habit: "trellis", inks: { P: "#d3f58c", p: "#93c93f" }, ripe: [
    "w..........w", "wwwwwwwwwwww", "wlgl..lgl..w", "wggdgllggd.w", "wP.g.gdPg.Pw", "wP.lgl.Pdg.P", "wpg.P.gpl.Pw", "wlggPlgggdPw", "wPdgpgd.lgpw", "wPlg.gPggd.w", "wpdggdPgl..w", "w..dggpgd..w", "z....dd....z",
  ] },
  corn: { habit: "stalk", inks: { A: "#fff09a", B: "#ffcf3f", C: "#dd9a1f" }, ripe: [
    "....l.l.l...", ".....lgl....", "..l...g...l.", ".lgl..g..lgl", ".d.gl.g.lg.d", "...ABlgl....", "..ABAgg..ll.", "..BABgglAB.l", "..gBABgABAgd", "..dggggBABg.", "....dggABAg.", ".l...ggdBgd.", "lgl..gddgd..", "d.gl.gdg....", "...ggggd....", "....dggd....",
  ] },
  tomato: { habit: "bush", inks: { A: "#ffb09a", B: "#f4503c", C: "#b8291f" }, ripe: [
    "....lgl..l..", "..lggdgggl..", ".lABgggABgl.", ".gBBCggBBCg.", "lgCCgABgCCgl", "gABggBBCgABg", "gBBCgdCgdBBC", "dgCCABggggCC", ".dggBBCdggd.", "..ddgCCgdd..", "....zwwz....",
  ] },
  // ---- Uncommon ----
  cauliflower: { habit: "root", inks: { A: "#ffffff", B: "#e9e4d2", C: "#c3bb9f" }, ripe: [
    "....AAAA....", "..lABAABAl..", ".gABAABAABg.", "lgAAABAABAgl", "ggBABAAABCgg", "dgBBABBABCgd", "dggCBCCBCggd", ".dgglggglgd.", "..dggdggdd..", "....dddd....",
  ] },
  strawberry: { habit: "bush", inks: { A: "#ff9a8c", B: "#ee3f43", C: "#a81f30", Y: "#ffe58a" }, ripe: [
    "...lgl.lgl..", ".lggdgggdgl.", "lggdglggdggl", "dgWgdggdgWgd", ".ggg.gg.ggg.", ".ABB.gg.ABB.", "AYBBCABBYBBC", "BBYBCBYBBYBC", ".BBCCBBYCBC.", "..CC.BBC.C..", "......C.....",
  ] },
  blueberry: { habit: "bush", inks: { A: "#a9c4ff", B: "#5478ea", C: "#2f45a8" }, ripe: [
    "....lggl....", "..lgABgggl..", ".lgdBCgABgl.", ".gABggdBCgg.", "lgBCgABggdgl", "gdggdBCgABgg", "gABggggdBCgd", "dBCgABgABggd", ".dggBCgBCgd.", "..ddggggdd..", "....zwwz....",
  ] },
  pepper: { habit: "bush", inks: { A: "#ff9a7a", B: "#e3352f", C: "#9d1a24" }, ripe: [
    "....lgl..l..", "..lggdgglgl.", ".lgdgglgdggl", ".dggdggdggd.", "..gABggAB.g.", "ABg.BCg.BCAB", ".BC.BC..BC.B", ".BC.B...B..C", "..C.C.w.C.C.", "......w.....", "....zwwz....",
  ] },
  eggplant: { habit: "bush", inks: { A: "#c79bf0", B: "#7b43b5", C: "#472070" }, ripe: [
    "....lggl....", "..lggdgggl..", ".lgdgglgdgl.", ".dggdggdggd.", "..ggd.gdgg..", ".ABBC.wABBC.", "ABBBCgABBBBC", "ABBBC.ABBBBC", "ABBBC.ABBBCC", ".BBC...BBCC.", "..C..w..CC..",
  ] },
  pumpkin: { habit: "root", inks: { A: "#ffcf87", B: "#f79433", C: "#cc621b" }, ripe: [
    ".....gd.....", "l...gg...lgl", "gl.BBgBB..gd", ".BBCBBBCBBg.", "ABBCABBCBBB.", "ABCAABBBCBBC", "ABCABBBBCBBC", "BBCBBBBBCBBC", "BBBCBBBCBBCC", ".BBCBBBCBCC.", "..CCCCCCCC..",
  ] },
  sunflower: { habit: "stalk", inks: { A: "#ffe873", B: "#f9b92c", C: "#8a4f22", D: "#5f3315" }, ripe: [
    "....AAAA....", "..AAABBAAA..", "..ABCCCCBA..", ".AACDCDCCAA.", ".ABCCDCDCBA.", ".ABDCCDCCBA.", ".AACCDCCDAA.", "..ABCCCCBA..", "..AAABBAAA..", "....AAAA....", ".....gd.....", ".lgl.gd.lgl.", "..dggggggd..", ".....gd.....", ".....gd.....", ".....gd.....",
  ] },
  cabbage: { habit: "root", inks: { A: "#f1ffd4", B: "#cdef9c", C: "#93cf5f" }, ripe: [
    "....BBBB....", "..CBAABBBC..", ".CBABBCBABC.", "gBABCBBBCBBg", "gBBCBAABBCBg", "gCBBBBCBBBCg", "dgCBCCBBCBgd", ".dgCBBBCCgd.", "..dggggggd..", "....dddd....",
  ] },
  // ---- Rare ----
  melon: { habit: "root", inks: { A: "#ffe3cf", B: "#ffb08e", C: "#dd7050" }, ripe: [
    "l....gg....l", "gl..CBBC..lg", ".dBBABBABBd.", ".BABBABBABC.", "BBBABBABBABC", "BABBABBABBCC", "ABBABBABBACC", "BBABBABBABBC", ".BBBABBABCC.", "..CBBABBCC..", "....CCCC....",
  ] },
  pineapple: { habit: "root", inks: { A: "#ffe07a", B: "#eda52f", C: "#a9651d" }, ripe: [
    "..l..ll..l..", "..gl.gg.lg..", ".l.glgglg.l.", ".gl.dggd.lg.", "...dggggd...", "....BABA....", "...CBCABC...", "..BABCBABC..", "..CBABCBAC..", "..BCBABCBC..", "..ABCBABCC..", ".l.BCBCBC.l.", ".gl.CCCC.lg.", "..dggddggd..",
  ] },
  grape: { habit: "trellis", inks: { A: "#dba6f5", B: "#a04fd0", C: "#5d2590" }, ripe: [
    "w.lgl..lgl.w", "wwgdwwwgdwww", "lggglgglggll", "dgdggdgdggdg", "wABAB..ABABw", "wBABBC.BABBC", "wBBABC.BBABC", "w.BABC..BABC", "w.BBC...BBCw", "w..BC....BCw", "w..C.....C.w", "w..........w", "z..........z",
  ] },
  redCabbage: { habit: "root", inks: { A: "#f0a9dd", B: "#b24a9c", C: "#74297a", D: "#4a5fa0" }, ripe: [
    "....BBBB....", ".DDBAABBBDD.", "DDBABBCBABDD", "DBABCBAACBBD", "DBBCBABBBCBD", "DCBBBBCBBBCD", ".DCBACBBACD.", "DDDCBBBCCDDD", ".DDDDDDDDDD.", "...DDDDDD...",
  ] },
  dragonfruit: { habit: "stalk", inks: { A: "#ffb0d2", B: "#f2458d", C: "#ad1c5d", E: "#c6f27a" }, ripe: [
    "....E..E....", "..E.BEEB.E..", "...BBABBB...", "E.BBABBBBE..", ".EBABBBBBC.E", "..BBBEBBBCE.", ".EBBBBBBCC..", "...BBBBCC...", "....CCCC....", ".gl..gd..lg.", ".dgl.gd.lgd.", "...dggggd...", ".....gd.....", ".....gd.....",
  ] },
  // ---- Wonders: nothing that grows in a field, so each is known at a glance. ----
  moonbell: { habit: "stalk", glows: "ABC", inks: { A: "#ffffff", B: "#bfe6ff", C: "#7fa8ee", e: "#3f8f86" }, ripe: [
    "....eeee....", "..ee.e..ee..", ".e...e....e.", ".e...e...BB.", ".BB..e..BABC", "BABC.e..BABC", "BABC.e.BABBC", "BABBCe..A.A.", ".A.A.e......", ".....e......", ".l...e...l..", ".dgl.e.lgd..", "..dggegdd...", "....dgd.....",
  ] },
  prism: { habit: "root", glows: "ABDE", inks: { A: "#f4ffff", B: "#7ff0ea", C: "#2f9fb5", D: "#e3bcff", E: "#a064e8" }, ripe: [
    ".....A......", "....ABC.....", "....ABC..D..", ".A..ABC.DEE.", "ABC.ABC.DEE.", "ABC.ABCCDEE.", "ABCCABBCDEE.", "ABBCABBCDEE.", ".BBCBBBCEE..", ".CBCCBBCEC..", "..CCCCCCC...", ".l..kkk..l..", ".dgl.k.lgd..", "...dgkgd....",
  ] },
  lantern: { habit: "stalk", glows: "AB", inks: { A: "#fff7c4", B: "#ffc93f", C: "#e2861f", e: "#8f2f3a" }, ripe: [
    "..eeeeeeee..", ".ee..ee..ee.", ".e...ee...e.", ".CC..ee..CC.", "CAAC.ee.CAAC", "CABC.ee.CABC", "BABC.ee.BABC", "CABC.ee.CABC", ".CC..ee..CC.", ".C...ee...C.", ".l...ee...l.", ".dgl.ee.lgd.", "..dggeeggd..", "....dggd....",
  ] },
} satisfies Record<string, { habit: Habit; inks: Inks; ripe: Rows; glows?: string }>;

export type PlantName = keyof typeof RIPE;

/** Every plant of a rarity, the first of them twice as often: parsnips are what most fields begin with. */
export const RARITIES: Readonly<Record<Rarity, { share: number; plants: readonly PlantName[] }>> = {
  common: { share: 60, plants: ["parsnip", "radish", "potato", "wheat", "scallion", "bean", "corn", "tomato"] },
  uncommon: { share: 25, plants: ["cauliflower", "strawberry", "blueberry", "pepper", "eggplant", "pumpkin", "sunflower", "cabbage"] },
  rare: { share: 12, plants: ["melon", "pineapple", "grape", "redCabbage", "dragonfruit"] },
  wonder: { share: 3, plants: ["moonbell", "prism", "lantern"] },
};

const RANKS = Object.keys(RARITIES) as Rarity[];
export const PLANTS: ReadonlyMap<PlantName, Plant> = new Map(RANKS.flatMap((rarity) => RARITIES[rarity].plants.map((name) => {
  const { habit, ripe, inks, glows }: { habit: Habit; ripe: Rows; inks: Inks; glows?: string } = RIPE[name];
  const shine = glows && { glows: Object.fromEntries([...glows].map((letter) => [letter, inks[letter]!])) };
  return [name, { name, rarity, habit, ripe, inks: { ...LEAF, ...inks }, young: { ...LEAF, B: inks.B ?? inks.P! }, ...shine || {} }];
})));

/** What an agent grows: by chance, and the same wherever and whenever it is looked at. */
export function plantOf(agentId: string): Plant {
  const roll = dice(seedOf(agentId));
  let at = roll(100);
  const rarity = RANKS.find((each) => (at -= RARITIES[each].share) < 0)!;
  const { plants } = RARITIES[rarity];
  return PLANTS.get(plants[Math.max(0, roll(plants.length + 1) - 1)]!)!;
}

/** Which of these agents grew the rarest plant, the first of equals. */
export function rarestOf(agentIds: readonly string[]): string | undefined {
  const rankOf = (id: string) => RANKS.indexOf(plantOf(id).rarity);
  return agentIds.reduce<string | undefined>((best, id) => (best === undefined || rankOf(id) > rankOf(best) ? id : best), undefined);
}

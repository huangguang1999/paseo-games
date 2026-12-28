import type { Rows } from "../../core/skin/pixel-svg";
import type { Inks } from "../../core/picture/raster";

/**
 * The farm's drawings, made for this plugin. Letters are colours: the shared
 * ones below, and a few that change with who or what is drawn (a person's
 * clothes, a crop). Outlines are added while painting.
 */

export const INKS: Inks = {
  k: "#2f1a12", b: "#6b3a1f", B: "#a8652f", w: "#e8bd80", y: "#eea82c", Y: "#ffe07a", g: "#3d7d2f", G: "#7cc04a",
  r: "#a82a24", R: "#e4573f", s: "#76727f", S: "#c9c6d2", W: "#fffaf0", u: "#2f64a6", U: "#7cc3ec", p: "#a23c72", P: "#ec8fb4", o: "#d9772a",
};

export const OUTLINE = "#2f1a12";

// ---- People: 10 wide, 15 tall. H/h hat, C/c shirt, F skin, T trousers, b boots. ----

const HEAD = [
  "...HHHH...",
  "..HHHHHH..",
  "hhhhhhhhhh",
  "..FFFFFF..",
  "..FkFFkF..",
  "..FFFFFF..",
];
const STAND = ["..CCCCCC..", ".CCCCCCCC.", ".FCCCCCCF.", "..cCCCCc..", "..TTTTTT..", "..TT..TT..", "..TT..TT..", "..bb..bb..", ".........."];

export const PERSON = {
  stand: [...HEAD, ...STAND],
  blink: [...HEAD.slice(0, 4), "..FFFFFF..", HEAD[5]!, ...STAND],
  walk1: [...HEAD, "..CCCCCC..", ".CCCCCCCC.", ".FCCCCCCF.", "..cCCCCc..", "..TTTTTT..", ".TT...TT..", ".TT....TT.", ".bb....bb.", ".........."],
  walk2: [...HEAD, "..CCCCCC..", ".CCCCCCCC.", ".FCCCCCCF.", "..cCCCCc..", "..TTTTTT..", "...TTTT...", "...TTTT...", "...bbbb...", ".........."],
  raise: [...HEAD, "..CCCCCCFF", ".CCCCCCCC.", ".FCCCCCC..", "..cCCCCc..", "..TTTTTT..", "..TT..TT..", "..TT..TT..", "..bb..bb..", ".........."],
  lower: ["..........", ...HEAD, "..CCCCCC..", ".CCCCCCCC.", ".FCCCCCCFF", "..cTTTTc..", "..TT..TT..", "..TT..TT..", "..bb..bb..", ".........."],
  sit: ["..........", "..........", "..........", ...HEAD, "..CCCCCC..", ".CCCCCCCC.", ".FcCCCCcF.", "..TTTTTTTT", "..TTTTTTbb", ".........."],
} as const satisfies Record<string, Rows>;

/** One look per provider, the rest shared. */
export const CLOTHES = {
  claude: { H: "#e8a35c", h: "#c97b36", C: "#d9673f", c: "#a8452a", F: "#f3c79c", T: "#4b5a86" },
  gemini: { H: "#6aa5e8", h: "#3f73bd", C: "#4f86d9", c: "#2f5aa6", F: "#f0c096", T: "#5b4636" },
  kimi: { H: "#4a4458", h: "#322d3e", C: "#8a6bd0", c: "#6148a0", F: "#f5d0ab", T: "#3d3a52" },
  deepseek: { H: "#3b6fd1", h: "#274f9c", C: "#f0ece0", c: "#c9c2ae", F: "#e8b48a", T: "#34507e" },
  other: { H: "#f0c75a", h: "#c9962e", C: "#5fa04e", c: "#3f7a36", F: "#e9b88c", T: "#6b4a30" },
  postman: { H: "#3b62b5", h: "#223f80", C: "#4a76cf", c: "#2f539c", F: "#f3c79c", T: "#2a3b66" },
} as const satisfies Record<string, Inks>;

// ---- What a person holds. ----

export const TOOLS = {
  hoe: ["SSS...", "Ss.B..", "...B..", "..B...", "..B...", ".B....", ".B...."],
  hammer: [".sssss", ".SSSSS", "...B..", "...B..", "..B...", "..B..."],
  axe: ["..SSS.", "..BSSS", "..BSS.", ".B....", ".B....", ".B...."],
  pick: [".SSSS.", "SSB.SS", "S.B..s", "..B...", "..B...", "..B..."],
  lens: [".yyy..", "yUUUy.", "yUWUy.", "yUUUy.", ".yyy..", "....bb"],
  book: ["pp.pp.", "PWWWP.", "PWWWP.", "PPPPP."],
  can: ["..ss..", "SSSSs.", "SSSSss", "sssss."],
  letter: ["WWWWWW", "WwWWwW", "WWwwWW", "wwwwww"],
  pigeon: [".SS...", "SSWSS.", ".SSSSS", "..SSs."],
  scroll: ["wWWWWw", ".WuuW.", ".WuWW.", "wWWWWw"],
} as const satisfies Record<string, Rows>;
export type Tool = keyof typeof TOOLS;

// ---- Crops, 8 wide. V/v are the crop's own colours. ----

export const CROPS = {
  seed: ["........", "........", "........", "........", "...GG...", "...gg..."],
  sprout: ["........", "........", "..G..G..", "...GG...", "...gg...", "...gg..."],
  grown: ["...G....", ".G.GG.G.", ".GGgGGg.", "..gGGg..", "...gg...", "...gg..."],
  withered: ["........", "..b.....", ".bb..b..", "..bBb...", "...Bb...", "...B...."],
} as const satisfies Record<string, Rows>;

/** The ripe crop is the project's own, so its farms are told apart at a glance. */
export const RIPE: ReadonlyArray<{ rows: Rows; inks: Inks }> = [
  { rows: ["..G..G..", "...GG...", "..VVVV..", ".VWVVVv.", ".VVVVvv.", "..Vvvv..", "...vv..."], inks: { V: "#ec8fb4", v: "#b0447c" } },
  { rows: [".G.GG.G.", "..GGGG..", "..VVVV..", "..VVVv..", "...Vv...", "...Vv...", "....v..."], inks: { V: "#f08a34", v: "#bf5c1b" } },
  { rows: ["........", "..VVVV..", ".VGGGVV.", "VGVVVGvV", "VVGGGVvv", ".VvVVvv.", "..vvvv.."], inks: { V: "#9fd66a", v: "#4f9438", G: "#c9ee94" } },
  { rows: ["....g...", "...gg...", ".VVVVVv.", "VVvVVvVv", "VVvVVvVv", "VVvVVvvv", ".Vvvvvv."], inks: { V: "#f0962f", v: "#bb5f17" } },
  { rows: ["..VVVV..", ".VVbbVV.", ".VbBBbV.", ".VVbbVv.", "..vVVv..", "...gg...", ".GGggGG."], inks: { V: "#ffcf3f", v: "#dd9a1f" } },
  { rows: ["...gg...", "..G..G..", ".VV..VV.", "VWVvVWVv", "VVvvVVvv", ".vv..vv.", "........"], inks: { V: "#e4483b", v: "#a32320" } },
];

// ---- The farm's things. ----

export const TREE: Rows = [
  "....gggggg....", "..ggGGGGGGgg..", ".gGGGYGGGGGGg.", ".gGYGGGGGGGGg.", "gGGGGGGGGgGGgg", "gGGGGGgGGGGGgg", "gGGgGGGGGGgGgg", ".gGGGGGGgGGgg.", ".ggGGgGGGGggg.",
  "..ggggGggggg..", "....gbBbgg....", ".....bBb......", ".....bBb......", "....bbBbb.....",
];
export const PINE: Rows = [
  ".....gg.....", "....gGGg....", "....gGGg....", "...gGGGgg...", "...gGGggg...", "..gGGGGggg..", "..gGGGgggg..", ".gGGGGGgggg.", ".gGGGGggggg.", "gGGGGGGggggg", "ggggggggggg.", ".....bB.....", ".....bB.....",
];
export const BUSH: Rows = ["...gggg...", ".ggGGGGgg.", "gGGGYGGGGg", "gGYGGGgGGg", "gGGGgGGGgg", ".gggggggg."];
export const ROCK: Rows = ["..SSSS..", ".SSSSSs.", "SSSSSsss", "ssssssss"];
export const STUMP: Rows = [".wwwwww.", "wBwwwwBw", "bBBBBBBb", "bBbBBbBb", ".b.bb.b."];
export const FLOWERS: ReadonlyArray<Rows> = [["R.", "g."], ["Y.", "g."], ["P.", "g."], ["W.", "g."]];
export const WEEDS: ReadonlyArray<Rows> = [
  [".g..g..", ".gg.gg.", "..gGg..", "..ggg.."],
  ["g..G..g", ".g.G.g.", ".gGGgg.", "..ggg.."],
  ["...o...", "..ogo..", ".g.g.g.", "..ggg.."],
];
export const MAILBOX: Rows = [".uuuuu.R", "uUUUUUuR", "uUUUUUuB", "uuuuuuu.", "...B....", "...B....", "...B....", "...b...."];
export const FLAG: Rows = ["bRRRR.", "bRRRRR", "bRRRR.", "bR....", "b.....", "b.....", "b.....", "b.....", "b....."];
export const RAVEN = {
  stand: ["..nnn...", ".nWnno..", ".nnnn...", "nnnnnn..", "nnnnnnn.", ".nnnn.nn", "..o.o..."],
  peck: ["........", "..nnnn..", ".nnnnnn.", "nnnnnnn.", "Wnnn..nn", "onn.....", "..o.o..."],
} as const satisfies Record<string, Rows>;
export const RAVEN_INKS: Inks = { n: "#3a3550" };
export const ALERT: Rows = ["WWWWWWW", "WWWRWWW", "WWWRWWW", "WWWRWWW", "WWWWWWW", "WWWRWWW", "WWWWWWW", "...W..."];
export const SPARKLE: Rows = ["..Y..", "..Y..", "YYWYY", "..Y..", "..Y.."];
export const SMOKE: ReadonlyArray<Rows> = [["SS", "SS"], [".SS.", "SSSS", ".SS."], [".SSS.", "SSSSS", ".SSS."]];

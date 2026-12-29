import type { Rows } from "../../core/skin/pixel-svg";
import type { Inks } from "../../core/picture/raster";

/** The fish, all drawn for this plugin. They swim to the right. */

export interface Fish { /** Out of 100 that bite. */ share: number; rows: Rows; inks: Inks }

export const FISH: readonly [Fish, ...Fish[]] = [
  // Crucian carp
  { share: 34, inks: { A: "#66733f", B: "#b3bb78", C: "#e9e6b8", k: "#2f1a12" }, rows: [
    "....AAAA...", "A..ABBBBA..", "AA.BBBBBBB.", ".ABBCBCBBkB", "AA.BCBCBBB.", "A...CCCCC..", ".....CC....",
  ] },
  // Carp
  { share: 26, inks: { A: "#b4511c", B: "#f09a3a", C: "#ffd07a", D: "#ffe3b0", w: "#ffe3b0", k: "#2f1a12" }, rows: [
    ".....AAA.....", "A...BBBBBB...", "AA.BBCBCBBB..", ".ABBCBCBCBkB.", "AA.BBCBCBBBBw", "A...DDDDDD..w", ".....A..A....",
  ] },
  // Perch
  { share: 14, inks: { A: "#2f5c34", B: "#79ad4f", D: "#e4e6a8", R: "#e4573f", k: "#2f1a12" }, rows: [
    "....A.A.A....", "A..BBABBABB..", "AA.BBABBABBB.", ".ABBBABBABBkB", "AA.DBADBADDD.", "A...DDDDDDD..", ".....R...R...",
  ] },
  // Trout
  { share: 11, inks: { A: "#3f6f7a", B: "#7fb3b0", s: "#34545e", P: "#ee8aa0", D: "#f3efe0", k: "#2f1a12" }, rows: [
    "......AA.......", "A..BBsBBsBBBB..", "AABBBBBBBBBBkB.", ".APPPPPPPPPPPPP", "AA.DDDDDDDDDD..", "A....A....A....",
  ] },
  // Catfish
  { share: 5, inks: { A: "#3d3348", B: "#6a5a7a", D: "#c3b3bf", w: "#e8d8e0", k: "#ffe07a" }, rows: [
    ".......A.......", "A..BBBBBBBBB...", "AABBBBBBBBBBBB.", ".ABBBBBBBBBkBBB", "A..BBBDDDDDBBBw", "....DDDDDDDD.w.", "......A....w...",
  ] },
  // Pufferfish
  { share: 4, inks: { A: "#c7861f", B: "#ffd04a", s: "#b06a1a", D: "#fffaf0", y: "#e09a2a", O: "#e4573f", k: "#2f1a12" }, rows: [
    "...y..y....", "..BBBBBB.y.", ".BBsBBsBB..", "yBBBBBBBkB.", "ABBBBBBBBBO", "ADDDDDDDDO.", "y.DDDDDDD..", "...DDDDD.y.", "...y..y....",
  ] },
  // Eel
  { share: 3, inks: { B: "#5a7a3a", D: "#c9d27a", k: "#ffe07a" }, rows: [
    "...BBB......BBB..", "..BBBBB....BBBkB.", ".BBD.DBB..BBDDBBB", "BBD...DBBBBD..DD.", "BD.....DBBD......", "D.......DD.......",
  ] },
  // One that exists only here
  { share: 3, inks: { A: "#7fa8ee", B: "#bfe6ff", W: "#ffffff", C: "#9a8cf0", k: "#2f3a78" }, rows: [
    "....AA......", "C..ABBBA....", "CC.BWWBBB...", ".CBBWBBBBBB.", "..BBBBBBBkB.", ".CBBBBBBBBB.", "CC.BBBBBB...", "C..ABBBA....", "....AA......",
  ] },
];

export function someFish(roll: (sides: number) => number): Fish {
  let at = roll(100);
  return FISH.find(({ share }) => (at -= share) < 0) ?? FISH[0];
}

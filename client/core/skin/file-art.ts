import { ICON_ART, type IconName } from "./icon-art";
import type { Rows } from "./pixel-svg";

/**
 * Pixel pictures for the file types Paseo shows in its file tree: a sheet of
 * paper with a two-letter label in the language's colour. Paseo draws these
 * icons without naming them, so each is known by how its outline begins.
 */

/** A 3 by 5 letter each; only what the labels below spell. */
const GLYPHS: Readonly<Record<string, Rows>> = {
  A: [".o.", "o.o", "ooo", "o.o", "o.o"], B: ["oo.", "o.o", "oo.", "o.o", "oo."], C: ["ooo", "o..", "o..", "o..", "ooo"],
  D: ["oo.", "o.o", "o.o", "o.o", "oo."], E: ["ooo", "o..", "oo.", "o..", "ooo"], F: ["ooo", "o..", "oo.", "o..", "o.."],
  G: ["ooo", "o..", "o.o", "o.o", "ooo"], H: ["o.o", "o.o", "ooo", "o.o", "o.o"], J: ["..o", "..o", "..o", "o.o", "ooo"],
  K: ["o.o", "o.o", "oo.", "o.o", "o.o"], L: ["o..", "o..", "o..", "o..", "ooo"], M: ["o.o", "ooo", "ooo", "o.o", "o.o"],
  N: ["oo.", "o.o", "o.o", "o.o", "o.o"], O: ["ooo", "o.o", "o.o", "o.o", "ooo"], P: ["ooo", "o.o", "ooo", "o..", "o.."],
  Q: ["ooo", "o.o", "o.o", "ooo", "..o"], R: ["oo.", "o.o", "oo.", "o.o", "o.o"], S: ["ooo", "o..", "ooo", "..o", "ooo"],
  T: ["ooo", ".o.", ".o.", ".o.", ".o."], U: ["o.o", "o.o", "o.o", "o.o", "ooo"], V: ["o.o", "o.o", "o.o", "o.o", ".o."],
  W: ["o.o", "o.o", "ooo", "ooo", "o.o"], X: ["o.o", "o.o", ".o.", "o.o", "o.o"], Y: ["o.o", "o.o", ".o.", ".o.", ".o."],
  Z: ["ooo", "..o", ".o.", "o..", "ooo"],
  "+": ["...", ".o.", "ooo", ".o.", "..."], "#": ["o.o", "ooo", "o.o", "ooo", "o.o"],
  "<": ["..o", ".o.", "o..", ".o.", "..o"], ">": ["o..", ".o.", "..o", ".o.", "o.."],
  "{": [".oo", ".o.", "oo.", ".o.", ".oo"], "}": ["oo.", ".o.", ".oo", ".o.", "oo."],
};

const DARK = "#3b1f14";
const LIGHT = "#fffaf0";

export interface FileType {
  /** How the icon's own path begins; no other of Paseo's file icons has one that does. */
  path: string;
  /** A label on the sheet, or a drawing of its own. */
  label?: string;
  color?: string;
  ink?: string;
  art?: IconName;
}

/** From material-icon-theme 5.32, the set Paseo 0.22 carries. A type missing here shows the plain sheet. */
export const FILE_TYPES: Readonly<Record<string, FileType>> = {
  typescript: { path: "M2 2v12h12V2zm4", label: "TS", color: "#2f6fb5" },
  javascript: { path: "M2 2v12h12V2zm6", label: "JS", color: "#f0c23a", ink: DARK },
  react: { path: "M16 12c7.444", label: "SX", color: "#1c7f99" },
  json: { path: "M560-1", label: "{}", color: "#a8690f" },
  markdown: { path: "m14 10", label: "MD", color: "#4871ad" },
  yaml: { path: "M13 9h5.5L13 3.5zM6 2h8l6 6v12c", label: "YM", color: "#b8423c" },
  toml: { path: "M4 6V4", label: "TM", color: "#80583a" },
  xml: { path: "M13 9h5.5L13 3.5zM6 2h8l6 6v12a", label: "<>", color: "#55802c" },
  html: { path: "m4 4 2", label: "<>", color: "#c44d18" },
  css: { path: "M20 18", label: "CS", color: "#7450b0" },
  sass: { path: "M27.83", label: "SA", color: "#b8407c" },
  less: { path: "M8 3a2", label: "LE", color: "#2b5f94" },
  python: { path: "M9.86 ", label: "PY", color: "#336a99" },
  go: { path: "M2 12h", label: "GO", color: "#0d7f93" },
  rust: { path: "m30 12", label: "RS", color: "#a84e28" },
  ruby: { path: "M18.04", label: "RB", color: "#b0322c" },
  java: { path: "M4 26h", label: "JV", color: "#a8452c" },
  kotlin: { path: "M2.975", label: "KT", color: "#7a45c8" },
  swift: { path: "M17.08", label: "SW", color: "#c24f22" },
  dart: { path: "M16.83", label: "DA", color: "#1f6f9c" },
  php: { path: "M12 18", label: "PH", color: "#5a63a8" },
  c: { path: "M19.56", label: "C", color: "#3a6ea8" },
  cpp: { path: "M28 14", label: "C+", color: "#2c5a94" },
  csharp: { path: "M30 14", label: "C#", color: "#4a7d32" },
  h: { path: "M18.5 ", label: "H", color: "#3a6ea8" },
  hpp: { path: "M28 6V", label: "H+", color: "#2c5a94" },
  r: { path: "M11.95", label: "R", color: "#3568a6" },
  lua: { path: "M30 6a", label: "LU", color: "#3b5fa8" },
  elixir: { path: "M12.17", label: "EX", color: "#70509a" },
  erlang: { path: "M5.207", label: "ER", color: "#a82f3a" },
  haskell: { path: "m23.92", label: "HS", color: "#6a5490" },
  ocaml: { path: "m12.01", label: "ML", color: "#a8640f" },
  scala: { path: "m6.457", label: "SC", color: "#b03434" },
  clojure: { path: "M123.4", label: "CJ", color: "#4d7d2c" },
  groovy: { path: "M19.32", label: "GV", color: "#24788c" },
  gradle: { path: "M16 10", label: "GR", color: "#17707c" },
  graphql: { path: "M6 20h", label: "GQ", color: "#b83a78" },
  terraform: { path: "m2 10 ", label: "TF", color: "#5a55b0" },
  hcl: { path: "M18 1.", label: "HC", color: "#6b6478" },
  nix: { path: "M133.3", label: "NX", color: "#3a6ab0" },
  svelte: { path: "M175.9", label: "SV", color: "#c84418" },
  vue: { path: "M1.791", label: "VU", color: "#2c7d58" },
  astro: { path: "M12.10", label: "AS", color: "#6a48c8" },
  webassembly: { path: "M22 18", label: "WA", color: "#6448c0" },
  zig: { path: "M2 8h6", label: "ZG", color: "#a8690f" },
  database: { path: "M16 24", label: "DB", color: "#8a6410" },
  image: { path: "M8.5 6", art: "picture" },
  svg: { path: "M29.16", art: "picture" },
  console: { path: "M2 2a1", art: "terminal" },
  lock: { path: "M25 12", art: "lock" },
  settings: { path: "M19.43", art: "gear" },
};

export const SHEET: Rows = ICON_ART.paper;
/** The label hangs over the sheet's lower right corner and ends where the sheet does. */
const LABEL = { right: 14, top: 8 } as const;

/** The label alone, on the 16 by 16 grid; the sheet shows behind it. */
export function labelRows(label: string): Rows {
  const letters = [...label].map((letter) => GLYPHS[letter]!);
  const width = letters.length * 4 + 1;
  const left = LABEL.right + 1 - width;
  const inner = [0, 1, 2, 3, 4].map((row) => `b${letters.map((rows) => rows[row]!.replaceAll(".", "b")).join("b")}b`);
  const box = ["b".repeat(width), ...inner, "b".repeat(width)];
  const blank = ".".repeat(16);
  return Array.from({ length: 16 }, (_, y) => {
    const row = box[y - LABEL.top];
    return row ? `${".".repeat(left)}${row}`.padEnd(16, ".") : blank;
  });
}

export function labelPalette({ color, ink }: FileType): Readonly<Record<string, string>> {
  return { b: color!, o: ink ?? LIGHT };
}

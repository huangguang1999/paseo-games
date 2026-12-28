import type { Rows } from "./pixel-svg";

/**
 * Drawings made from another: the same thing with a mark on it or in other
 * colours. Icons that can stand side by side need drawings of their own.
 */

/** A glass with room for a sign, which the search icon's has not. */
const LENS: Rows = [
  "...kkkkkk.......",
  ".kkyyyyyykk.....",
  ".kyUUUUUUyk.....",
  "kyUWWWWWWUyk....",
  "kyUWWWWWWUyk....",
  "kyUWWWWWWUyk....",
  "kyUWWWWWWUyk....",
  "kyUWWWWWWUyk....",
  "kyUWWWWWWUyk....",
  ".kyUUUUUUyk.....",
  ".kkyyyyyykkk....",
  "...kkkkkkkbBk...",
  "..........kbBk..",
  "...........kbBk.",
  "............kbk.",
  ".............k..",
];
const PLUS_SIGN: Rows = ["..uu..", "..uu..", "uuuuuu", "uuuuuu", "..uu..", "..uu.."];
const MINUS_SIGN: Rows = ["uuuuuu", "uuuuuu"];

/** Marks laid over the lower right corner. */
const PLUS: Rows = ["..kkkk..", "..kGgk..", "kkkGgkkk", "kGGGGGGk", "kggGgggk", "kkkGgkkk", "..kGgk..", "..kkkk.."];
const MINUS: Rows = ["kkkkkkkk", "kRRRRRRk", "krrrrrrk", "kkkkkkkk"];
const UP: Rows = ["...kk...", "..kGGk..", ".kGGGGk.", "kGGGGGGk", "kkkGgkkk", "..kGgk..", "..kGgk..", "..kkkk.."];

/** Marks on a shield or a badge. */
const TICK: Rows = ["......WW", ".....WWW", "WW..WWW.", "WWWWWW..", ".WWWW...", "..WW...."];
const BANG: Rows = ["WW", "WW", "WW", "WW", "..", "WW", "WW"];
const SLASH: Rows = ["WW......", "WWW.....", ".WWW....", "..WWW...", "...WWW..", "....WWW.", ".....WW."];
const DOTS: Rows = ["WW.WW.WW", "WW.WW.WW"];
const CROSS: Rows = ["..WW..", "..WW..", "WWWWWW", "WWWWWW", "..WW..", "..WW.."];
const QUESTION: Rows = [".WWWW.", "WW..WW", "....WW", "...WW.", "..WW..", "......", "..WW.."];

const stamp = (rows: Rows, mark: Rows, left: number, top: number): Rows => rows.map((row, y) =>
  [...row].map((under, x) => { const over = mark[y - top]?.[x - left]; return over && over !== "." ? over : under; }).join(""));
const tint = (rows: Rows, to: Readonly<Record<string, string>>): Rows => rows.map((row) => [...row].map((letter) => to[letter] ?? letter).join(""));
const mirror = (rows: Rows): Rows => rows.map((row) => [...row].reverse().join(""));

/** A mark in the lower right corner; the drawing is first centred on the whole grid, as it will be shown. */
function corner(rows: Rows, mark: Rows): Rows {
  const blank = ".".repeat(16);
  const top = Math.floor((16 - rows.length) / 2);
  return stamp(Array.from({ length: 16 }, (_, y) => rows[y - top] ?? blank), mark, 8, 16 - mark.length);
}

type Base = Readonly<Record<"shield" | "folder" | "copy" | "paper" | "archive" | "pull" | "fork" | "refresh" | "cross-badge", Rows>>;

export function variantsOf(drawn: Base) {
  // Without its emblem and shine, a shield has room for a mark.
  const shield = drawn.shield.map((row) => [...row].map((letter, x) => ("yYW".includes(letter) ? (x < 8 ? "U" : "u") : letter)).join(""));
  const disc = tint(drawn["cross-badge"], { W: "R" });
  return {
    "zoom-in": stamp(LENS, PLUS_SIGN, 3, 3),
    "zoom-out": stamp(LENS, MINUS_SIGN, 3, 5),
    "shield-check": stamp(tint(shield, { U: "G", u: "g" }), TICK, 4, 3),
    "shield-plus": stamp(tint(shield, { U: "y", u: "o" }), CROSS, 5, 3),
    "shield-alert": stamp(tint(shield, { U: "y", u: "o" }), BANG, 7, 3),
    "shield-off": stamp(tint(shield, { U: "R", u: "r" }), SLASH, 4, 3),
    "shield-dots": stamp(shield, DOTS, 4, 5),
    "shield-question": stamp(tint(shield, { U: "s", u: "s" }), QUESTION, 5, 3),
    "chest-plus": corner(drawn.folder, PLUS),
    "chest-minus": corner(drawn.folder, MINUS),
    "paper-plus": corner(drawn.paper, PLUS),
    "copy-plus": corner(drawn.copy, PLUS),
    unarchive: corner(drawn.archive, UP),
    "pull-closed": tint(drawn.pull, { G: "R", g: "r", U: "R", u: "r", y: "r" }),
    "pull-draft": tint(drawn.pull, { G: "S", g: "s", R: "S", r: "s", U: "S", u: "s", y: "s" }),
    merge: tint(drawn.fork, { G: "P", g: "p" }),
    "refresh-back": mirror(drawn.refresh),
    "alert-badge": stamp(disc, BANG, 7, 4),
  } satisfies Record<string, Rows>;
}

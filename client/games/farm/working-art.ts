/**
 * What moves while an agent works: drops falling from a watering can, and a
 * line of running water. Drawn on the icons' 16 by 16 grid, in their colours.
 * Every frame is drawn by hand; the can itself holds still, for a turned or
 * slanted copy of a pixel drawing looks like a stretched picture.
 */

/**
 * The drops' way down. The can stands on the line most icons stand on, and the
 * drops land there too, so it lines up with what is beside it. The first frame
 * is also the still picture for readers who ask for less motion.
 */
export const POUR_FRAMES = [
  [
    "................",
    "................",
    "................",
    "........kkkkk...",
    ".......kS...Sk..",
    ".......kk...kk..",
    "kkk...kkkkkkkkk.",
    "kUUk..kSWSSSSsk.",
    "kUSSk.kSWSSSSsk.",
    ".kkSSkkSWSSSSsk.",
    "Um.kSSSSSSSSSsk.",
    "mu..kkkSSSSSSsk.",
    "...Um.kssssssk..",
    "...mu.kkkkkkkk..",
    "................",
    "................",
  ],
  [
    "................",
    "................",
    "................",
    "........kkkkk...",
    ".......kS...Sk..",
    ".......kk...kk..",
    "kkk...kkkkkkkkk.",
    "kUUk..kSWSSSSsk.",
    "kUSSk.kSWSSSSsk.",
    ".kkSSkkSWSSSSsk.",
    "...kSSSSSSSSSsk.",
    "Um..kkkSSSSSSsk.",
    "mu....kssssssk..",
    "..UmmUkkkkkkkk..",
    "................",
    "................",
  ],
  [
    "................",
    "................",
    "................",
    "........kkkkk...",
    ".......kS...Sk..",
    ".......kk...kk..",
    "kkk...kkkkkkkkk.",
    "kUUk..kSWSSSSsk.",
    "kUSSk.kSWSSSSsk.",
    ".kkSSkkSWSSSSsk.",
    "...kSSSSSSSSSsk.",
    "....kkkSSSSSSsk.",
    "Um....kssssssk..",
    "mu....kkkkkkkk..",
    "................",
    "................",
  ],
  [
    "................",
    "................",
    "................",
    "........kkkkk...",
    ".......kS...Sk..",
    ".......kk...kk..",
    "kkk...kkkkkkkkk.",
    "kUUk..kSWSSSSsk.",
    "kUSSk.kSWSSSSsk.",
    ".kkSSkkSWSSSSsk.",
    "U..kSSSSSSSSSsk.",
    "....kkkSSSSSSsk.",
    "......kssssssk..",
    "UmmU..kkkkkkkk..",
    "................",
    "................",
  ],
] as const;

/** The grid's row that both the can and its drops stand on. */
export const GROUND_ROW = 13;

/** One wave of running water, which repeats along the line. Its length is even: it moves two pixels a step. */
export const WATER = [
  "mmmUUUmmmmmm",
  "UUmmmmmmUUUm",
  "uuuuuuuuuuuu",
] as const;

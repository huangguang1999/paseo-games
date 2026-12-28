/** Turns a pixel drawing into an SVG image: one rectangle per run of equal pixels, so it stays sharp at every scale. */

export type Rows = readonly string[];

const GRID = 16;

function runs(rows: Rows, colorOf: (letter: string) => string | undefined, top: number, left = 0): string {
  const byColor = new Map<string, string>();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const letter = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === letter) end += 1;
      const color = colorOf(letter);
      if (color) byColor.set(color, `${byColor.get(color) ?? ""}M${x + left} ${y + top}h${end - x}v1h-${end - x}z`);
      x = end;
    }
  });
  return [...byColor].map(([color, path]) => `<path fill='${color}' d='${path}'/>`).join("");
}

function document(width: number, height: number, body: string): string {
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}' shape-rendering='crispEdges'>${body}</svg>`;
}

function dataUri(width: number, height: number, body: string): string {
  return `url("data:image/svg+xml,${document(width, height, body).replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
}

const icon = (rows: Rows, palette: Readonly<Record<string, string>>) => runs(rows, (letter) => palette[letter], Math.floor((GRID - rows.length) / 2));

/** One 16 by 16 icon; a drawing with fewer rows is centred. */
export function iconImage(rows: Rows, palette: Readonly<Record<string, string>>): string {
  return dataUri(GRID, GRID, icon(rows, palette));
}

/** The same icon as an SVG document, turned by quarters. */
export function iconSvg(rows: Rows, palette: Readonly<Record<string, string>>, turn = 0): string {
  const body = icon(rows, palette);
  return document(GRID, GRID, turn ? `<g transform='rotate(${turn} ${GRID / 2} ${GRID / 2})'>${body}</g>` : body);
}

/** The frames of an animation side by side, each on its own 16 by 16 grid. */
export function filmImage(frames: readonly Rows[], palette: Readonly<Record<string, string>>): string {
  return dataUri(GRID * frames.length, GRID, frames.map((rows, at) => runs(rows, (letter) => palette[letter], 0, GRID * at)).join(""));
}

/** A drawing of any size that repeats; `turned` lays its rows down the page instead of across it. */
export function tileImage(rows: Rows, palette: Readonly<Record<string, string>>, turned = false): string {
  const drawn = turned ? [...rows[0]!].map((_, x) => rows.map((row) => row[x]!).join("")) : rows;
  return dataUri(drawn[0]!.length, drawn.length, runs(drawn, (letter) => palette[letter], 0));
}

export interface WoodColors { outline: string; wood: string; woodLight: string; woodShade: string }

/** The frame's side in pixels, and how much of it is wood. */
export const FRAME = { size: 42, border: 7 } as const;

/** A wooden frame for `border-image`: outlined, lit from the top left, with grain and a nail in each corner. */
export function frameImage(colors: WoodColors): string {
  const { size, border } = FRAME;
  const palette: Record<string, string> = { d: colors.outline, m: colors.wood, l: colors.woodLight, s: colors.woodShade, n: "#ffd76a" };
  const grid: string[][] = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_unused, x) => {
    const right = size - 1 - x;
    const bottom = size - 1 - y;
    const depth = Math.min(x, y, right, bottom);
    if (depth >= border || ((x === 0 || right === 0) && (y === 0 || bottom === 0))) return ".";
    const lit = Math.min(x, y) <= Math.min(right, bottom);
    if (depth === 0 || depth === border - 1) return "d";
    if (depth === 1) return lit ? "l" : "m";
    if (depth === border - 2) return lit ? "s" : "l";
    const along = depth === y || depth === bottom ? x : y;
    if ((along * 7 + depth * 13) % 19 < 3) return "s";
    return (along * 5 + depth * 11) % 23 < 2 ? "l" : "m";
  }));
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4], [size - 4, size - 4]] as const) {
    grid[y]![x] = "n";
    grid[y + 1]![x] = "d";
    grid[y + 1]![x + 1] = "d";
    grid[y]![x + 1] = "d";
  }
  return dataUri(size, size, runs(grid.map((row) => row.join("")), (letter) => palette[letter], 0));
}

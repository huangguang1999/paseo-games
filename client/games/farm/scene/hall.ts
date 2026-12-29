import { cabinetHeight, cabinetWidth, HALL, type Cabinet, type Season, type Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { plantOf, rarestOf } from "../plants";
import { SEASONS } from "../seasons";
import { INKS, OUTLINE, SPARKLE } from "../sprites";
import { countBadgeAt } from "./counter";
import { CELL, growth } from "./field";

const WALL = { light: "#efe0b8", dark: "#e6d3a4", flower: "#d8bf86" } as const;
const WOOD = { light: "#dba05c", body: "#9a5a28", dark: "#74401c", board: "#a8652f", edge: "#c98a4a" } as const;
/** The boards at the foot of the picture, on which the cabinets' legs stand. */
const BOARDS = 6;
const WINDOW = 24;

function wall(raster: Raster, height: number): void {
  raster.rect(0, 0, raster.width, height, WALL.light);
  for (let x = 3; x < raster.width; x += 12) {
    raster.rect(x, 0, 5, height, WALL.dark);
    for (let y = 6; y < height - 3; y += 14) for (const [dx, dy] of [[8, 0], [7, 1], [9, 1], [8, 2]] as const) raster.dot(x + dx, y + dy, WALL.flower);
  }
}

function boards(raster: Raster, top: number): void {
  raster.rect(0, top, raster.width, BOARDS, WOOD.board);
  raster.rect(0, top, raster.width, 1, WOOD.edge);
  raster.rect(0, top + BOARDS - 1, raster.width, 1, WOOD.dark);
  for (let x = 9; x < raster.width; x += 23) raster.rect(x, top + 1, 1, BOARDS - 2, WOOD.dark);
}

function windowAt(raster: Raster, x: number, y: number, season: Season): void {
  raster.rect(x, y, WINDOW, WINDOW, OUTLINE);
  raster.rect(x + 1, y + 1, WINDOW - 2, WINDOW - 2, WOOD.light);
  raster.rect(x + 3, y + 3, 18, 18, "#9fdcf4");
  raster.rect(x + 3, y + 14, 18, 7, SEASONS[season].grass);
  raster.rect(x + 5, y + 5, 4, 2, "#fffdf6");
  raster.rect(x + 12, y + 7, 6, 2, "#fffdf6");
  raster.rect(x + 11, y + 3, 2, 18, WOOD.light);
  raster.rect(x + 3, y + 11, 18, 1, WOOD.light);
}

function cabinet(raster: Raster, { x, columns, shelves }: Cabinet, top: number): void {
  const [width, height] = [cabinetWidth(columns), cabinetHeight(shelves)];
  raster.rect(x, top, width, height, OUTLINE);
  raster.rect(x + 1, top + 1, width - 2, height - 2, WOOD.body);
  raster.rect(x + 1, top + 1, width - 2, 1, WOOD.light);
  raster.rect(x + 1, top + 1, 1, height - 2, WOOD.light);
  for (const leg of [x + 2, x + width - 6]) {
    raster.rect(leg, top + height - 1, 4, 7, OUTLINE);
    raster.rect(leg + 1, top + height - 1, 2, 6, WOOD.dark);
  }
  for (let shelf = 0; shelf < shelves; shelf += 1) {
    const [left, y, inside] = [x + 3, top + HALL.top + shelf * HALL.shelf, width - 6];
    raster.rect(left, y, inside, HALL.shelf - 3, "#fdf0cd");
    raster.rect(left, y, inside, 2, "#d9c08c");
    raster.rect(left, y + HALL.shelf - 6, inside, 3, "#f1dca8");
    raster.rect(left, y + HALL.shelf - 3, inside, 1, OUTLINE);
    raster.rect(left, y + HALL.shelf - 2, inside, 1, "#c48140");
    // Light on the glass.
    for (const glint of [x + width - 14, x + width - 9]) for (let at = 0; at < 6; at += 1) raster.dot(glint - at, y + 3 + at, "#ffffff");
  }
}

/** A clay pot, 12 wide; its plant stands 6 above the shelf. */
function pot(raster: Raster, center: number, bottom: number): void {
  raster.rect(center - 6, bottom - 7, 12, 3, OUTLINE);
  raster.rect(center - 5, bottom - 6, 10, 1, "#e58a4a");
  raster.rect(center - 5, bottom - 4, 10, 4, OUTLINE);
  raster.rect(center - 4, bottom - 5, 8, 4, "#c0662f");
  raster.rect(center - 4, bottom - 5, 2, 3, "#e58a4a");
  raster.rect(center - 3, bottom - 1, 6, 1, "#8a431d");
}

/** What a place is remembered by: the rarest plant its agents grew, or an empty pot. */
function potted(raster: Raster, agents: readonly string[], center: number, bottom: number): void {
  pot(raster, center, bottom);
  const id = rarestOf(agents);
  if (id === undefined) return;
  growth(raster, { id, stage: "ready", open: true }, center - CELL / 2, bottom - 6);
  if (plantOf(id).rarity === "wonder") raster.sprite(SPARKLE, center + 5, bottom - 23, INKS);
  countBadgeAt(raster, agents.length, center + 5, bottom - 8);
}

export function paintHall(raster: Raster, cabinets: readonly Cabinet[], time: Time, season: Season): void {
  const floor = raster.height - BOARDS;
  wall(raster, floor);
  boards(raster, floor);
  const end = Math.max(...cabinets.map(({ x, columns }) => x + cabinetWidth(columns)));
  for (let x = end + 10; x + WINDOW + 6 < raster.width; x += 60) windowAt(raster, x, HALL.head + 2, season);
  for (const each of cabinets) {
    const top = raster.height - HALL.foot - cabinetHeight(each.shelves);
    cabinet(raster, each, top);
    each.cells.forEach((agents, at) => {
      const [column, shelf] = [at % each.columns, Math.floor(at / each.columns)];
      potted(raster, agents, each.x + HALL.side + column * HALL.cell + HALL.cell / 2, top + (shelf + 1) * HALL.shelf);
    });
  }
  if (time === "night") raster.night();
}

export function prizeOf(agents: readonly string[]): string | null {
  const id = rarestOf(agents);
  return id === undefined ? null : plantOf(id).name;
}

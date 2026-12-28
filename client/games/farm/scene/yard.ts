import { STRIP } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import type { Tasks } from "../../../core/world/place";
import { INKS, MAILBOX, OUTLINE } from "../sprites";
import { countBadge } from "./counter";

/** What is written to the agents and what they still have to do stands at the left end, before the pigeons. */
export const YARD = 30;
export const MAIL = { x: 1, width: 11 } as const;
export const BOARD = { x: 13, width: 17 } as const;
const GROUND = STRIP.height - 4;
/** The board holds two columns of notes; a longer list is told in tenths. */
const NOTES = 10;

export function mailbox(raster: Raster, letters: number): void {
  const [x, y] = [MAIL.x + 1, GROUND - 13];
  raster.rect(x + 3, y + 7, 3, 6, OUTLINE);
  raster.rect(x + 4, y + 7, 1, 6, "#a8652f");
  raster.sprite(MAILBOX.slice(0, 4), x, y + 3, INKS, { outline: OUTLINE });
  // One letter looks out.
  raster.rect(x + 1, y - 1, 6, 5, OUTLINE);
  raster.rect(x + 2, y, 4, 4, "#fffaf0");
  raster.dot(x + 3, y + 1, "#c9b98f");
  raster.dot(x + 4, y + 1, "#c9b98f");
  countBadge(raster, letters, x + 4, y - 9);
}

export function noticeBoard(raster: Raster, { done, total }: Tasks): void {
  const [x, y, width, height] = [BOARD.x, GROUND - 20, BOARD.width, 15];
  for (const post of [x + 2, x + width - 4]) {
    raster.rect(post - 1, y + height - 1, 4, GROUND - y - height + 1, OUTLINE);
    raster.rect(post, y + height - 1, 2, GROUND - y - height + 1, "#8a5426");
  }
  raster.rect(x, y, width, height, OUTLINE);
  raster.rect(x + 1, y + 1, width - 2, height - 2, "#b9783a");
  raster.rect(x + 2, y + 2, width - 4, height - 4, "#fff0c2");
  const notes = Math.min(NOTES, total);
  const struck = total <= NOTES ? done : Math.floor(done * NOTES / total);
  for (let note = 0; note < notes; note += 1) {
    const [left, top] = [x + 3 + Math.floor(note / 5) * 6, y + 3 + (note % 5) * 2];
    raster.rect(left, top, 5, 1, note < struck ? "#4f9438" : "#d8bf8a");
  }
}

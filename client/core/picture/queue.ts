/** Painting a whole map at once would hold up a phone's touches, so its pictures are painted a few at a time. */
const waiting = new Map<() => void, number>();
let running = false;
/** Leaves half of a frame to everything else. */
const SLICE_MS = 8;

function takeFirst(): () => void {
  const [work] = [...waiting].reduce((first, each) => (each[1] < first[1] ? each : first));
  waiting.delete(work);
  return work;
}

function next(): void {
  running = waiting.size > 0;
  if (!running) return;
  // Asked for before the work, so that a picture that fails does not hold up the others.
  setTimeout(next, 0);
  const end = Date.now() + SLICE_MS;
  do takeFirst()(); while (waiting.size > 0 && Date.now() < end);
}

/** Runs `work` when its turn comes, the lowest `turn` first. Returns how to give the turn up. */
export function soon(turn: number, work: () => void): () => void {
  waiting.set(work, turn);
  if (!running) {
    running = true;
    setTimeout(next, 0);
  }
  return () => { waiting.delete(work); };
}

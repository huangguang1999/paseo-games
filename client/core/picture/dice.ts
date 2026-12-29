/** A steady number for a name, so a place looks the same every time. */
export function seedOf(text: string): number {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at += 1) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  return hash >>> 0;
}

/** Steady pseudo-random numbers from a seed. */
export function dice(seed: number): (sides: number) => number {
  // Only 32 bits of a seed count, and nothing ever comes of 0.
  let state = seed | 0 || 1;
  return (sides) => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) % sides;
  };
}

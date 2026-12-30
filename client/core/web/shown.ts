const EVERY = 5000;

/** Calls `act` every few seconds while the reader has something before them whose test ID begins with `name`, for what nothing tells of when it changes. */
export function whileShown(name: string, act: () => void): () => void {
  const timer = setInterval(() => { if (!document.hidden && document.querySelector(`[data-testid^="${name}"]`)) act(); }, EVERY);
  return () => clearInterval(timer);
}

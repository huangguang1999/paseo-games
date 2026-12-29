import { base64Of } from "../picture/base64";

export type SoundKind = "permission" | "finished" | "error";

/** An agent or a workspace, and why it waits for the reader, if it does. */
export interface Caller { id: string; reason: SoundKind | null }

export interface Hearing {
  reasons: ReadonlyMap<string, SoundKind | null>;
  lastPlayed: number;
}

export const NEW_HEARING: Hearing = { reasons: new Map(), lastPlayed: Number.NEGATIVE_INFINITY };
export const SOUND_GAP = 1500;

const BY_WEIGHT: readonly SoundKind[] = ["error", "permission", "finished"];

/** One seen for the first time says nothing, whatever it waits for. Changes at one moment share one sound, and one too soon after another is dropped. */
export function hearAttention(callers: readonly Caller[], held: Hearing, now: number): { hearing: Hearing; cue: SoundKind | null } {
  const changed = new Set(callers.filter(({ id, reason }) => held.reasons.has(id) && held.reasons.get(id) !== reason).map(({ reason }) => reason));
  const loudest = BY_WEIGHT.find((kind) => changed.has(kind)) ?? null;
  const cue = now - held.lastPlayed >= SOUND_GAP ? loudest : null;
  return { hearing: { reasons: new Map(callers.map(({ id, reason }) => [id, reason])), lastPlayed: cue ? now : held.lastPlayed }, cue };
}

/** Tones by their frequency and how many seconds they last. */
const MELODIES: Readonly<Record<SoundKind, ReadonlyArray<readonly [number, number]>>> = {
  permission: [[494, 0.16], [622, 0.2]], finished: [[440, 0.11], [554, 0.11], [698, 0.18]], error: [[220, 0.18], [165, 0.24]],
};

export const SAMPLE_RATE = 11025;
const AMPLITUDE = 48;

/** Each tone a soft triangle, faded in and out. */
function samplesOf(kind: SoundKind): readonly number[] {
  const fade = Math.round(0.012 * SAMPLE_RATE);
  return MELODIES[kind].flatMap(([frequency, seconds]) => {
    const length = Math.round(seconds * SAMPLE_RATE);
    return Array.from({ length }, (_, at) => {
      const triangle = 2 / Math.PI * Math.asin(Math.sin(2 * Math.PI * frequency * at / SAMPLE_RATE));
      return Math.round(128 + AMPLITUDE * triangle * Math.max(0, Math.min(1, at / fade, (length - at - 1) / fade)));
    });
  });
}

/** One channel of single bytes behind the header every player knows. */
export function wavOf(kind: SoundKind): Uint8Array {
  const samples = samplesOf(kind);
  const text = (name: string) => [...name].map((letter) => letter.charCodeAt(0));
  const four = (value: number) => [value & 255, (value >> 8) & 255, (value >> 16) & 255, value >>> 24];
  return Uint8Array.from([
    ...text("RIFF"), ...four(36 + samples.length), ...text("WAVEfmt "), ...four(16), 1, 0, 1, 0, ...four(SAMPLE_RATE), ...four(SAMPLE_RATE), 1, 0, 8, 0,
    ...text("data"), ...four(samples.length), ...samples,
  ]);
}

export function soundOf(kind: SoundKind): { base64: string; mimeType: "audio/wav" } {
  return { base64: base64Of(wavOf(kind)), mimeType: "audio/wav" };
}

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

interface Tone { frequency: number; seconds: number }

const MELODIES: Readonly<Record<SoundKind, readonly Tone[]>> = {
  permission: [{ frequency: 494, seconds: 0.16 }, { frequency: 622, seconds: 0.2 }],
  finished: [{ frequency: 440, seconds: 0.11 }, { frequency: 554, seconds: 0.11 }, { frequency: 698, seconds: 0.18 }],
  error: [{ frequency: 220, seconds: 0.18 }, { frequency: 165, seconds: 0.24 }],
};

export const SAMPLE_RATE = 11025;
const AMPLITUDE = 48;

function ascii(view: DataView, at: number, text: string): void {
  for (let index = 0; index < text.length; index += 1) view.setUint8(at + index, text.charCodeAt(index));
}

function samplesOf(kind: SoundKind): Uint8Array {
  const tones = MELODIES[kind];
  const samples = new Uint8Array(tones.reduce((sum, tone) => sum + Math.round(tone.seconds * SAMPLE_RATE), 0));
  let at = 0;
  for (const tone of tones) {
    const length = Math.round(tone.seconds * SAMPLE_RATE);
    const fade = Math.round(0.012 * SAMPLE_RATE);
    for (let index = 0; index < length; index += 1) {
      const phase = 2 * Math.PI * tone.frequency * index / SAMPLE_RATE;
      const triangle = 2 / Math.PI * Math.asin(Math.sin(phase));
      const envelope = Math.min(1, index / fade, (length - index - 1) / fade);
      samples[at + index] = Math.round(128 + AMPLITUDE * triangle * Math.max(0, envelope));
    }
    at += length;
  }
  return samples;
}

export function wavOf(kind: SoundKind): Uint8Array {
  const samples = samplesOf(kind);
  const bytes = new Uint8Array(44 + samples.length);
  const view = new DataView(bytes.buffer);
  ascii(view, 0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  ascii(view, 8, "WAVE");
  ascii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  ascii(view, 36, "data");
  view.setUint32(40, samples.length, true);
  bytes.set(samples, 44);
  return bytes;
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function base64Of(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 3) {
    const a = bytes[at]!;
    const b = bytes[at + 1];
    const c = bytes[at + 2];
    text += BASE64[a >> 2]! + BASE64[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    text += b === undefined ? "=" : BASE64[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    text += c === undefined ? "=" : BASE64[c & 63]!;
  }
  return text;
}

export function soundOf(kind: SoundKind): { base64: string; mimeType: "audio/wav" } {
  return { base64: base64Of(wavOf(kind)), mimeType: "audio/wav" };
}

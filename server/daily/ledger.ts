import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { dayLedger, type DayLedger } from "../../shared/daily";

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const stored = z.object({ since: dateKey.nullable(), days: z.record(dateKey, dayLedger.omit({ date: true })) });
type Stored = z.infer<typeof stored>;
type StoredDay = Omit<DayLedger, "date">;

export interface LedgerDelta extends Partial<StoredDay> { provider?: string }
export interface LedgerView { since: string | null; today: string; days: DayLedger[] }

const EMPTY: Stored = { since: null, days: {} };
const blank = (): StoredDay => ({ completed: 0, failed: 0, added: 0, removed: 0, outputTokens: 0, agents: 0, archived: 0, providers: {} });
const pad = (value: number) => String(value).padStart(2, "0");

export function localDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDay(state: Stored, date: string, delta: LedgerDelta): Stored {
  const previous = state.days[date] ?? blank();
  const { provider, ...numbers } = delta;
  const next = { ...previous };
  for (const key of ["completed", "failed", "added", "removed", "outputTokens", "agents", "archived"] as const) {
    next[key] += numbers[key] ?? 0;
  }
  if (provider) {
    const before = Object.hasOwn(previous.providers, provider) ? previous.providers[provider]! : 0;
    next.providers = { ...previous.providers, [provider]: before + (numbers.completed ?? 0) + (numbers.failed ?? 0) };
  }
  const days = Object.fromEntries(Object.entries({ ...state.days, [date]: next }).sort(([a], [b]) => b.localeCompare(a)).slice(0, 400));
  return { since: state.since ?? date, days };
}

function daysSince(date: Date, count: number): string {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - count + 1);
  return localDay(start);
}

/** One small file of numbers by day. Writes wait for one another, and a file that cannot be read is put aside rather than lost. */
export function createLedger({ home, now, log }: { home: string; now: () => Date; log: (error: unknown) => void }) {
  const path = join(home, "plugin-data", "paseo-games", "ledger.json");
  let state: Stored | undefined;
  let loading: Promise<Stored> | undefined;
  let queue = Promise.resolve();

  async function load(): Promise<Stored> {
    if (state) return state;
    loading ??= read().then((value) => { state = value; return value; }).finally(() => { loading = undefined; });
    return loading;
  }

  async function read(): Promise<Stored> {
    let text: string;
    try {
      text = await readFile(path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return EMPTY;
      throw error;
    }
    try {
      return stored.parse(JSON.parse(text));
    } catch {
      await rename(path, join(home, "plugin-data", "paseo-games", "ledger.broken.json"));
      return EMPTY;
    }
  }

  async function record(date: string, delta: LedgerDelta): Promise<void> {
    queue = queue.then(async () => {
      const next = addDay(await load(), date, delta);
      await mkdir(join(home, "plugin-data", "paseo-games"), { recursive: true });
      const temporary = `${path}.${process.pid}.tmp`;
      await writeFile(temporary, JSON.stringify(next), "utf8");
      await rename(temporary, path);
      state = next;
    }).catch(log);
    return queue;
  }

  async function list(count: number): Promise<LedgerView> {
    await queue;
    const today = localDay(now());
    try {
      const current = await load();
      const first = daysSince(now(), count);
      const days = Object.entries(current.days).filter(([date]) => date >= first)
        .map(([date, day]) => ({ date, ...day })).sort((a, b) => b.date.localeCompare(a.date));
      return { since: current.since, today, days };
    } catch (error) {
      log(error);
      return { since: null, today, days: [] };
    }
  }

  return { path, record, list };
}

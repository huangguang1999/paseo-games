import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const two = (value: number) => String(value).padStart(2, "0");
export const localDay = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

const schedule = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["active", "paused", "completed"]),
  nextRunAt: z.string().nullable(),
  lastRunAt: z.string().nullable(),
  createdAt: z.string(),
});

export const schedulesRpc = defineRpc({
  name: "games.schedules",
  input: z.object({}),
  output: z.object({ schedules: z.array(schedule) }),
});

const run = z.object({
  name: z.string(),
  startedAt: z.string(),
  endedAt: z.string(),
  status: z.enum(["succeeded", "failed"]),
  workspaceId: z.string().nullable(),
  /** The first line of its last reply, or of what went wrong; empty without either. */
  said: z.string(),
});

export const runsRpc = defineRpc({
  name: "games.runs",
  input: z.object({ since: z.string().datetime() }),
  output: z.object({ runs: z.array(run).max(50) }),
});

export type DailySchedule = z.infer<typeof schedule>;
export type DailyRun = z.infer<typeof run>;

export const dayLedger = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  added: z.number().int().nonnegative(),
  removed: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  agents: z.number().int().nonnegative(),
  archived: z.number().int().nonnegative(),
  providers: z.record(z.string(), z.number().int().nonnegative()),
});

export type DayLedger = z.infer<typeof dayLedger>;

export const ledgerRpc = defineRpc({
  name: "games.ledger",
  input: z.object({ days: z.number().int().min(1).max(60) }),
  /** `today` is the host's own, which counts the days; the reader may be in another time zone. */
  output: z.object({ since: z.string().nullable(), today: z.string(), days: z.array(dayLedger) }),
});

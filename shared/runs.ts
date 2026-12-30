import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

const pairs = z.array(z.tuple([z.string(), z.string()]));

/** Every archived agent of this plugin's own daemon, each with its provider. */
export const archivedRunsRpc = defineRpc({ name: "games.archived-runs", input: z.object({}), output: z.object({ runs: pairs }) });

/** Its schedules: those that start an agent with the provider of that, those that remind one with the agent's ID. */
export const scheduleRunsRpc = defineRpc({ name: "games.schedule-runs", input: z.object({}), output: z.object({ tasks: pairs, reminders: pairs }) });

export type ScheduleRuns = z.infer<typeof scheduleRunsRpc.output>;

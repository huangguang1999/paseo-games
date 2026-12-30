import type { ScheduleRuns } from "../shared/runs";
import { archivedAgents } from "./archive";
import { withHostDaemon } from "./daemon";

/** Who runs what the page names without a provider. Nothing when the daemon cannot be asked. */

export async function readArchivedRuns(connect: typeof withHostDaemon = withHostDaemon): Promise<Array<[agentId: string, provider: string]>> {
  try {
    return (await connect(archivedAgents)).map(({ id, provider }) => [id, provider]);
  } catch {
    return [];
  }
}

export async function readScheduleRuns(connect: typeof withHostDaemon = withHostDaemon): Promise<ScheduleRuns> {
  const runs: ScheduleRuns = { tasks: [], reminders: [] };
  try {
    const { schedules } = await connect((daemon) => daemon.scheduleList());
    for (const { id, target } of schedules) {
      if (target.type === "agent") runs.reminders.push([id, target.agentId]);
      else runs.tasks.push([id, target.config.provider]);
    }
  } catch { /* As above. */ }
  return runs;
}

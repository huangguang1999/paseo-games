import type { ScheduleRun, ScheduleSummary } from "@getpaseo/protocol/schedule/types";
import type { DailyRun, DailySchedule } from "../../shared/daily";
import { withHostDaemon, type HostDaemon } from "../daemon";

/** The first line that says something, without Markdown's marks. */
function firstLine(text: string, length: number): string {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/^[#>\-\s]+|[*`]/g, "").trim());
  return [...(lines.find(Boolean) ?? "")].slice(0, length).join("");
}

const nameOf = (schedule: ScheduleSummary) => schedule.name?.trim() || firstLine(schedule.prompt, 60);
/** Reminders of an agent are schedules too; the map counts those at the agent's own workspace. */
const isTask = (schedule: ScheduleSummary) => schedule.target.type === "new-agent";
const STATUSES = ["active", "paused", "completed"];
const soonestFirst = (a: DailySchedule, b: DailySchedule) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || Date.parse(a.nextRunAt ?? a.createdAt) - Date.parse(b.nextRunAt ?? b.createdAt);

/** Nothing when the daemon cannot be asked. */
export async function readSchedules(connect: typeof withHostDaemon = withHostDaemon): Promise<DailySchedule[]> {
  try {
    const { schedules } = await connect((daemon) => daemon.scheduleList());
    return schedules.filter(isTask).map((schedule) => {
      const { id, status, nextRunAt, lastRunAt, createdAt } = schedule;
      return { id, name: nameOf(schedule), status, nextRunAt, lastRunAt, createdAt };
    }).sort(soonestFirst);
  } catch {
    return [];
  }
}

function runOf(schedule: ScheduleSummary, { startedAt, endedAt, status, workspaceId, output, error }: ScheduleRun): DailyRun | null {
  if (endedAt === null || status === "running") return null;
  return { name: nameOf(schedule), startedAt, endedAt, status, workspaceId: workspaceId ?? null, said: firstLine((status === "failed" ? error : output) ?? "", 200) };
}

async function logsOf(daemon: HostDaemon, schedule: ScheduleSummary, since: number): Promise<DailyRun[]> {
  try {
    const { runs } = await daemon.scheduleLogs({ id: schedule.id });
    return runs.flatMap((run) => {
      const result = runOf(schedule, run);
      return result && Date.parse(result.endedAt) > since ? [result] : [];
    });
  } catch {
    return [];
  }
}

const RUNS = 50;

/** What ended after `since`, the latest first. */
export async function readRuns(since: string, connect: typeof withHostDaemon = withHostDaemon): Promise<DailyRun[]> {
  const after = Date.parse(since);
  try {
    return await connect(async (daemon) => {
      const { schedules } = await daemon.scheduleList();
      const recent = schedules.filter((schedule) => isTask(schedule) && Date.parse(schedule.lastRunAt ?? "") > after);
      const runs = (await Promise.all(recent.map((schedule) => logsOf(daemon, schedule, after)))).flat();
      return runs.sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)).slice(0, RUNS);
    });
  } catch {
    return [];
  }
}

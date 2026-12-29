import type { ToolCallDetail, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";

export interface Changes { added: number; removed: number }

const NONE: Changes = { added: 0, removed: 0 };
const linesOf = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));

/** An agent may say something else in the place of a diff. */
const DIFF = /^(?:diff |--- |@@)/m;
/** The two file names, which stand first or below a line of words. Within a hunk the same signs are a changed `-- ` and `++ `. */
const NAMES = /(^\s*|\n[a-zA-Z].*\n)--- .*\n\+\+\+ .*/g;

function ofDiff(diff: string): Changes {
  const lines = `\n${diff}`.replace(NAMES, "").split("\n");
  const count = (sign: string) => lines.filter((line) => line.startsWith(sign)).length;
  return { added: count("+"), removed: count("-") };
}

/** Lines by content, so an edit that only wraps a block in new lines counts the new ones alone. */
function ofReplacement(before: string, after: string): Changes {
  const left = new Map<string, number>();
  for (const line of linesOf(before)) left.set(line, (left.get(line) ?? 0) + 1);
  let added = 0;
  for (const line of linesOf(after)) {
    const count = left.get(line) ?? 0;
    if (count > 0) left.set(line, count - 1);
    else added += 1;
  }
  return { added, removed: [...left.values()].reduce((sum, count) => sum + count, 0) };
}

/** Lines one tool call added and removed. A written file counts as new, for its old content is not known. */
export function changesOf(detail: ToolCallDetail): Changes {
  if (detail.type === "write") return { added: linesOf(detail.content ?? "").length, removed: 0 };
  if (detail.type !== "edit") return NONE;
  return DIFF.test(detail.unifiedDiff ?? "") ? ofDiff(detail.unifiedDiff!) : ofReplacement(detail.oldString ?? "", detail.newString ?? "");
}

/** Lines all these calls changed, as far as they are over. */
export function changesOfAll(calls: ReadonlyArray<Pick<ToolCallTimelineItem, "status" | "detail">>): Changes {
  return calls.filter(({ status }) => status === "completed").map(({ detail }) => changesOf(detail))
    .reduce((sum, { added, removed }) => ({ added: sum.added + added, removed: sum.removed + removed }), NONE);
}

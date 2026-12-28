import type { ToolCallDetail } from "@getpaseo/protocol/agent-types";

export interface Changes { added: number; removed: number }

const NONE: Changes = { added: 0, removed: 0 };
const linesOf = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));

function ofDiff(diff: string): Changes {
  let [added, removed] = [0, 0];
  for (const line of diff.split("\n")) {
    if (line.startsWith("+") && !line.startsWith("+++ ")) added += 1;
    else if (line.startsWith("-") && !line.startsWith("--- ")) removed += 1;
  }
  return { added, removed };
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
  return detail.unifiedDiff ? ofDiff(detail.unifiedDiff) : ofReplacement(detail.oldString ?? "", detail.newString ?? "");
}

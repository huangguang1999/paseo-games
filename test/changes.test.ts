import { describe, expect, it } from "vitest";
import { changesOf } from "../shared/changes";

const edit = (oldString: string, newString: string) => changesOf({ type: "edit", filePath: "a.ts", oldString, newString });

describe("the lines a tool call changed", () => {
  it("reads a diff, without its file names", () => {
    const unifiedDiff = "--- a/a.ts\n+++ b/a.ts\n@@ -1,2 +1,3 @@\n one\n-two\n+2\n+3\n";
    expect(changesOf({ type: "edit", filePath: "a.ts", unifiedDiff })).toEqual({ added: 2, removed: 1 });
  });

  it("compares the old text with the new", () => {
    expect(edit("a\nb\n", "a\nc\nd\n")).toEqual({ added: 2, removed: 1 });
    expect(edit("body\n", "if (x) {\nbody\n}\n")).toEqual({ added: 2, removed: 0 });
    expect([edit("", "a"), edit("a\na", "a"), edit("same", "same")]).toEqual([{ added: 1, removed: 0 }, { added: 0, removed: 1 }, { added: 0, removed: 0 }]);
  });

  it("counts a written file as new, and anything else as nothing", () => {
    expect(changesOf({ type: "write", filePath: "a.ts", content: "a\nb\n" })).toEqual({ added: 2, removed: 0 });
    expect(changesOf({ type: "read", filePath: "a.ts" })).toEqual({ added: 0, removed: 0 });
  });
});

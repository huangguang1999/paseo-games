import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { soon } from "../client/core/picture/queue";

describe("the queue pictures are painted in", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("paints from the top, also what was asked for again", () => {
    const done: string[] = [];
    const again = soon(0, () => done.push("old"));
    soon(2, () => done.push("third"));
    soon(1, () => done.push("second"));
    again();
    soon(0, () => done.push("first"));
    expect(done).toEqual([]);
    vi.runAllTimers();
    expect(done).toEqual(["first", "second", "third"]);
  });

  it("rests between slices", () => {
    const done: number[] = [];
    for (let turn = 0; turn < 4; turn += 1) soon(turn, () => { done.push(turn); vi.setSystemTime(Date.now() + 5); });
    vi.advanceTimersToNextTimer();
    expect(done).toEqual([0, 1]);
    vi.runAllTimers();
    expect(done).toEqual([0, 1, 2, 3]);
  });

  it("goes on after a picture that fails", () => {
    const done = vi.fn();
    soon(0, () => { throw new Error("no picture"); });
    soon(1, done);
    expect(() => vi.advanceTimersToNextTimer()).toThrow("no picture");
    vi.runAllTimers();
    expect(done).toHaveBeenCalledOnce();
    soon(0, done);
    vi.runAllTimers();
    expect(done).toHaveBeenCalledTimes(2);
  });
});

/**
 * What happens while an answer is on its way. The answer may have been written down before it, so it goes on top;
 * the answer may also hold some of it already, so whatever is put there twice must count once.
 */
export function meanwhile<News>() {
  let missed: News[] | null = null;
  return {
    note(news: News): void { missed?.push(news); },
    /** What was read is no longer so, and neither is what came on top of it. */
    forget(): void { missed = null; },
    /** The answer and what happened since anything was first asked, or null without an answer or when something else was asked since. */
    async ask<Answer>(answer: Promise<Answer>): Promise<readonly [Answer, readonly News[]] | null> {
      const mine = [...missed ?? []];
      missed = mine;
      const found = await answer.then((value) => [value, mine] as const, () => null);
      if (missed !== mine) return null;
      missed = null;
      return found;
    },
  };
}

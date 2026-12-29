import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BRAND_NAMES, brandOf, brandPalette, BRANDS, type BrandName } from "../client/core/skin/brand-art";
import { brandCss, type Run } from "../client/core/skin/brand-css";
import { brandVar, skinCss } from "../client/core/skin/skin-css";
import type { Offer } from "../client/core/world/providers";
import { GAMES } from "../client/games";
import { always, TIMES } from "./arbitrary";

describe("makers' marks", () => {
  it.each(BRAND_NAMES)("%s fits the grid in known colours, by day and by night", (brand) => {
    const { rows } = BRANDS[brand];
    expect(rows.length).toBeLessThanOrEqual(16);
    for (const row of rows) expect(row).toHaveLength(16);
    for (const time of TIMES) for (const letter of new Set(rows.join("").replaceAll(".", ""))) expect(brandPalette(brand, time)[letter]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("look different from each other", () => {
    expect(new Set(BRAND_NAMES.map((brand) => BRANDS[brand].rows.join("\n"))).size).toBe(BRAND_NAMES.length);
  });

  it("come with every look", () => {
    for (const game of GAMES) for (const look of game.looks) for (const brand of BRAND_NAMES) expect(skinCss({ game, look })).toContain(`${brandVar(brand)}:url(`);
  });

  it.each([["kimi", "kimi"], ["cc-kimi", "kimi"], ["seed", "seed"], ["doubao-pro", "seed"], ["qwen-local", "qwen"], ["agy", "antigravity"], ["deepseek", "deepseek"], ["claude", null], ["codex", null], ["traex", null]])("%s is %s", (provider, brand) => {
    expect(brandOf(provider)).toBe(brand);
  });
});

/** What the rules put on an element: the last one that names it wins. */
const worn = (css: string, selector: string) => css.split("\n").filter((rule) => rule.includes(selector)).flatMap((rule) => [...rule.matchAll(/background:var\((--games-brand-[a-z]+)\)/g)].map((found) => found[1])).at(-1) ?? null;
const BUTTON = '[data-testid="combined-model-selector"]';
const offer = (provider: string, models: readonly string[], borrows = true): Offer => ({ provider, borrows, models });

describe("marks on the page", () => {
  it("replace a borrowed icon and leave a provider's own", () => {
    const css = brandCss([offer("kimi", ["K3"]), offer("antigravity", ["Gemini"], false), offer("claude", ["Opus"], false)], [["a", "kimi"], ["b", "antigravity"], ["c", "claude"]]);
    expect(worn(css, '"model-provider-kimi"')).toBe(brandVar("kimi"));
    expect(worn(css, '"provider-row-kimi"')).toBe(brandVar("kimi"));
    expect(worn(css, '"workspace-tab-agent_a"')).toBe(brandVar("kimi"));
    expect(css).not.toMatch(/antigravity|claude|agent_[bc]|Gemini|Opus/);
  });

  it("stay away from a model that another provider offers under the same name", () => {
    const css = brandCss([offer("seed", ["Seed Pro", "Shared"]), offer("opencode", ["Shared"], false)], []);
    expect(worn(css, `${BUTTON}[aria-label$="(Seed Pro)"]`)).toBe(brandVar("seed"));
    expect(css).not.toContain("Shared");
  });

  it("are none without such a provider", () => {
    expect(brandCss([offer("claude", ["Opus"], false)], [["a", "claude"]])).toBe("");
  });

  const provider = fc.constantFrom("kimi", "moonshot", "seed", "deepseek", "qwen-local", "agy", "claude", "codex");
  const model = fc.oneof(fc.constantFrom("One", "Two", "Three"), fc.string({ unit: fc.constantFrom('"', "\\", "\n", "\r", "\f", "(", ")", "）", "{", "}", "]", "a", " ") }));
  const offers = fc.array(fc.record({ provider, borrows: fc.boolean(), models: fc.array(model, { maxLength: 4 }) }), { maxLength: 8 });
  const runs = fc.array(fc.tuple(fc.constantFrom("a1", "a2", "a3"), provider), { maxLength: 6 }).map((all) => [...new Map(all)]) as fc.Arbitrary<Run[]>;

  it("never show one maker's model as another's", () => always(offers, runs, (all, agents) => {
    const css = brandCss(all, agents);
    const makers = (name: string) => new Set(all.filter(({ models }) => models.includes(name)).map((each) => (each.borrows ? brandOf(each.provider) : null)));
    for (const name of ["One", "Two", "Three"]) {
      const [only, ...more] = makers(name);
      expect(worn(css, `${BUTTON}[aria-label$="(${name})"]`)).toBe(only && more.length === 0 ? brandVar(only) : null);
    }
    for (const [agent, by] of agents) {
      const borrows = all.some((each) => each.provider === by && each.borrows);
      expect(worn(css, `"workspace-tab-agent_${agent}"`)).toBe(borrows && brandOf(by) ? brandVar(brandOf(by) as BrandName) : null);
    }
  }));

  it("hold whatever a model is called: no name ends its rule", () => always(offers, runs, (all, agents) => {
    for (const rule of brandCss(all, agents).split("\n").filter(Boolean)) {
      const bare = rule.replace(/"(?:[^"\\\n\r\f]|\\[0-9a-f]+ )*"/g, "''");
      expect(bare).toMatch(/^html\[data-games\] [^"{}]+\{[^"{}]+\}$/);
      expect(bare).not.toContain("\\");
    }
  }));
});

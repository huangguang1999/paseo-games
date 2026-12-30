import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Time } from "../client/core/game";
import { BRAND_NAMES, brandImage, brandOf, brandPalette, BRANDS, type BrandName } from "../client/core/skin/brand-art";
import { brandCss, brandVar, type Run } from "../client/core/skin/brand-css";
import { AGENTS } from "../client/core/skin/brands/agents";
import { HOSTS } from "../client/core/skin/brands/hosts";
import { MAKERS } from "../client/core/skin/brands/makers";
import { FILE_TYPES } from "../client/core/skin/file-art";
import { skinCss } from "../client/core/skin/skin-css";
import type { Offer, Profile } from "../client/core/world/providers";
import { GAMES } from "../client/games";
import { always, TIMES } from "./arbitrary";
import { contrast } from "./helpers";

const SURFACES = (time: Time) => GAMES.flatMap(({ looks }) => looks).filter((look) => look.time === time).flatMap(({ palette: { panel, paper, fill } }) => [panel, paper, fill]);

describe("makers' marks", () => {
  it.each(BRAND_NAMES)("%s fits the grid in known colours, by day and by night", (brand) => {
    const { rows } = BRANDS[brand];
    expect(rows.length).toBeLessThanOrEqual(16);
    for (const row of rows) expect(row).toHaveLength(16);
    for (const time of TIMES) for (const letter of new Set(rows.join("").replaceAll(".", ""))) expect(brandPalette(brand, time)[letter]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it.each(BRAND_NAMES)("%s stands out from every surface: most of its outline does", (brand) => {
    const { rows } = BRANDS[brand];
    const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
    const rim = rows.flatMap((row, y) => [...row].filter((letter, x) => letter !== "." && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(".")));
    for (const time of TIMES) {
      const palette = brandPalette(brand, time);
      const seen = rim.filter((letter) => SURFACES(time).every((surface) => contrast(palette[letter]!, surface) >= 1.45));
      expect(seen.length / rim.length, time).toBeGreaterThanOrEqual(0.6);
    }
  });

  it("look different from each other", () => {
    expect(new Set(BRAND_NAMES.map((brand) => BRANDS[brand].rows.join("\n"))).size).toBe(BRAND_NAMES.length);
  });

  it("have a name each, and share none", () => {
    expect(BRAND_NAMES).toHaveLength([MAKERS, HOSTS, AGENTS].flatMap(Object.keys).length);
    const names = BRAND_NAMES.flatMap((brand) => BRANDS[brand].names.map((name) => [name, brand] as const));
    for (const [name, brand] of names) expect(brandOf({ provider: name }), name).toBe(brand);
  });

  it("know each icon of Paseo's own by a sign that begins no other", () => {
    const signs = BRAND_NAMES.flatMap((brand) => BRANDS[brand].drawn ?? []);
    for (const sign of signs) expect(signs.filter((other) => other.startsWith(sign.replace(/"\]$/, "")))).toEqual([sign]);
    const files = Object.values(FILE_TYPES).map(({ path }) => path);
    for (const sign of signs) expect(files.filter((path) => sign.startsWith(`path[d^="${path}`))).toEqual([]);
  });

  it("replace Paseo's own in every look", () => {
    for (const game of GAMES) for (const look of game.looks) {
      const rules = skinCss({ game, look }).split("\n");
      for (const brand of BRAND_NAMES) for (const sign of BRANDS[brand].drawn ?? []) {
        const about = rules.filter((rule) => rule.includes(sign));
        expect(about.some((rule) => rule.includes(brandImage(brand, look.time)))).toBe(true);
        expect(about.some((rule) => rule.endsWith(">*{visibility:hidden}"))).toBe(true);
      }
    }
  });

  it.each([
    ["kimi", "kimi"], ["cc-kimi", "kimi"], ["kimi-k2", "kimi"], ["kimik2", "kimi"], ["seed", "seed"], ["doubao-pro", "seed"], ["qwen-local", "qwen"], ["agy", "antigravity"], ["deepseek", "deepseek"],
    ["claude", "claude"], ["codex", "openai"], ["traex", "trae"], ["glm5", "zhipu"], ["github-copilot", "copilot"], ["groq", "groq"], ["grok", "grok"], ["openrouter-kimi", "openrouter"],
    ["work", null], ["metadata", null], ["pipeline", null], ["ample", null], ["string", null], ["internal", null],
  ])("%s is %s", (provider, brand) => {
    expect(brandOf({ provider })).toBe(brand);
  });

  it.each([
    [{ provider: "claude-glm", base: "claude" }, "zhipu"], [{ provider: "work", label: "Kimi", base: "claude" }, "kimi"], [{ provider: "cc2", label: "智谱 GLM", base: "claude" }, "zhipu"],
    [{ provider: "claude-2", label: "Claude (OpenRouter)", base: "claude" }, "openrouter"], [{ provider: "claude-2", label: "My Claude", base: "claude" }, null], [{ provider: "grok-cli", base: "acp" }, "grok"],
  ])("%o is %s", (provider, brand) => {
    expect(brandOf(provider)).toBe(brand);
  });
});

/** What the rules put on an element: the last one that names it wins. */
const worn = (css: string, selector: string) => css.split("\n").filter((rule) => rule.includes(selector)).flatMap((rule) => [...rule.matchAll(/background:var\((--games-brand-[a-z0-9]+)\)/g)].map((found) => found[1])).at(-1) ?? null;
const BUTTON = '[data-testid="combined-model-selector"]';
const offer = (provider: string, models: readonly string[], borrows = true): Offer => ({ provider, borrows, models });

describe("marks on the page", () => {
  it("replace a borrowed icon; the sheet of the look sees to a provider's own", () => {
    const css = brandCss([offer("kimi", ["K3"]), offer("antigravity", ["Gemini"], false), offer("claude", ["Opus"], false)], [["a", "kimi"], ["b", "antigravity"], ["c", "claude"]], []);
    expect(worn(css, '"model-provider-kimi"')).toBe(brandVar("kimi"));
    expect(worn(css, '"provider-row-kimi"')).toBe(brandVar("kimi"));
    expect(worn(css, '"workspace-tab-agent_a"')).toBe(brandVar("kimi"));
    expect(css).not.toMatch(/antigravity|claude|agent_[bc]|Gemini|Opus/);
  });

  it("cover what stood there, a robot too, in the colours of the day and of the night", () => {
    const rules = brandCss([offer("kimi", ["K3"])], [], []).split("\n");
    const about = rules.filter((rule) => rule.includes('"model-provider-kimi"'));
    for (const rule of about) expect(rule).toContain('"model-provider-kimi"] svg:is(:not(.lucide),.lucide-bot)');
    expect(about.some((rule) => rule.endsWith(">*{visibility:hidden}"))).toBe(true);
    for (const time of TIMES) expect(rules.find((rule) => rule.includes(brandImage("kimi", time)))?.includes('[data-games$="night"]')).toBe(time === "night");
  });

  it("stay away from a model that another provider offers under the same name", () => {
    const css = brandCss([offer("seed", ["Seed Pro", "Shared"]), offer("opencode", ["Shared"], false)], [], []);
    expect(worn(css, `${BUTTON}[aria-label$="(Seed Pro)"]`)).toBe(brandVar("seed"));
    expect(css).not.toContain("Shared");
  });

  it("are none without such a provider", () => {
    expect(brandCss([offer("claude", ["Opus"], false)], [["a", "claude"]], [["p", "claude"]])).toBe("");
  });

  it("follow an agent profile to its provider, wherever the profile stands", () => {
    const css = brandCss([offer("kimi", ["K3"]), offer("seed", ["Pro"]), offer("claude", ["Opus"], false)], [], [["p1", "kimi"], ["p2", "seed"], ["p3", "claude"], ["p4", "gone"]]);
    for (const row of ["model-profile-row-", "agent-profile-row-"]) {
      expect(worn(css, `"${row}p1"`)).toBe(brandVar("kimi"));
      expect(worn(css, `"${row}p2"`)).toBe(brandVar("seed"));
    }
    for (const many of ["", "s"]) expect(worn(css, `"model-edit-profile${many}-kimi-"`)).toBe(brandVar("kimi"));
    expect(worn(css, `"agent-profile-page"]:has(${BUTTON}[aria-label$="(Pro)"]) [data-testid="agent-profile-icon-trigger"]`)).toBe(brandVar("seed"));
    expect(css).not.toMatch(/p[34]"/);
  });

  it("leave the icon a reader picked for a profile", () => {
    const about = brandCss([offer("kimi", [])], [], [["p1", "kimi"]]).split("\n").filter((rule) => rule.includes('"model-profile-row-p1"'));
    expect(about.length).toBeGreaterThan(0);
    for (const rule of about) expect(rule).toContain('"model-profile-row-p1"] svg:is(:not(.lucide),.lucide-bot)');
  });

  it("take the room that Paseo gave the icon, at every size it draws one", () => {
    const css = brandCss([offer("kimi", [])], [], [["p1", "kimi"]]);
    for (const [size, margin] of [[12, -2], [14, -1], [20, 2]] as const) {
      expect(css.split("\n").find((rule) => rule.includes(`"agent-profile-row-p1"] svg:is(:not(.lucide),.lucide-bot)[width="${size}"]`))).toMatch(new RegExp(`\\{margin:${margin}px\\}$`));
      expect(16 + 2 * margin).toBe(size);
    }
  });

  const provider = fc.constantFrom("kimi", "moonshot", "seed", "deepseek", "qwen-local", "agy", "claude", "codex");
  const model = fc.oneof(fc.constantFrom("One", "Two", "Three"), fc.string({ unit: fc.constantFrom('"', "\\", "\n", "\r", "\f", "(", ")", "）", "{", "}", "]", "a", " ") }));
  const offers = fc.array(fc.record({ provider, borrows: fc.boolean(), models: fc.array(model, { maxLength: 4 }) }), { maxLength: 8 });
  const runs = fc.array(fc.tuple(fc.constantFrom("a1", "a2", "a3"), provider), { maxLength: 6 }).map((all) => [...new Map(all)]) as fc.Arbitrary<Run[]>;
  const profiles = fc.array(fc.tuple(fc.constantFrom("p1", "p2", "p3"), provider), { maxLength: 6 }).map((all) => [...new Map(all)]) as fc.Arbitrary<Profile[]>;

  it("never show one maker's model as another's", () => always(offers, runs, profiles, (all, agents, saved) => {
    const css = brandCss(all, agents, saved);
    const makers = (name: string) => new Set(all.filter(({ models }) => models.includes(name)).map((each) => (each.borrows ? brandOf(each) : null)));
    for (const name of ["One", "Two", "Three"]) {
      const [only, ...more] = makers(name);
      expect(worn(css, `${BUTTON}[aria-label$="(${name})"]`)).toBe(only && more.length === 0 ? brandVar(only) : null);
    }
    const markOf = (by: string) => {
      const brand = all.some((each) => each.provider === by && each.borrows) ? brandOf({ provider: by }) : null;
      return brand && brandVar(brand);
    };
    for (const [agent, by] of agents) expect(worn(css, `"workspace-tab-agent_${agent}"`)).toBe(markOf(by));
    for (const [profile, by] of saved) expect(worn(css, `"model-profile-row-${profile}"`)).toBe(markOf(by));
  }));

  it("hold whatever a model is called: no name ends its rule", () => always(offers, runs, profiles, (all, agents, saved) => {
    for (const rule of brandCss(all, agents, saved).split("\n").filter((each) => each && !each.includes("url("))) {
      const bare = rule.replace(/"(?:[^"\\\n\r\f]|\\[0-9a-f]+ )*"/g, "''");
      expect(bare).toMatch(/^html\[data-games\] [^"{}]+\{[^"{}]+\}$/);
      expect(bare).not.toContain("\\");
    }
  }));
});

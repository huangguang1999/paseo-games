import * as fc from "fast-check";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import type { Time } from "../client/core/game";
import { BRAND_NAMES, brandImage, brandOf, brandPalette, BRANDS, type BrandName } from "../client/core/skin/brand-art";
import { brandCss, brandVar, type Known } from "../client/core/skin/brand-css";
import { AGENTS } from "../client/core/skin/brands/agents";
import { HOSTS } from "../client/core/skin/brands/hosts";
import { MAKERS } from "../client/core/skin/brands/makers";
import { FILE_TYPES } from "../client/core/skin/file-art";
import { skinCss } from "../client/core/skin/skin-css";
import type { Offer } from "../client/core/world/providers";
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

/** Something on Paseo's pages: its test ID, what it is called, and what is in it. */
interface Part { id?: string; label?: string; parts?: readonly Part[] }
const { document } = new Window();
const icon: Part = {};
const place = (id: string, label?: string, parts: readonly Part[] = [icon]): Part => ({ id, label, parts });
function build(part: Part): Element {
  const element = document.createElement(part === icon ? "i" : "div");
  if (part.id !== undefined) element.setAttribute("data-testid", part.id);
  if (part.label !== undefined) element.setAttribute("aria-label", part.label);
  for (const each of part.parts ?? []) element.append(build(each) as never);
  return element as never;
}
/** happy-dom loses its place at a bracket between quotes; escaped, it means the same. */
const readable = (places: string) => places.replace(/"[^"]*"/g, (text) => text.replace(/[()]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `));
/** Whose mark the icon in there becomes. Two answers for one place would leave it to the order of the rules. */
function markIn(css: string, part: Part): BrandName | null {
  const claims = css.split("\n").flatMap((rule) => [...rule.matchAll(/^(.+)\{--games-mark:var\(--games-brand-([a-z0-9]+)\)\}$/g)].map(([, places, brand]) => [readable(places!), brand as BrandName] as const));
  for (let at: Element | null = build(part).querySelector("i"); at; at = at.parentElement) {
    const brands = [...new Set(claims.filter(([places]) => at!.matches(places)).map(([, brand]) => brand))];
    if (brands.length > 1) throw new Error(`${at.outerHTML} is claimed by ${brands.join(" and ")}`);
    if (brands[0]) return brands[0];
  }
  return null;
}

const offer = (provider: string, models: readonly string[] = [], borrows = true, label?: string): Offer => ({ provider, borrows, models, label });
const known = (some: Partial<Known>): Known => ({ offers: [], runs: [], profiles: [], schedules: [], ...some });

const byProvider = (provider: string): Part[] => [
  ...["model-provider-", "model-provider-section-", "provider-row-", "agent-profile-provider-option-"].map((row) => place(row + provider)),
  ...["model-row-", "model-edit-profile-", "model-edit-profiles-", "import-session-session-"].map((row) => place(`${row}${provider}-1f`)),
  place(`command-center-model-srv_1:${provider}:one`),
];
const page = (menu: string) => [place("title-icon"), place("provider-menu", menu, [])];
const byName = (name: string): Part[] => [
  place("created-agent-model", name), place("created-agent-model", `${name} · Some model`), place("import-session-filter-trigger", `Filter: ${name}`),
  { id: "combobox-desktop-container", parts: [{ label: name, parts: [icon] }] },
  ...["provider-detail-page", "provider-settings-sheet"].flatMap((id) => [`Actions for ${name}`, `${name} 的操作`, `${name} actions`].map((menu) => place(id, undefined, page(menu)))),
];
const byModel = (model: string): Part[] => [`Select model (${model})`, `选择模型（${model}）`].flatMap((label) => [
  place("combined-model-selector", label),
  place("agent-profile-page", undefined, [place("agent-profile-icon-trigger"), place("combined-model-selector", label, [])]),
]);
const byAgent = (agent: string): Part[] => [
  ...["workspace-tab-agent_", "subagents-track-row-", "workspace-new-tab-archived-", "archived-agents-menu-agent-", "command-center-archived-agent-"].map((row) => place(row + agent)),
  place(`workspace-tab-provider_subagent_2_${agent}_4_call`),
  place(`agent-chat-${agent}`, undefined, [place("footer-toolbar")]),
];
const byProfile = (profile: string) => ["model-profile-row-", "agent-profile-row-"].map((row) => place(row + profile));

describe("marks on the page", () => {
  it("replace a borrowed icon wherever its provider can be told; the sheet of the look sees to a provider's own", () => {
    const css = brandCss(known({
      offers: [offer("kimi", ["K3"], true, "Moon"), offer("antigravity", ["Gemini"], false), offer("claude", ["Opus"], false, "Claude")],
      runs: [["a1", "kimi"], ["b1", "antigravity"], ["c1", "claude"], ["d1", "gone"]],
      profiles: [["pa", "kimi"], ["pc", "claude"]],
      schedules: [["sa", "kimi"], ["sc", "claude"]],
    }));
    const kimis = [...byProvider("kimi"), ...byName("Moon"), ...byModel("K3"), ...byAgent("a1"), ...byProfile("pa"), place("schedule-row-sa")];
    for (const each of kimis) expect(markIn(css, each), JSON.stringify(each)).toBe("kimi");
    const others = [...byProvider("antigravity"), ...byProvider("claude"), ...byName("antigravity"), ...byName("Claude"), ...byModel("Gemini"), ...byModel("Opus"), ...["b1", "c1", "d1"].flatMap(byAgent), ...byProfile("pc"), place("schedule-row-sc")];
    for (const each of others) expect(markIn(css, each), JSON.stringify(each)).toBeNull();
  });

  it("are none without such a provider", () => {
    expect(brandCss(known({ offers: [offer("claude", ["Opus"], false)], runs: [["a", "claude"]], profiles: [["p", "claude"]], schedules: [["s", "claude"]] }))).toBe("");
  });

  it("say nothing of the other agents a chat speaks of", () => {
    const css = brandCss(known({ offers: [offer("kimi")], runs: [["a1", "kimi"]] }));
    expect(markIn(css, place("agent-chat-a1"))).toBeNull();
    expect(markIn(css, place("agent-chat-a1", undefined, [place("created-agent-model", "Claude · Opus")]))).toBeNull();
    expect(markIn(css, place("footer-toolbar"))).toBeNull();
  });

  it("take the place of Paseo's own marks and of the robot alone, never of an icon the reader picked", () => {
    for (const game of GAMES) for (const look of game.looks) {
      const asks = skinCss({ game, look }).split("\n").filter((rule) => rule.includes("var(--games-mark,"));
      expect(asks.length).toBeGreaterThan(1);
      for (const rule of asks) expect(rule).toMatch(/^html\[data-games\] svg(:not\(\.lucide\):where\(:has\(|\.lucide-bot\{)/);
      expect(asks.filter((rule) => rule.includes(".lucide-bot{"))).toHaveLength(1);
    }
  });

  it("take the room that Paseo gave the icon, on whole pixels, at every size it draws one", () => {
    const [game] = GAMES;
    const rules = skinCss({ game: game!, look: game!.looks[0]! }).split("\n");
    for (const size of [12, 14, 18, 20, 26]) {
      const [, width, height, margin] = /\{width:(\d+)px;height:(\d+)px;margin:(-?\d+)px\}$/.exec(rules.filter((rule) => rule.includes(`svg.lucide-bot[width="${size}"]`)).at(-1)!)!.map(Number);
      expect(width! + 2 * margin!).toBe(size);
      expect(height).toBe(width);
      expect(width! % 16).toBe(0);
    }
  });

  it("have the colours of the day and of the night", () => {
    const rules = brandCss(known({ offers: [offer("kimi")] })).split("\n");
    for (const time of TIMES) expect(rules.find((rule) => rule.includes(`${brandVar("kimi")}:${brandImage("kimi", time)}`))?.includes('[data-games$="night"]')).toBe(time === "night");
  });

  const provider = fc.constantFrom("kimi", "kimi-seed", "moonshot", "seed", "seed-2", "deepseek", "qwen-local", "agy", "claude", "codex");
  const odd = fc.string({ unit: fc.constantFrom('"', "\\", "\n", "\r", "\f", "(", ")", "）", "{", "}", "]", "a", " ") });
  const model = fc.oneof(fc.constantFrom("One", "Two", "Three"), odd);
  const name = fc.oneof(fc.constantFrom("Kimi", "Kimi Fast", "Fast", "My Kimi", "Seed", "Claude", "Work"), odd);
  const offers = fc.array(fc.record({ provider, label: fc.option(name, { nil: undefined }), borrows: fc.boolean(), models: fc.array(model, { maxLength: 4 }) }), { maxLength: 8 });
  const users = (...ids: string[]) => fc.array(fc.tuple(fc.constantFrom(...ids), provider), { maxLength: 6 }).map((all) => [...new Map(all)]);
  const anything = fc.record({ offers, runs: users("a1", "a2", "a3"), profiles: users("p1", "p2", "p3"), schedules: users("s1", "s2") });

  /** The one maker all of these belong to; none when they are of several, or of one whose icon is its own. */
  const makerOf = (some: readonly Offer[]) => {
    const [only, ...more] = new Set(some.map((each) => (each.borrows ? brandOf(each) : null)));
    return only && more.length === 0 ? only : null;
  };

  it("never show one maker's place as another's, and leave what could be two makers'", () => always(anything, (all) => {
    const css = brandCss(all);
    for (const model of ["One", "Two", "Three"]) {
      const maker = makerOf(all.offers.filter(({ models }) => models.includes(model)));
      for (const each of byModel(model)) expect(markIn(css, each)).toBe(maker);
    }
    const nameOf = ({ label, provider }: Offer) => label?.trim() || provider;
    for (const name of new Set(all.offers.map(nameOf).filter((each) => /^[\w -]+$/.test(each)))) {
      const maker = makerOf(all.offers.filter((each) => ` ${nameOf(each)} `.includes(` ${name} `)));
      for (const each of byName(name)) expect(markIn(css, each), JSON.stringify(each)).toBe(maker);
    }
  }));

  it("follow each provider to all that runs on it", () => always(anything, (all) => {
    // Hosts may each have a provider of this name. They mean the same maker by it, or none can be told.
    const alike = new Map(all.offers.map((each) => [each.provider, { ...each, label: undefined }]));
    const css = brandCss({ ...all, offers: [...alike.values()] });
    const expectAll = (places: readonly Part[], by: string) => {
      const maker = makerOf([...alike.values()].filter((each) => each.provider === by));
      for (const each of places) expect(markIn(css, each), JSON.stringify(each)).toBe(maker);
    };
    for (const by of alike.keys()) expectAll(byProvider(by), by);
    for (const [agent, by] of all.runs) expectAll(byAgent(agent), by);
    for (const [profile, by] of all.profiles) expectAll(byProfile(profile), by);
    for (const [schedule, by] of all.schedules) expectAll([place(`schedule-row-${schedule}`)], by);
  }));

  it("hold whatever a model or a provider is called: no name ends its rule", () => always(anything, (all) => {
    for (const rule of brandCss(all).split("\n").filter((each) => each && !each.includes("url("))) {
      const bare = rule.replace(/"(?:[^"\\\n\r\f]|\\[0-9a-f]+ )*"/g, "''");
      expect(bare).toMatch(/^[^"{}]+\{[^"{}]+\}$/);
      expect(bare).not.toContain("\\");
    }
  }));
});

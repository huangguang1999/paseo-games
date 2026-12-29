import type { Offer } from "../world/providers";
import { BRAND_NAMES, brandOf, type BrandName } from "./brand-art";
import { brandVar, HTML, id, idStart, MARK_BOX } from "./skin-css";

/** An agent and the provider that runs it. */
export type Run = readonly [agentId: string, provider: string];

/** Rows that name a provider: of the model picker, the settings and an agent profile. */
const ROWS = ["model-provider-", "model-provider-section-", "provider-row-", "agent-profile-provider-option-"];
/** A name goes between quotes here, and one that ended them would take every rule after it along. */
const quoted = (text: string) => text.replace(/["\\\n\r\f]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `);
const unique = (all: readonly string[]) => [...new Set(all)].sort();

/** The model button says which model it is, in brackets and in the reader's language, but not whose. */
const button = (model: string) => [`(${model})`, `（${model}）`].map((end) => `${id("combined-model-selector")}[aria-label$="${quoted(end)}"]`);

/** The makers' marks over the borrowed ones, which keep their room. A model that others offer under the same name stays as it is. */
export function brandCss(offers: readonly Offer[], runs: readonly Run[]): string {
  const rules = (brand: BrandName): string[] => {
    const own = offers.filter(({ provider, borrows }) => borrows && brandOf(provider) === brand);
    const others = new Set(offers.filter((offer) => !own.includes(offer)).flatMap(({ models }) => models));
    const providers = unique(own.map(({ provider }) => provider));
    const agents = unique(runs.filter(([, provider]) => providers.includes(provider)).map(([agent]) => agent));
    const marks = [
      ...providers.flatMap((provider) => [
        ...ROWS.map((row) => `${id(row + provider)} svg:not(.lucide)`),
        `${idStart(`model-row-${provider}-`)}>div>div:first-child>svg:not(.lucide)`,
      ]),
      ...unique(own.flatMap(({ models }) => models)).filter((model) => !others.has(model)).flatMap((model) => button(model).map((each) => `${each} svg:not(.lucide)`)),
      ...agents.map((agent) => `button${id(`workspace-tab-agent_${agent}`)}[aria-selected]${MARK_BOX}>svg:first-child`),
    ];
    if (marks.length === 0) return [];
    const all = (tail: string) => marks.map((mark) => `${HTML} ${mark}${tail}`).join(",");
    return [
      `${all("")}{width:16px;height:16px;background:var(${brandVar(brand)}) center/16px 16px no-repeat}`,
      `${all('[width="14"]')}{margin:-1px}`,
      `${all(">*")}{visibility:hidden}`,
    ];
  };
  return BRAND_NAMES.flatMap(rules).join("\n");
}

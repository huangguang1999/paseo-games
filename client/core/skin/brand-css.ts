import type { Time } from "../game";
import type { Offer } from "../world/providers";
import { BRAND_NAMES, brandImage, brandOf, BRANDS, type BrandName } from "./brand-art";
import { ROOM } from "./icon-css";
import { HTML, id, idStart, MARK_BOX } from "./skin-css";

/** An agent and the provider that runs it. */
export type Run = readonly [agentId: string, provider: string];

/** Rows that name a provider: of the model picker, the settings and an agent profile. */
const ROWS = ["model-provider-", "model-provider-section-", "provider-row-", "agent-profile-provider-option-"];
/** A provider's icon in a row: a mark, or the robot that stands for one without. */
const MARK = "svg:is(:not(.lucide),.lucide-bot)";
/** A name goes between quotes here, and one that ended them would take every rule after it along. */
const quoted = (text: string) => text.replace(/["\\\n\r\f]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `);
const unique = <T extends string>(all: readonly T[]) => [...new Set(all)].sort();

export const brandVar = (brand: BrandName) => `--games-brand-${brand}`;

/** The marks Paseo draws itself, wherever it does. `:where()` lets the rules below, which know better whose a place is, win. */
export function ownBrandCss(time: Time): string {
  const own = BRAND_NAMES.filter((brand) => BRANDS[brand].drawn);
  const mark = (brands: readonly BrandName[]) => `${HTML} svg:not(.lucide):where(:has(${brands.flatMap((brand) => BRANDS[brand].drawn!).join(",")}))`;
  return [
    `${mark(own)}>*{visibility:hidden}`,
    ...ROOM.map(([size, margin]) => `${mark(own)}[width="${size}"]{width:16px;height:16px;margin:${margin}}`),
    ...own.map((brand) => `${mark([brand])}{background:${brandImage(brand, time)} center/contain no-repeat}`),
  ].join("\n");
}

/** The model button says which model it is, in brackets and in the reader's language, but not whose. */
const button = (model: string) => [`(${model})`, `（${model}）`].map((end) => `${id("combined-model-selector")}[aria-label$="${quoted(end)}"]`);

/** The makers' marks over the borrowed ones, which keep their room. A model that others offer under the same name stays as it is. */
export function brandCss(offers: readonly Offer[], runs: readonly Run[]): string {
  const brands = new Map(offers.map((offer) => [offer, offer.borrows ? brandOf(offer) : null]));
  const rules = (brand: BrandName): string[] => {
    const own = offers.filter((offer) => brands.get(offer) === brand);
    const others = new Set(offers.filter((offer) => !own.includes(offer)).flatMap(({ models }) => models));
    const providers = unique(own.map(({ provider }) => provider));
    const agents = unique(runs.filter(([, provider]) => providers.includes(provider)).map(([agent]) => agent));
    const marks = [
      ...providers.flatMap((provider) => [
        ...ROWS.map((row) => `${id(row + provider)} ${MARK}`),
        `${idStart(`model-row-${provider}-`)}>div>div:first-child>${MARK}`,
      ]),
      ...unique(own.flatMap(({ models }) => models)).filter((model) => !others.has(model)).flatMap((model) => button(model).map((each) => `${each} ${MARK}`)),
      ...agents.map((agent) => `button${id(`workspace-tab-agent_${agent}`)}[aria-selected]${MARK_BOX}>svg:first-child`),
    ];
    const all = (tail: string) => marks.map((mark) => `${HTML} ${mark}${tail}`).join(",");
    return [
      `${HTML}{${brandVar(brand)}:${brandImage(brand, "day")}}`,
      `${HTML}[data-games$="night"]{${brandVar(brand)}:${brandImage(brand, "night")}}`,
      `${all("")}{width:16px;height:16px;background:var(${brandVar(brand)}) center/16px 16px no-repeat}`,
      `${all('[width="14"]')}{margin:-1px}`,
      `${all(">*")}{visibility:hidden}`,
    ];
  };
  return unique([...brands.values()].filter((brand) => brand !== null)).flatMap(rules).join("\n");
}

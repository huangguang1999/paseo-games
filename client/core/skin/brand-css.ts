import type { Time } from "../game";
import type { Offer, Profile } from "../world/providers";
import { BRAND_NAMES, brandImage, brandOf, BRANDS, type BrandName } from "./brand-art";
import { ROOM } from "./icon-css";
import { HTML, id, idStart } from "./skin-css";

/** An agent and the provider that runs it. */
export type Run = readonly [agentId: string, provider: string];

/** What the reader has set up, and who runs what. */
export interface Known {
  offers: readonly Offer[];
  runs: readonly Run[];
  profiles: readonly Profile[];
  schedules: readonly (readonly [scheduleId: string, provider: string])[];
}

/** Rows that name a provider: of the model picker, the settings and an agent profile. */
const ROWS = ["model-provider-", "model-provider-section-", "provider-row-", "agent-profile-provider-option-"];
/** Rows that name a provider and then what it has: models, the pencil beside them, and sessions to import. */
const ROWS_OF = ["model-row-", "model-edit-profile-", "model-edit-profiles-", "import-session-session-"];
/** Rows that name an agent profile and show its provider's icon, unless the reader picked another: of the model picker and the settings. */
const PROFILE_ROWS = ["model-profile-row-", "agent-profile-row-"];
/** Paseo's sizes for these icons, ours, and the margin that keeps the room they had. The title of a page gets the drawing at twice its size. */
const SIZES = [...ROOM.map(([size, margin]) => [size, 16, margin] as const), [18, 16, "1px"], [20, 16, "2px"], [26, 32, "-3px"]] as const;
/** Whose mark a place shows. A place says so, and the icons in it ask. */
const MARK = "--games-mark";
/** A name goes between quotes here, and one that ended them would take every rule after it along. */
const quoted = (text: string) => text.replace(/["\\\n\r\f]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `);
const unique = <T extends string>(all: readonly T[]) => [...new Set(all)].sort();

export const brandVar = (brand: BrandName) => `--games-brand-${brand}`;

/** The marks Paseo draws itself, and the robot for a provider without one. Where the place around them says whose they should be, they are that. */
export function ownBrandCss(time: Time, robot: string): string {
  const own = BRAND_NAMES.filter((brand) => BRANDS[brand].drawn);
  // `:where()` keeps this as weak as the rule of any other icon.
  const mark = (brands: readonly BrandName[]) => `${HTML} svg:not(.lucide):where(:has(${brands.flatMap((brand) => BRANDS[brand].drawn!).join(",")}))`;
  const bot = `${HTML} svg.lucide-bot`;
  const shown = (image: string) => `{background:var(${MARK},${image}) center/contain no-repeat}`;
  return [
    `${mark(own)}>*{visibility:hidden}`,
    ...SIZES.map(([size, ours, margin]) => `${[mark(own), bot].map((each) => `${each}[width="${size}"]`).join(",")}{width:${ours}px;height:${ours}px;margin:${margin}}`),
    ...own.map((brand) => mark([brand]) + shown(brandImage(brand, time))),
    bot + shown(robot),
  ].join("\n");
}

/** The model button says which model it is, in brackets and in the reader's language, but not whose. */
const button = (model: string) => [`(${model})`, `（${model}）`].map((end) => `${id("combined-model-selector")}[aria-label$="${quoted(end)}"]`);

/** The page of an agent profile names its model on that button alone, below the icon. */
const profileIcon = (button: string) => `${id("agent-profile-page")}:has(${button}) ${id("agent-profile-icon-trigger")}`;

/** What names a provider only by what the reader called it. */
function called(name: string): string[] {
  const label = quoted(name);
  // In every language of Paseo's the name comes first or last here.
  const menu = `${id("provider-menu")}:is([aria-label^="${label} "],[aria-label$=" ${label}"])`;
  return [
    `${id("created-agent-model")}:is([aria-label="${label}"],[aria-label^="${label} · "])`,
    `${id("import-session-filter-trigger")}[aria-label$=": ${label}"]`,
    `${id("combobox-desktop-container")} [aria-label="${label}"]`,
    ...["provider-detail-page", "provider-settings-sheet"].map((page) => `${id(page)}:has(${menu})`),
  ];
}

/** Whatever is named after an agent, open or archived. Its chat shows other agents too; there it is the line better-paseo puts under a reply. */
const about = (agent: string) => [
  `[data-testid$="${agent}"]:not(${idStart("agent-chat-")})`,
  `${idStart("workspace-tab-provider_subagent_")}[data-testid*="_${agent}_"]`,
  `${id(`agent-chat-${agent}`)} ${id("footer-toolbar")}`,
];

/** Says at each place that shows a borrowed icon whose mark belongs there. What could be two makers' stays as it is. */
export function brandCss({ offers, runs, profiles, schedules }: Known): string {
  const brands = new Map(offers.map((offer) => [offer, offer.borrows ? brandOf(offer) : null]));
  const nameOf = ({ label, provider }: Offer) => label?.trim() || provider;
  const rules = (brand: BrandName): string[] => {
    const own = offers.filter((offer) => brands.get(offer) === brand);
    const others = offers.filter((offer) => !own.includes(offer));
    const theirModels = new Set(others.flatMap(({ models }) => models));
    const providers = unique(own.map(({ provider }) => provider));
    const using = (all: readonly (readonly [id: string, provider: string])[]) => unique(all.filter(([, provider]) => providers.includes(provider)).map(([user]) => user));
    /** `kimi-` begins `kimi-fast-` too. */
    const rowsOf = (provider: string) => ROWS_OF.map((row) => idStart(`${row}${provider}-`) + unique(others.map((other) => other.provider)).filter((other) => other.startsWith(`${provider}-`)).map((other) => `:not(${idStart(`${row}${other}-`)})`).join(""));
    const places = [
      ...providers.flatMap((provider) => [...ROWS.map((row) => id(row + provider)), ...rowsOf(provider), `${idStart("command-center-model-")}[data-testid*=":${provider}:"]`]),
      ...unique(own.map(nameOf)).filter((name) => !others.some((other) => ` ${nameOf(other)} `.includes(` ${name} `))).flatMap(called),
      ...unique(own.flatMap(({ models }) => models)).filter((model) => !theirModels.has(model)).flatMap((model) => button(model).flatMap((each) => [each, profileIcon(each)])),
      ...using(profiles).flatMap((profile) => PROFILE_ROWS.map((row) => id(row + profile))),
      ...using(schedules).map((schedule) => id(`schedule-row-${schedule}`)),
      ...using(runs).flatMap(about),
    ];
    return [
      `${HTML}{${brandVar(brand)}:${brandImage(brand, "day")}}`,
      `${HTML}[data-games$="night"]{${brandVar(brand)}:${brandImage(brand, "night")}}`,
      `${places.join(",")}{${MARK}:var(${brandVar(brand)})}`,
    ];
  };
  return unique([...brands.values()].filter((brand) => brand !== null)).flatMap(rules).join("\n");
}

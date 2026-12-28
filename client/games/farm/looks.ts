import type { Look } from "../../core/game";

const DAY_WOOD = { outline: "#3a2010", wood: "#9a5a28", woodLight: "#dba05c", woodShade: "#74401c" };
const NIGHT_WOOD = { outline: "#120b12", wood: "#5f3d2a", woodLight: "#93643f", woodShade: "#3f271c" };

/** Three modes, by day and by night. */
export const FARM_LOOKS: readonly Look[] = [
  { mode: "lite", time: "day",
    palette: { panel: "#fdfbf7", panelAlt: "#f6f2e9", paper: "#ffffff", line: "#ddd4c3", text: "#2f2822", muted: "#6d6255", faint: "#83776a", accent: "#b04118", hover: "#ede7da", fill: "#ebe0cb", fillStrong: "#dccfb6", ...DAY_WOOD } },
  { mode: "standard", time: "day",
    palette: { panel: "#fcf4e4", panelAlt: "#f4e6c9", paper: "#fffaf0", line: "#d9bf93", text: "#341d0e", muted: "#633c1f", faint: "#80583a", accent: "#b04118", hover: "#f1e0bd", fill: "#efd9ae", fillStrong: "#e0c68f", ...DAY_WOOD } },
  { mode: "full", time: "day",
    palette: { panel: "#f7ead1", panelAlt: "#eedab3", paper: "#fffaf1", line: "#d0ae79", text: "#331c0d", muted: "#633c1e", faint: "#7a5234", accent: "#b04118", hover: "#ebd3a6", fill: "#e8cc97", fillStrong: "#d8b679", ...DAY_WOOD } },
  { mode: "lite", time: "night",
    palette: { panel: "#1e1b28", panelAlt: "#262231", paper: "#2c2739", line: "#3b3649", text: "#ece7f2", muted: "#a9a1b8", faint: "#8f87a0", accent: "#e89b3c", hover: "#332d42", fill: "#3c364b", fillStrong: "#554d6b", ...NIGHT_WOOD } },
  { mode: "standard", time: "night",
    palette: { panel: "#29224a", panelAlt: "#352d5e", paper: "#3b3267", line: "#51477f", text: "#f5e9cd", muted: "#bdb1da", faint: "#a093c4", accent: "#e89b3c", hover: "#3d3469", fill: "#483e7c", fillStrong: "#6054a0", ...NIGHT_WOOD } },
  { mode: "full", time: "night",
    palette: { panel: "#241d43", panelAlt: "#312959", paper: "#372e62", line: "#4d437b", text: "#f5e9cc", muted: "#b9acd8", faint: "#9d90c2", accent: "#e89b3c", hover: "#392f66", fill: "#433977", fillStrong: "#5a4e98", ...NIGHT_WOOD } },
];

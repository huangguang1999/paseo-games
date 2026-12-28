import { useEffect, useMemo, useState } from "react";
import { getPaseoClient, useAgents, useHosts } from "@getpaseo/plugin/client";
import type { PluginTheme } from "@getpaseo/plugin";
import type { PaseoApi } from "./paseo";
import type { Time } from "../game";
import { useLook } from "../look-store";
import { handKey, inSight, oldestAgentFirst, readHands, type Hand } from "./workspaces";

const HANDS = { where: inSight, orderBy: oldestAgentFirst, groupBy: handKey };

/** Every agent on every host that is not archived, read from what the app already holds. */
export function useHands(): readonly Hand[] {
  const groups = useAgents(HANDS);
  return useMemo(() => readHands(groups.map((group) => group.key)), [groups]);
}

/** The time, a minute at a time: enough for "3 hours". */
export function useMinute(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The hosts that can be asked nothing now. */
export function useAwayHosts(): ReadonlySet<string> {
  const hosts = useHosts();
  return useMemo(() => new Set(hosts.filter((host) => host.status === "offline" || host.status === "error").map((host) => host.serverId)), [hosts]);
}

/** A connected host's API; null while it is away. */
export function borrowApi(hostId: string): PaseoApi | null {
  try {
    return getPaseoClient(hostId);
  } catch {
    return null;
  }
}

function isDark(color: string): boolean {
  const [r = 255, g = 255, b = 255] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)).filter((part) => !Number.isNaN(part));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128;
}

/** Day or night: the look's own, or the reader's light or dark theme without one. */
export function useTime(theme: PluginTheme): Time {
  const look = useLook();
  return look?.time ?? (isDark(theme.colors.surface0) ? "night" : "day");
}

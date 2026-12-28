import { useEffect, useState } from "react";
import type { PaseoApi } from "./paseo";

/** Rows read from the end: tool calls can follow the last reply, each folded into one. */
const TAIL = 40;
const REPLY_LIMIT = 90;
const TABLE_RULE = /^\s*(?:\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?|\|\s*:?-+:?\s*\|)\s*$/;
/** Markdown read from the start of a reply: far more than one line needs, however long the reply is. */
const OPENING = 4000;
/** A joiner, an accent, a variation or a skin tone: it belongs to the character before it. */
const JOINS = /^(?:[\u200d\u0300-\u036f\ufe0e\ufe0f\u20e3]|\ud83c[\udffb-\udfff])$/;

/** Collapses whitespace into one line of at most `limit` characters without splitting a grapheme, or null when empty. */
export function oneLine(text: string, limit: number): string | null {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return null;
  if (flat.length <= limit) return flat;
  // Phones have no `Intl.Segmenter`, so characters are put back together by hand.
  const whole: string[] = [];
  for (const point of flat.slice(0, limit * 2)) {
    if (whole.length && (JOINS.test(point) || whole.at(-1)!.endsWith("\u200d"))) whole[whole.length - 1] += point;
    else whole.push(point);
  }
  let head = "";
  for (const part of whole) {
    if (head.length + part.length > limit - 1) break;
    head += part;
  }
  return `${head.trimEnd()}…`;
}

function proseLines(markdown: string): string[] {
  const withoutBlocks = markdown
    .replace(/<!--[\s\S]*?(?:-->|(?![\s\S]))/g, "")
    .replace(/^[ \t]*(`{3,})[^`\n]*(?:\r?\n[\s\S]*?(?:^[ \t]*\1`*[ \t]*(?=\r?\n|$)|(?![\s\S])))?/gm, "")
    .replace(/^[ \t]*(~{3,})[^\n]*(?:\r?\n[\s\S]*?(?:^[ \t]*\1~*[ \t]*(?=\r?\n|$)|(?![\s\S])))?/gm, "");
  const lines = withoutBlocks.split(/\r?\n/);
  const kept: string[] = [];
  let inTable = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (TABLE_RULE.test(line)) { inTable = true; continue; }
    if (inTable) {
      if (line.includes("|")) continue;
      inTable = false;
    }
    if (line.includes("|") && TABLE_RULE.test(lines[i + 1] ?? "")) { inTable = true; continue; }
    if (/^\s*\|.*\|\s*$/.test(line)) continue;
    if (/^\s*(?:[-*_]\s*){3,}$/.test(line) || /^\s*=+\s*$/.test(line)) continue;
    if (/^\s*\[[^\][\n]+\]:\s*\S+/.test(line)) continue;
    kept.push(
      line
        .replace(/^\s*(?:>\s*)+(?:\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*)?/i, "")
        .replace(/^\s*#{1,6}(?:[ \t]+|$)/, "")
        .replace(/[ \t]+#+[ \t]*$/, "")
        .replace(/^\s*[-*+]\s+(?:\[[ xX]\]\s+)?/, ""),
    );
  }
  return kept;
}

/** The opening of a Markdown reply as one short line for a speech bubble, or null with no words to show. */
export function replyLine(markdown: string): string | null {
  const inline = proseLines(markdown.slice(0, OPENING))
    .join(" ")
    .replace(/(`+)([^`\n]*)\1/g, "$2")
    .replace(/!?\[((?:[^\][\n]|\[[^\][\n]*\])*)\]\((?:[^()\s]+|\([^()\s]*\))*[^)\n]*\)/g, "$1")
    .replace(/!?\[((?:[^\][\n]|\[[^\][\n]*\])*)\]\[[^\][\n]*\]/g, "$1")
    .replace(/\*\*(?!\s)((?:(?!\*\*).)*?\S)\*\*/g, "$1")
    .replace(/(?<![\w_])__(?!\s)((?:(?!__).)*?\S)__(?![\w_])/g, "$1")
    .replace(/~~(?!\s)((?:(?!~~).)*?\S)~~/g, "$1")
    .replace(/(?<!\*)\*(?!\s)([^*]*?\S)\*(?!\*)/g, "$1")
    .replace(/(?<![\w_])_(?!\s)([^_]*?\S)_(?![\w_])/g, "$1");
  return oneLine(inline, REPLY_LIMIT);
}

export async function readLastReply(api: Pick<PaseoApi, "agents">, agentId: string): Promise<string | null> {
  const page = await api.agents.ref(agentId).timeline.refetch({ direction: "tail", projection: "projected", limit: TAIL });
  for (const { item } of [...page.entries].reverse()) if (item.type === "assistant_message" && item.text.trim()) return item.text;
  return null;
}

/** An agent's last reply: undefined while it is read, null when there is none. Read again for each `version`; the old text stays up until then. */
export function useLastReply(api: PaseoApi, agentId: string, version: string): string | null | undefined {
  const [reply, setReply] = useState<string | null>();
  useEffect(() => {
    let live = true;
    readLastReply(api, agentId).catch(() => null).then((text) => { if (live) setReply(text); });
    return () => { live = false; };
  }, [api, agentId, version]);
  return reply;
}

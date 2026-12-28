import type { PluginClientContext } from "@getpaseo/plugin/client";
import { TurnFooter } from "./footer";
import { connectHerald } from "./herald";

export { Herald } from "./herald";
export { SoundSettings } from "./settings";

/** What the plugin adds to a conversation. */
export function contributeChat(client: PluginClientContext): Array<() => unknown> {
  return [
    client.addChatFooterItem({ id: "turn-receipt", Component: TurnFooter }),
    connectHerald(client),
  ];
}

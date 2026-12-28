import type { RpcInput } from "@getpaseo/plugin";
import type { assetRpc } from "../shared/assets";
import { ASSET_DATA } from "./assets-data";

export async function readAsset({ asset }: RpcInput<typeof assetRpc>): Promise<Uint8Array> {
  return new Uint8Array(Buffer.from(ASSET_DATA[asset], "base64"));
}

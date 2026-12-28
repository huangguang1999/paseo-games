import { defineTranslations } from "@getpaseo/plugin/client";
import type { GameWords } from "../../core/game";

const en = {
  theme: { day: "Pixel farm", night: "Pixel farm night" },
  map: "World map",
  desk: "Harvest desk",
  ledger: "Daily shipments",
  news: "Morning television",
  openMap: "Open world map",
  openDesk: "Open harvest desk",
  openLedger: "Open daily shipments",
} satisfies GameWords;

const zh: typeof en = {
  theme: { day: "像素农场", night: "像素农场夜晚" },
  map: "世界地图",
  desk: "收菜台",
  ledger: "每日出货单",
  news: "早间电视",
  openMap: "打开世界地图",
  openDesk: "打开收菜台",
  openLedger: "打开每日出货单",
};

export const farmWords = defineTranslations<GameWords>({ resources: { en, zh } });

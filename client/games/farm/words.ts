import { defineTranslations } from "@getpaseo/plugin/client";
import type { GameWords } from "../../core/game";
import type { PlantName } from "./plants";

const en = {
  theme: { day: "Pixel farm", night: "Pixel farm night" },
  map: "World map",
  desk: "Harvest desk",
  ledger: "Daily shipments",
  news: "Morning television",
  openMap: "Open world map",
  openDesk: "Open harvest desk",
  openLedger: "Open daily shipments",
  hall: "Plant hall",
  openHall: "Open plant hall",
  prizes: {
    parsnip: "Parsnip", radish: "Radish", potato: "Potato", wheat: "Wheat", scallion: "Scallion", bean: "Green bean", corn: "Corn", tomato: "Tomato",
    cauliflower: "Cauliflower", strawberry: "Strawberry", blueberry: "Blueberry", pepper: "Chili pepper", eggplant: "Eggplant", pumpkin: "Pumpkin", sunflower: "Sunflower", cabbage: "Cabbage",
    melon: "Melon", pineapple: "Pineapple", grape: "Grape", redCabbage: "Red cabbage", dragonfruit: "Dragon fruit",
    moonbell: "Moonbell", prism: "Prism flower", lantern: "Lantern fruit",
  } satisfies Record<PlantName, string>,
  pastime: "Go fishing",
  press: "Pull the line in",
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
  hall: "图鉴馆",
  openHall: "打开图鉴馆",
  prizes: {
    parsnip: "防风草", radish: "萝卜", potato: "土豆", wheat: "小麦", scallion: "小葱", bean: "青豆", corn: "玉米", tomato: "番茄",
    cauliflower: "花椰菜", strawberry: "草莓", blueberry: "蓝莓", pepper: "辣椒", eggplant: "茄子", pumpkin: "南瓜", sunflower: "向日葵", cabbage: "卷心菜",
    melon: "甜瓜", pineapple: "菠萝", grape: "葡萄", redCabbage: "紫甘蓝", dragonfruit: "火龙果",
    moonbell: "月铃花", prism: "棱晶花", lantern: "金灯果",
  },
  pastime: "钓鱼",
  press: "收线",
};

export const farmWords = defineTranslations<GameWords>({ resources: { en, zh } });

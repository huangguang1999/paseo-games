import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";

const en = {
  sounds: "Sounds",
  soundHint: "Paseo's system notifications have their own sounds too. You can turn them off in Settings → Notifications.",
  permission: "Needs input",
  finished: "Finished",
  error: "Error",
  preview: "Preview",
  receipt: "Turn receipt",
  steps: "Work steps",
  tools_one: "{{count}} tool",
  tools_other: "{{count}} tools",
  tokens: "{{amount}} output tokens",
  took: { seconds: "{{seconds}}s", minutes: "{{minutes}}m {{seconds}}s", hours: "{{hours}}h {{minutes}}m" },
  moreFiles_one: "{{count}} more file",
  moreFiles_other: "{{count}} more files",
  actions: {
    read: "Read", search: "Search", edit: "Edit", test: "Test", build: "Build", git: "Git",
    command: "Command", fetch: "Fetch", agent: "Agent", plan: "Plan", other: "Other",
  },
} as const;

type Same<Text> = { readonly [Key in keyof Text]: Text[Key] extends string ? string : Same<Text[Key]> };
const zh: Same<typeof en> = {
  sounds: "提示音",
  soundHint: "Paseo 的系统通知也有自己的声音，可以在 设置 → 通知 里关掉。",
  permission: "需要处理",
  finished: "已完成",
  error: "出错",
  preview: "试听",
  receipt: "收获小票",
  steps: "工序",
  tools_one: "工具 {{count}} 次",
  tools_other: "工具 {{count}} 次",
  tokens: "输出 {{amount}} token",
  took: { seconds: "{{seconds}} 秒", minutes: "{{minutes}} 分 {{seconds}} 秒", hours: "{{hours}} 小时 {{minutes}} 分" },
  moreFiles_one: "另有 {{count}} 个文件",
  moreFiles_other: "另有 {{count}} 个文件",
  actions: {
    read: "读取", search: "搜索", edit: "编辑", test: "测试", build: "构建", git: "Git",
    command: "命令", fetch: "访问", agent: "Agent", plan: "计划", other: "其他",
  },
};

export const words = defineTranslations({ resources: { en, zh } });
export const useWords = () => useTranslation(words).t;
export type Say = ReturnType<typeof useWords>;

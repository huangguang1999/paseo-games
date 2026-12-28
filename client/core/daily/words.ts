import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";

const en = {
  nextToday: "Next {{time}}",
  nextTomorrow: "Tomorrow {{time}}",
  nextDate: "Next {{date}}",
  paused: "Paused",
  completed: "Ended",
  noRuns: "No scheduled tasks ran last night.",
  today: "Today",
  completedTurns: "Completed turns",
  failedTurns: "Failed turns",
  changedLines: "Lines changed",
  outputTokens: "Output tokens",
  newAgents: "New agents",
  archivedWorkspaces: "Archived workspaces",
  archivedCount: "{{count}} archived",
  turns_one: "{{count}} turn",
  turns_other: "{{count}} turns",
  recordingSince: "Recording since {{date}}; only {{host}} is counted.",
};

const zh: typeof en = {
  nextToday: "下次 {{time}}",
  nextTomorrow: "明天 {{time}}",
  nextDate: "下次 {{date}}",
  paused: "已暂停",
  completed: "已结束",
  noRuns: "昨晚没有计划任务运行",
  today: "今天",
  completedTurns: "完成轮数",
  failedTurns: "失败轮数",
  changedLines: "改动行数",
  outputTokens: "输出 token",
  newAgents: "新建 Agent",
  archivedWorkspaces: "归档工作区",
  archivedCount: "归档 {{count}}",
  turns_one: "{{count}} 轮",
  turns_other: "{{count}} 轮",
  recordingSince: "从 {{date}} 开始记录，只统计 {{host}}",
};

export const dailyWords = defineTranslations({ resources: { en, zh } });
export const useDailyText = () => useTranslation(dailyWords).t;
export type DailyText = ReturnType<typeof useDailyText>;

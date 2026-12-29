import { addDays, diffDays, minutesToLabel } from "../date";
import { macroTotals } from "../nutrition";
import type { QuestId, QuestState, SystemData } from "../types";

export const NORMAL_XP = 25;
export const LITE_XP = 10;
export const SESSION_XP = 40;
export const LITE_SLEEP_BUFFER_MIN = 60;
export const LITE_PROTEIN_RATIO = 0.8;
export const STREAK_GRACE_DAYS = 2;

export function isLiteDay(data: SystemData, date: string): boolean {
  return data.liteDays[date] === true;
}

export interface QuestTargets {
  lite: boolean;
  protein: number;
  sleepMin: number;
  xpEach: number;
}

export function questTargets(data: SystemData, date: string): QuestTargets {
  const lite = isLiteDay(data, date);
  const targets = data.profile.targets;
  return {
    lite,
    protein: lite ? Math.round(targets.protein * LITE_PROTEIN_RATIO) : targets.protein,
    sleepMin: lite
      ? Math.max(240, targets.sleepMin - LITE_SLEEP_BUFFER_MIN)
      : targets.sleepMin,
    xpEach: lite ? LITE_XP : NORMAL_XP,
  };
}

export function autoQuestDone(data: SystemData, date: string): Record<QuestId, boolean> {
  const targets = questTargets(data, date);
  const session = data.sessions.find(
    (item) => item.date === date && item.completed && item.sets.some((set) => set.done),
  );
  const sleep = data.sleep.find((item) => item.date === date);
  const nutrition = data.nutrition.find((item) => item.date === date);
  return {
    gym: Boolean(session),
    macro: macroTotals(nutrition).protein >= targets.protein,
    sleep: Boolean(sleep) && (sleep?.durationMin ?? 0) >= targets.sleepMin,
  };
}

export function isQuestDone(data: SystemData, date: string, id: QuestId): boolean {
  const override = data.questOverrides[date]?.[id];
  if (typeof override === "boolean") return override;
  return autoQuestDone(data, date)[id];
}

export function buildQuests(data: SystemData, date: string): QuestState[] {
  const targets = questTargets(data, date);
  const auto = autoQuestDone(data, date);
  const overrides = data.questOverrides[date] ?? {};

  const session = data.sessions.find((item) => item.date === date && item.completed);
  const doneSets = session?.sets.filter((set) => set.done).length ?? 0;
  const sleep = data.sleep.find((item) => item.date === date);
  const protein = Math.round(macroTotals(data.nutrition.find((item) => item.date === date)).protein);

  const rows: Array<Omit<QuestState, "xp" | "done" | "auto" | "manual">> = [
    {
      id: "gym",
      type: "GYM",
      label: targets.lite ? "Lite Session" : "Sesi Gym Selesai",
      detail: session
        ? `${session.templateName} · ${doneSets} set terekam`
        : targets.lite
          ? "Cukup 15 menit mobility atau 1–2 set inti"
          : "Selesaikan 1 sesi latihan terstruktur",
    },
    {
      id: "macro",
      type: "MACRO",
      label: targets.lite ? "Protein Minimal" : "Target Protein",
      detail: `${protein} / ${targets.protein} g protein${targets.lite ? " · ambang lite" : ""}`,
    },
    {
      id: "sleep",
      type: "SLEEP",
      label: targets.lite ? "Tidur Pemulihan" : "Tidur Sesuai Target",
      detail: sleep
        ? `${minutesToLabel(sleep.durationMin)} dari ${minutesToLabel(targets.sleepMin)}${targets.lite ? " · ambang lite" : ""}`
        : `Target ${minutesToLabel(targets.sleepMin)}${targets.lite ? " · ambang lite" : ""}`,
    },
  ];

  return rows.map((row) => {
    const override = overrides[row.id];
    const manual = typeof override === "boolean";
    const done = manual ? Boolean(override) : auto[row.id];
    return {
      ...row,
      xp: targets.xpEach,
      done,
      auto: auto[row.id],
      manual,
    };
  });
}

export interface StreakInfo {
  days: number;
  graceUsed: number;
}

function firstDataDate(data: SystemData): string | null {
  const dates = [
    ...data.sessions.filter((item) => item.completed).map((item) => item.date),
    ...data.sleep.map((item) => item.date),
    ...data.nutrition.filter((item) => item.meals.length > 0 || item.waterMl > 0).map((item) => item.date),
  ].sort();
  return dates[0] ?? null;
}

function dayHasWin(data: SystemData, date: string): boolean {
  return buildQuests(data, date).some((quest) => quest.done);
}

/**
 * Consecutive winning days with a forgiveness buffer: up to STREAK_GRACE_DAYS
 * blank days are bridged instead of resetting the streak to zero.
 */
export function streakInfo(data: SystemData, today: string): StreakInfo {
  const earliest = firstDataDate(data);
  if (!earliest) return { days: 0, graceUsed: 0 };

  // Today is still in progress: a pending today never breaks or consumes grace.
  let cursor = dayHasWin(data, today) ? today : addDays(today, -1);
  let days = 0;
  let bridge = 0;
  let graceUsed = 0;

  while (cursor >= earliest) {
    if (dayHasWin(data, cursor)) {
      days += 1;
      bridge = 0;
    } else {
      bridge += 1;
      if (bridge > STREAK_GRACE_DAYS) break;
      graceUsed += 1;
    }
    cursor = addDays(cursor, -1);
  }

  return days > 0 ? { days, graceUsed } : { days: 0, graceUsed: 0 };
}

export function earliestLogDate(data: SystemData): string | null {
  return firstDataDate(data);
}

export function daysBetweenLogs(a: string, b: string): number {
  return diffDays(a, b);
}

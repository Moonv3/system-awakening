import { addDays, clamp, diffDays } from "../date";
import type { ComebackArc, SystemData } from "../types";

export const COMEBACK_TOTAL_DAYS = 7;
export const MISSED_DAYS_THRESHOLD = 2;
export const COMEBACK_LOOKBACK_DAYS = 21;

export function dayHasActivity(data: SystemData, date: string): boolean {
  if (
    data.sessions.some(
      (session) =>
        session.date === date && session.completed && session.sets.some((set) => set.done),
    )
  ) {
    return true;
  }
  if (data.sleep.some((item) => item.date === date && item.durationMin > 0)) return true;
  if (
    data.nutrition.some(
      (item) => item.date === date && (item.meals.length > 0 || item.waterMl > 0),
    )
  ) {
    return true;
  }
  const overrides = data.questOverrides[date];
  return Boolean(overrides && Object.values(overrides).some((value) => value === true));
}

/** Most recent run of ≥2 inactive days, searched backwards from yesterday. */
export function latestInactiveGap(
  data: SystemData,
  today: string,
): { start: string; end: string; length: number } | null {
  let runEnd: string | null = null;
  let runLength = 0;

  for (let offset = 1; offset <= COMEBACK_LOOKBACK_DAYS; offset += 1) {
    const date = addDays(today, -offset);
    if (!dayHasActivity(data, date)) {
      if (runEnd === null) runEnd = date;
      runLength += 1;
      continue;
    }
    if (runEnd !== null && runLength >= MISSED_DAYS_THRESHOLD) {
      return { start: date, end: runEnd, length: runLength };
    }
    runLength = 0;
    runEnd = null;
  }

  // An open run only counts as a gap when it reaches yesterday (ongoing).
  // A run that hits the lookback boundary behind an active day is just empty history.
  if (runEnd !== null && runLength >= MISSED_DAYS_THRESHOLD && runEnd === addDays(today, -1)) {
    return { start: addDays(today, -runLength), end: runEnd, length: runLength };
  }
  return null;
}

export function detectComeback(data: SystemData, today: string): ComebackArc {
  const gap = latestInactiveGap(data, today);
  if (!gap) {
    return {
      active: false,
      daysMissed: 0,
      dayIndex: 0,
      totalDays: COMEBACK_TOTAL_DAYS,
      title: "ARC: REDEMPTION",
      target: "",
    };
  }

  const arcStart = addDays(gap.end, 1);
  const dayIndexRaw = diffDays(today, arcStart) + 1;
  // An ongoing gap restarts the invitation at Day 1.
  const ongoing = !dayHasActivity(data, today) && gap.end === addDays(today, -1);
  const dayIndex = ongoing ? 1 : dayIndexRaw;

  if (dayIndex < 1 || dayIndex > COMEBACK_TOTAL_DAYS) {
    return {
      active: false,
      daysMissed: 0,
      dayIndex: 0,
      totalDays: COMEBACK_TOTAL_DAYS,
      title: "ARC: REDEMPTION",
      target: "",
    };
  }

  return {
    active: true,
    daysMissed: gap.length,
    dayIndex,
    totalDays: COMEBACK_TOTAL_DAYS,
    title: "ARC: REDEMPTION",
    target:
      dayIndex === 1
        ? "Selesaikan 1 Lite Quest hari ini"
        : "Selesaikan 1 Quest apa pun untuk menjaga Arc tetap hidup",
  };
}

export interface ProgramArcProgress {
  name: string;
  bossLabel: string;
  bossTarget: string;
  weekIndex: number;
  weeks: number;
  progressPct: number;
  sessionsInArc: number;
  sessionsTarget: number;
  ended: boolean;
}

export function programArcProgress(data: SystemData, today: string): ProgramArcProgress {
  const arc = data.profile.arc;
  const weeks = Math.max(1, arc.weeks);
  const elapsedDays = Math.max(0, diffDays(today, arc.startedAt));
  const rawWeek = Math.floor(elapsedDays / 7) + 1;
  const weekIndex = clamp(rawWeek, 1, weeks);
  const sessionsTarget = weeks * 4;
  const sessionsInArc = data.sessions.filter(
    (session) =>
      session.completed &&
      session.date >= arc.startedAt &&
      session.date <= today &&
      session.sets.some((set) => set.done),
  ).length;

  return {
    name: arc.name,
    bossLabel: arc.bossLabel,
    bossTarget: arc.bossTarget,
    weekIndex,
    weeks,
    progressPct: clamp((sessionsInArc / sessionsTarget) * 100, 0, 100),
    sessionsInArc,
    sessionsTarget,
    ended: elapsedDays >= weeks * 7,
  };
}

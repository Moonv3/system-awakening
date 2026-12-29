import { addDays, diffDays } from "../date";
import type { SystemData } from "../types";
import { buildQuests, SESSION_XP } from "./quests";

export interface DayXp {
  date: string;
  questXp: number;
  sessionXp: number;
  total: number;
}

export function xpForDate(data: SystemData, date: string): DayXp {
  const quests = buildQuests(data, date);
  const questXp = quests.reduce((sum, quest) => sum + (quest.done ? quest.xp : 0), 0);
  const hasSession = data.sessions.some(
    (session) => session.date === date && session.completed && session.sets.some((set) => set.done),
  );
  const sessionXp = hasSession ? SESSION_XP : 0;
  return { date, questXp, sessionXp, total: questXp + sessionXp };
}

export function totalXp(data: SystemData, today: string): number {
  let xp = 0;
  for (const session of data.sessions) {
    if (session.completed && session.sets.some((set) => set.done) && session.date <= today) {
      xp += SESSION_XP;
    }
  }
  for (const date of questDates(data, today)) {
    xp += buildQuests(data, date).reduce((sum, quest) => sum + (quest.done ? quest.xp : 0), 0);
  }
  return xp;
}

/** Every date that could carry quest XP: explicit overrides plus logged days. */
export function questDates(data: SystemData, today: string): string[] {
  const dates = new Set<string>();
  for (const date of Object.keys(data.questOverrides)) dates.add(date);
  for (const date of Object.keys(data.liteDays)) dates.add(date);

  const earliest = [
    ...data.sessions.map((item) => item.date),
    ...data.sleep.map((item) => item.date),
    ...data.nutrition.map((item) => item.date),
  ].sort()[0];

  if (!earliest) return [...dates].filter((date) => date <= today && date >= addDays(today, -60));

  const span = diffDays(today, earliest);
  const from = addDays(today, -Math.min(Math.max(span, 0), 400));
  let cursor = from;
  while (cursor <= today) {
    dates.add(cursor);
    cursor = addDays(cursor, 1);
  }
  return [...dates].filter((date) => date <= today).sort();
}

export function xpHistory(data: SystemData, today: string, days: number): DayXp[] {
  return Array.from({ length: days }, (_, index) =>
    xpForDate(data, addDays(today, index - (days - 1))),
  );
}

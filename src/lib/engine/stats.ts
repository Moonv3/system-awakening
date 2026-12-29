import { addDays, clamp, lastNDates } from "../date";
import { getExercise } from "../exercise-library";
import { macroTotals } from "../nutrition";
import type { SetEntry, StatResult, SystemData } from "../types";
import { buildQuests } from "./quests";
import { computeReadiness, consistencyScore, durationScore } from "./readiness";

/** Effective load a set moves: external kg for gym, bodyweight leverage for calisthenics. */
export function effectiveLoad(
  set: SetEntry,
  data: SystemData,
  exerciseId: string,
): number {
  const profile = data.profile;
  const exercise = getExercise(exerciseId);
  if (exercise.mode === "GYM") return set.kg ?? 0;
  const level = profile.exerciseLevels[exerciseId] ?? exercise.level ?? 1;
  return profile.bodyweightKg * (0.55 + 0.09 * level) + (set.kg ?? 0);
}

function setWork(set: SetEntry): number {
  if (set.holdSec) return Math.max(1, set.holdSec / 4);
  return Math.max(0, set.reps);
}

export function computeStats(data: SystemData, today: string): StatResult[] {
  const profile = data.profile;
  const bw = Math.max(1, profile.bodyweightKg);
  const start14 = addDays(today, -13);
  const start7 = addDays(today, -6);

  const completedSessions = data.sessions.filter(
    (session) =>
      session.completed &&
      session.date >= start14 &&
      session.date <= today &&
      session.sets.some((set) => set.done),
  );

  const setsWithDate = completedSessions.flatMap((session) =>
    session.sets
      .filter((set) => set.done)
      .map((set) => ({ date: session.date, set, exerciseId: set.exerciseId })),
  );

  // ── STR ────────────────────────────────────────────────────────────────
  let bestRelative = 0;
  let weeklyRelativeTonnage = 0;
  let weeklyRelativeReps = 0;
  for (const { date, set, exerciseId } of setsWithDate) {
    const load = effectiveLoad(set, data, exerciseId);
    const relative = load / bw;
    bestRelative = Math.max(bestRelative, relative);
    if (date >= start7) {
      const work = setWork(set);
      weeklyRelativeTonnage += relative * work;
      weeklyRelativeReps += relative * work;
    }
  }
  const strength = clamp(
    30 + bestRelative * 16 + Math.min(24, weeklyRelativeTonnage / 5),
    0,
    100,
  );

  // ── END ────────────────────────────────────────────────────────────────
  const expectedSessions = 8; // 4 days/week across 14 days
  const completionRate = Math.min(1, completedSessions.length / expectedSessions);
  const capacity = Math.min(1, weeklyRelativeReps / 250);
  const activeDays = new Set(completedSessions.map((session) => session.date)).size;
  const endurance = clamp(
    12 + completionRate * 43 + capacity * 25 + Math.min(10, activeDays),
    0,
    100,
  );

  // ── VIT ────────────────────────────────────────────────────────────────
  const recentSleep = data.sleep
    .filter((item) => item.date >= start7 && item.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const avgDurationScore =
    recentSleep.length > 0
      ? recentSleep.reduce((sum, log) => sum + durationScore(log.durationMin), 0) /
        recentSleep.length
      : 0;
  const sleepQuality =
    recentSleep.length > 0
      ? avgDurationScore * 0.7 + consistencyScore(recentSleep) * 0.3
      : 0;

  const days7 = lastNDates(today, 7);
  const hydratedDays = days7.filter((date) => {
    const log = data.nutrition.find((item) => item.date === date);
    return (log?.waterMl ?? 0) >= profile.targets.waterMl * 0.8;
  }).length;

  const readinessDays = days7
    .map((date) => computeReadiness(data, date))
    .filter((item) => item.hasData);
  const avgReadiness =
    readinessDays.length > 0
      ? readinessDays.reduce((sum, item) => sum + item.score, 0) / readinessDays.length
      : 0;

  const sleepCoverage = Math.min(1, recentSleep.length / 5);
  const vitality = clamp(
    (sleepQuality * 0.6 + avgReadiness * 0.2 + (hydratedDays / 7) * 100 * 0.2) * sleepCoverage +
      (1 - sleepCoverage) * 15,
    0,
    100,
  );

  // ── DIS ────────────────────────────────────────────────────────────────
  const days14 = lastNDates(today, 14);
  let questsDone = 0;
  let macroDaysLogged = 0;
  let macroDaysHit = 0;
  for (const date of days14) {
    const quests = buildQuests(data, date);
    questsDone += quests.filter((quest) => quest.done).length;
    const log = data.nutrition.find((item) => item.date === date);
    if (log && log.meals.length > 0) {
      macroDaysLogged += 1;
      if (macroTotals(log).protein >= profile.targets.protein) macroDaysHit += 1;
    }
  }
  const questAdherence = (questsDone / (14 * 3)) * 100;
  const macroAdherence = macroDaysLogged > 0 ? (macroDaysHit / macroDaysLogged) * 100 : 0;
  const discipline = clamp(questAdherence * 0.65 + macroAdherence * 0.35, 0, 100);

  return [
    { key: "STR", value: Math.round(strength), label: "Strength", detail: "Beban relatif & tonase 7 hari" },
    { key: "END", value: Math.round(endurance), label: "Endurance", detail: "Konsistensi sesi & kapasitas kerja" },
    { key: "VIT", value: Math.round(vitality), label: "Vitality", detail: "Tidur, hidrasi & readiness" },
    { key: "DIS", value: Math.round(discipline), label: "Discipline", detail: "Quest & adherence protein" },
  ];
}

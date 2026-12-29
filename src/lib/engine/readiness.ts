import { addDays, bedtimeToNormalizedMinutes, clamp, mean } from "../date";
import { getExercise } from "../exercise-library";
import type { Debuff, ReadinessResult, SleepLog, SystemData } from "../types";

export const READINESS_WEIGHTS = {
  duration: 0.4,
  consistency: 0.15,
  soreness: 0.15,
  energy: 0.15,
  stress: 0.15,
} as const;

export const FATIGUED_THRESHOLD = 50;
export const STRAINED_THRESHOLD = 65;

export function durationScore(durationMin: number): number {
  if (durationMin <= 240) return 0;
  if (durationMin < 360) return clamp(((durationMin - 240) / 120) * 55, 0, 55);
  if (durationMin <= 450) return 55 + ((durationMin - 360) / 90) * 45;
  if (durationMin <= 570) return 100 - ((durationMin - 450) / 120) * 10;
  return 85;
}

/** Circular standard deviation of bedtimes so 23:40 and 00:10 are 30 min apart. */
export function bedtimeStdDevMinutes(logs: SleepLog[]): number {
  if (logs.length < 2) return 0;
  const angles = logs.map((log) => {
    const minutes = bedtimeToNormalizedMinutes(log.bedtime) % 1440;
    return (minutes / 1440) * Math.PI * 2;
  });
  const sinMean = mean(angles.map((angle) => Math.sin(angle)));
  const cosMean = mean(angles.map((angle) => Math.cos(angle)));
  const resultant = Math.hypot(sinMean, cosMean);
  if (resultant >= 1) return 0;
  return Math.sqrt(-2 * Math.log(resultant)) * (1440 / (Math.PI * 2));
}

export function consistencyScore(logs: SleepLog[]): number {
  if (logs.length < 2) return 75;
  return clamp(100 - bedtimeStdDevMinutes(logs) * 1.8, 0, 100);
}

export function computeReadiness(data: SystemData, date: string): ReadinessResult {
  const log = data.sleep.find((item) => item.date === date);
  if (!log) {
    return {
      score: 60,
      hasData: false,
      adjustPct: 0,
      parts: { duration: 0, consistency: 0, soreness: 0, energy: 0, stress: 0 },
    };
  }

  const recent = data.sleep
    .filter((item) => item.date <= date && item.date >= addDays(date, -6))
    .sort((a, b) => a.date.localeCompare(b.date));

  const parts = {
    duration: durationScore(log.durationMin),
    consistency: consistencyScore(recent),
    soreness: ((5 - log.soreness) / 4) * 100,
    energy: ((log.energy - 1) / 4) * 100,
    stress: ((5 - log.stress) / 4) * 100,
  };

  const score = clamp(
    parts.duration * READINESS_WEIGHTS.duration +
      parts.consistency * READINESS_WEIGHTS.consistency +
      parts.soreness * READINESS_WEIGHTS.soreness +
      parts.energy * READINESS_WEIGHTS.energy +
      parts.stress * READINESS_WEIGHTS.stress,
    0,
    100,
  );

  const adjustPct: 0 | 5 | 10 =
    score < FATIGUED_THRESHOLD ? 10 : score < STRAINED_THRESHOLD ? 5 : 0;

  return {
    score: Math.round(score),
    hasData: true,
    adjustPct,
    parts: {
      duration: Math.round(parts.duration),
      consistency: Math.round(parts.consistency),
      soreness: Math.round(parts.soreness),
      energy: Math.round(parts.energy),
      stress: Math.round(parts.stress),
    },
  };
}

/** Simple 7-day consistency readout for the Recovery screen. */
export function sleepConsistency(data: SystemData, date: string): {
  stdDevMin: number;
  averageBedtime: string;
  averageDurationMin: number;
  nightsLogged: number;
} {
  const recent = data.sleep
    .filter((item) => item.date <= date && item.date >= addDays(date, -6))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (recent.length === 0) {
    return { stdDevMin: 0, averageBedtime: "—", averageDurationMin: 0, nightsLogged: 0 };
  }
  const bedtimes = recent.map((item) => bedtimeToNormalizedMinutes(item.bedtime));
  const avgBed = Math.round(mean(bedtimes)) % 1440;
  const hours = Math.floor(avgBed / 60);
  const minutes = avgBed % 60;
  return {
    stdDevMin: Math.round(bedtimeStdDevMinutes(recent)),
    averageBedtime: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    averageDurationMin: Math.round(mean(recent.map((item) => item.durationMin))),
    nightsLogged: recent.length,
  };
}

export function computeDebuffs(
  data: SystemData,
  date: string,
  readiness: ReadinessResult,
): Debuff[] {
  const debuffs: Debuff[] = [];
  const log = data.sleep.find((item) => item.date === date);

  if (readiness.hasData && log && log.durationMin < 360 && readiness.score >= FATIGUED_THRESHOLD) {
    debuffs.push({
      id: "sleep-deprived",
      label: "SLEEP DEPRIVED",
      effect: "-8% Recovery Efficiency",
      severity: "warning",
    });
  }

  if (readiness.hasData && readiness.score < FATIGUED_THRESHOLD) {
    debuffs.push({
      id: "fatigued",
      label: "FATIGUED",
      effect:
        "-10% Recovery Efficiency · sesi hari ini: beban gym -10% & potong 1 set terakhir calisthenics",
      severity: "strain",
    });
  } else if (readiness.hasData && readiness.score < STRAINED_THRESHOLD) {
    debuffs.push({
      id: "strained",
      label: "STRAINED",
      effect:
        "-5% Recovery Efficiency · sesi hari ini: beban gym -5% & potong 1 set terakhir calisthenics · jaga RPE ≤ 8",
      severity: "warning",
    });
  }

  const yesterday = data.nutrition.find((item) => item.date === addDays(date, -1));
  if (yesterday && yesterday.meals.length > 0) {
    const protein = yesterday.meals.reduce((sum, meal) => sum + meal.protein, 0);
    if (protein < data.profile.targets.protein * 0.8) {
      debuffs.push({
        id: "underfed",
        label: "UNDERFED",
        effect: "-5% Strength Output · protein kemarin di bawah 80%",
        severity: "warning",
      });
    }
  }

  return debuffs;
}

export function readinessTone(score: number): "emerald" | "amber" | "danger" | "cyan" {
  if (score >= 75) return "emerald";
  if (score >= STRAINED_THRESHOLD) return "cyan";
  if (score >= FATIGUED_THRESHOLD) return "amber";
  return "danger";
}

export interface AdjustmentMix {
  cali: boolean;
  gym: boolean;
}

/** Which adjustment rules apply, based on the actual exercise modes in a session. */
export function adjustmentMix(exerciseIds: string[]): AdjustmentMix {
  let cali = false;
  let gym = false;
  for (const exerciseId of exerciseIds) {
    if (getExercise(exerciseId).mode === "CALISTHENICS") cali = true;
    else gym = true;
  }
  return { cali, gym };
}

/** Short advice shown before the adjustment is applied (planner, readiness panels). */
export function adjustmentAdvice(exerciseIds: string[], pct: number): string {
  const { cali, gym } = adjustmentMix(exerciseIds);
  if (cali && gym) return `turunkan beban gym ${pct}% dan kurangi 1 set gerakan calisthenics`;
  if (cali) return "kurangi 1 set terakhir tiap gerakan";
  return `turunkan beban ${pct}%`;
}

/** What applyReadinessAdjustment actually changed in the active draft. */
export function appliedAdjustmentSummary(exerciseIds: string[], pct: number): string {
  const { cali, gym } = adjustmentMix(exerciseIds);
  if (cali && gym) {
    return `Beban gym dikurangi -${pct}% dan 1 set terakhir tiap gerakan calisthenics dihapus.`;
  }
  if (cali) return `Volume dikurangi -${pct}% (1 set terakhir tiap gerakan dihapus).`;
  return `Beban kerja dikurangi -${pct}% dari kesiapan tidur malam ini.`;
}

import { mean } from "../date";
import {
  exerciseDisplayName,
  exerciseLevel,
  getExercise,
} from "../exercise-library";
import type { ProgressionSuggestion, SetEntry, SystemData } from "../types";

export interface ExerciseHistory {
  date: string;
  templateName: string;
  sets: SetEntry[];
}

export function lastExerciseSets(
  data: SystemData,
  exerciseId: string,
  today: string,
): ExerciseHistory | null {
  const sessions = data.sessions
    .filter((session) => session.completed && session.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));

  for (const session of sessions) {
    const sets = session.sets.filter((set) => set.exerciseId === exerciseId && set.done);
    if (sets.length > 0) {
      return { date: session.date, templateName: session.templateName, sets };
    }
  }
  return null;
}

export function suggestProgression(
  data: SystemData,
  exerciseId: string,
  today: string,
): ProgressionSuggestion {
  const exercise = getExercise(exerciseId);
  const history = lastExerciseSets(data, exerciseId, today);

  if (!history) {
    return {
      kind: "HOLD_STEADY",
      headline: "Baseline",
      detail: "Belum ada riwayat — catat sesi pertama untuk membuka saran overload.",
    };
  }

  const avgRpe = mean(history.sets.map((set) => set.rpe));
  const rpeLabel = avgRpe.toFixed(1);

  if (exercise.mode === "GYM") {
    const topKg = Math.max(...history.sets.map((set) => set.kg ?? 0));
    const maxReps = Math.max(...history.sets.map((set) => set.reps));
    const minReps = Math.min(...history.sets.map((set) => set.reps));
    const increment = exercise.pattern === "squat" || exercise.pattern === "hinge" ? 5 : 2.5;

    if (avgRpe >= 9.2) {
      return {
        kind: "HOLD_STEADY",
        headline: `Pertahankan ${topKg} kg`,
        detail: `RPE rata-rata ${rpeLabel} — terlalu berat untuk naik. Kunci teknik dulu.`,
      };
    }
    if (minReps >= 8 && avgRpe <= 8) {
      return {
        kind: "LOAD",
        kg: topKg + increment,
        reps: maxReps,
        headline: `${topKg + increment} kg × ${maxReps}`,
        detail: `Semua set ≥8 rep di RPE ${rpeLabel} → naik ${increment} kg.`,
      };
    }
    return {
      kind: "REPS",
      kg: topKg,
      reps: maxReps + 1,
      headline: `${topKg} kg × ${maxReps + 1}`,
      detail: `Tambah 1 rep per set sampai semua set ≥8 rep sebelum naik beban.`,
    };
  }

  // Calisthenics: level up the ladder once the top of the rep range feels easy.
  const currentName = exerciseDisplayName(exerciseId, data.profile);
  const level = exerciseLevel(exerciseId, data.profile);
  const ladder = exercise.ladder ?? [exercise.name];
  const nextName = ladder[Math.min(level + 1, ladder.length) - 1];

  if (exercise.unit === "hold") {
    const topHold = Math.max(...history.sets.map((set) => set.holdSec ?? 0));
    const minHold = Math.min(...history.sets.map((set) => set.holdSec ?? 0));
    if (avgRpe >= 9.2) {
      return {
        kind: "HOLD_STEADY",
        headline: `Pertahankan ${currentName} · ${topHold} dtk`,
        detail: `RPE ${rpeLabel} — tahan level ini sampai terasa lebih ringan.`,
      };
    }
    if (minHold >= 30 && avgRpe <= 8 && level < ladder.length) {
      return {
        kind: "LEVEL",
        level: level + 1,
        holdSec: topHold,
        headline: nextName,
        detail: `Tahan ≥30 dtk di semua set dengan RPE ${rpeLabel} → naik satu tingkat leverage.`,
      };
    }
    return {
      kind: "HOLD",
      holdSec: topHold + 5,
      headline: `${currentName} · ${topHold + 5} dtk`,
      detail: "Tambah 5 detik per set sebelum naik tingkat.",
    };
  }

  const values = history.sets.map((set) => set.reps);
  const maxReps = Math.max(...values);
  const minReps = Math.min(...values);

  if (avgRpe >= 9.2) {
    return {
      kind: "HOLD_STEADY",
      headline: `Pertahankan ${currentName} · ${maxReps} rep`,
      detail: `RPE ${rpeLabel} — terlalu berat untuk naik. Fokus kualitas rep.`,
    };
  }
  if (minReps >= 12 && avgRpe <= 8 && level < ladder.length) {
    return {
      kind: "LEVEL",
      level: level + 1,
      reps: maxReps,
      headline: nextName,
      detail: `Semua set ≥12 rep di RPE ${rpeLabel} → naik ke tingkat leverage berikutnya.`,
    };
  }
  return {
    kind: "REPS",
    reps: maxReps + 1,
    headline: `${currentName} · ${maxReps + 1} rep`,
    detail: "Tambah 1 rep per set sampai semua set ≥12 rep di RPE ≤8.",
  };
}

/** Reduce a working load by the readiness percentage, rounded to 0.5 kg. */
export function reducedLoad(kg: number, pct: number): number {
  return Math.max(0, Math.round((kg * (1 - pct / 100)) * 2) / 2);
}

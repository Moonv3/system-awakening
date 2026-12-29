import { addDays, durationBetween, todayISO } from "./date";
import { ENVIRONMENT_PRESET, getExercise } from "./exercise-library";
import { PRESET_MAP } from "./presets";
import { generateSplit } from "./templates";
import type {
  Environment,
  MealEntry,
  Mode,
  NutritionLog,
  Profile,
  SetEntry,
  SleepLog,
  SystemData,
  Targets,
  WorkoutSession,
} from "./types";

export const DEFAULT_TARGETS: Targets = {
  kcal: 2400,
  protein: 160,
  carbs: 250,
  fat: 70,
  waterMl: 2800,
  sleepMin: 450,
};

export const DEFAULT_ARC = {
  name: "ARC I — FOUNDATION",
  weeks: 4,
  bossLabel: "BOSS MILESTONE",
  bossTarget: "16 sesi selesai dalam 4 minggu",
};

export function baseProfile(): Profile {
  return {
    name: "Hunter",
    mode: "HYBRID",
    environment: "INDOOR_GYM",
    equipment: [...ENVIRONMENT_PRESET.INDOOR_GYM],
    bodyweightKg: 76,
    heightCm: 178,
    dietPhase: "MAINTAIN",
    targets: { ...DEFAULT_TARGETS },
    exerciseLevels: {},
    arc: { ...DEFAULT_ARC, startedAt: addDays(todayISO(), -11) },
    onboarded: false,
  };
}

export function emptyState(profile: Profile = baseProfile()): SystemData {
  return {
    profile,
    sessions: [],
    sleep: [],
    nutrition: [],
    questOverrides: {},
    liteDays: {},
    activeDraft: null,
  };
}

// ── Seed generation ────────────────────────────────────────────────────────

const BASE_LOADS: Record<string, number> = {
  "barbell-bench": 77.5,
  "db-floor-press": 28,
  "db-incline-press": 30,
  "db-overhead-press": 18,
  "barbell-ohp": 47.5,
  "machine-chest-press": 65,
  "cable-fly": 18,
  "db-row": 32,
  "barbell-row": 70,
  "lat-pulldown": 60,
  "cable-row": 62,
  "db-curl": 14,
  "barbell-squat": 105,
  "goblet-squat": 30,
  "leg-press": 180,
  "db-lunge": 20,
  "barbell-deadlift": 140,
  "barbell-rdl": 100,
  "db-rdl": 30,
  "kb-swing": 24,
  "barbell-hip-thrust": 110,
  "cable-crunch": 35,
  "weighted-plank": 10,
  "farmer-carry": 34,
  "suitcase-carry": 28,
};

const AAL_SEED = [
  "Bench terasa berat di set terakhir, tapi tempo tetap terkontrol.",
  "Squat mulai nyaman di kedalaman penuh — fokus bracing.",
  "Pull-up lebih mudah setelah pemanasan scapular yang benar.",
  "Energi turun di akhir sesi; besok turunkan volume sedikit.",
  "Grip hampir gagal di set terakhir row, pakai straps minggu depan.",
  "RPE lebih rendah dari minggu lalu di beban yang sama.",
  "Rest timer 2 menit bikin set berikutnya jauh lebih bersih.",
  "Deadlift terasa cepat; bisa naik 5 kg minggu depan.",
];

const SESSION_OFFSETS = [-14, -13, -11, -10, -7, -6, -4, -3];

const SLEEP_HISTORY: Array<{
  offset: number;
  bedtime: string;
  wake: string;
  soreness: number;
  energy: number;
  stress: number;
}> = [
  { offset: -14, bedtime: "23:00", wake: "06:45", soreness: 2, energy: 4, stress: 2 },
  { offset: -13, bedtime: "22:50", wake: "06:50", soreness: 3, energy: 4, stress: 2 },
  { offset: -12, bedtime: "23:15", wake: "07:00", soreness: 2, energy: 3, stress: 3 },
  { offset: -11, bedtime: "23:05", wake: "06:40", soreness: 2, energy: 4, stress: 2 },
  { offset: -10, bedtime: "22:55", wake: "07:05", soreness: 2, energy: 4, stress: 2 },
  { offset: -9, bedtime: "23:20", wake: "06:55", soreness: 3, energy: 3, stress: 3 },
  { offset: -8, bedtime: "23:10", wake: "06:45", soreness: 3, energy: 4, stress: 2 },
  { offset: -7, bedtime: "22:45", wake: "06:30", soreness: 2, energy: 4, stress: 2 },
  { offset: -6, bedtime: "23:25", wake: "07:10", soreness: 3, energy: 3, stress: 2 },
  { offset: -5, bedtime: "23:00", wake: "06:50", soreness: 2, energy: 4, stress: 3 },
  { offset: -4, bedtime: "22:55", wake: "06:45", soreness: 2, energy: 4, stress: 2 },
  { offset: -3, bedtime: "23:10", wake: "06:55", soreness: 2, energy: 3, stress: 2 },
  { offset: 0, bedtime: "00:40", wake: "06:50", soreness: 4, energy: 2, stress: 4 },
];

const NUTRITION_MENUS: string[][] = [
  ["oat-whey-egg", "nasi-ayam", "dada-nasmer", "whey-pisang", "yogurt-granola"],
  ["nasi-telur-dadar", "tempe-telur", "sate-lontong", "whey-pisang", "yogurt-granola"],
  ["oat-whey-egg", "nasi-ikan", "dada-nasmer", "sate-lontong", "whey-pisang"],
  ["nasi-telur-dadar", "nasi-ayam", "dada-nasmer", "whey-pisang", "yogurt-granola"],
];

function buildMeals(presetIds: string[], date: string): MealEntry[] {
  return presetIds.flatMap((id, index) => {
    const preset = PRESET_MAP[id];
    if (!preset) return [];
    return [
      {
        id: `${date}-${id}-${index}`,
        name: preset.name,
        kcal: preset.kcal,
        protein: preset.protein,
        carbs: preset.carbs,
        fat: preset.fat,
      },
    ];
  });
}

function seedSetsForExercise(
  exerciseId: string,
  date: string,
  weekIndex: number,
  setIndex: number,
): SetEntry[] {
  const exercise = getExercise(exerciseId);
  const baseKg = BASE_LOADS[exerciseId];
  const isCali = exercise.mode === "CALISTHENICS";
  const isHold = exercise.unit === "hold";

  return Array.from({ length: 3 }, (_, index) => {
    const rpeBase = isCali ? 7.5 : 8;
    const rpe = Math.min(9.5, rpeBase + index * 0.3 + (setIndex % 2) * 0.2);
    const kg = isCali ? null : Math.round((baseKg ?? 20) * (1 + weekIndex * 0.02) * 2) / 2;
    const reps = isHold
      ? 0
      : isCali
        ? 9 + (exercise.pattern === "core" ? 3 : 0) + (index === 0 ? 1 : 0)
        : exercise.pattern === "carry"
          ? 20
          : baseKg && baseKg >= 60
            ? 8 - (index === 2 ? 1 : 0)
            : 10 - (index === 2 ? 1 : 0);
    return {
      id: `${date}-${exerciseId}-${index}`,
      exerciseId,
      kg,
      reps,
      holdSec: isHold ? 45 + (index === 0 ? 10 : 0) : null,
      rpe: Math.round(rpe * 2) / 2,
      done: true,
    };
  });
}

export function createDemoState(seedProfile: Profile): SystemData {
  const today = todayISO();
  const profile: Profile = {
    ...seedProfile,
    onboarded: true,
    exerciseLevels: {},
    arc: { ...seedProfile.arc, ...DEFAULT_ARC, startedAt: addDays(today, -11) },
  };

  const split = generateSplit(profile);
  const caliIds = new Set<string>();
  split.forEach((day) =>
    day.exerciseIds.forEach((id) => {
      if (getExercise(id).mode === "CALISTHENICS") caliIds.add(id);
    }),
  );
  caliIds.forEach((id) => {
    if (profile.exerciseLevels[id] === undefined) {
      profile.exerciseLevels[id] = getExercise(id).level;
    }
  });

  const sessions: WorkoutSession[] = [];
  SESSION_OFFSETS.forEach((offset, order) => {
    const date = addDays(today, offset);
    const day = split[order % split.length];
    const weekIndex = Math.floor((offset + 14) / 7);
    const sets = day.exerciseIds.flatMap((exerciseId, exerciseIndex) =>
      seedSetsForExercise(exerciseId, date, weekIndex, exerciseIndex),
    );
    sessions.push({
      id: `seed-${date}-${day.id}`,
      date,
      templateId: day.id,
      templateName: day.name,
      mode: profile.mode,
      environment: profile.environment,
      sets,
      aal: AAL_SEED[order % AAL_SEED.length],
      adjustmentPct: 0,
      durationMin: 48 + (order % 4) * 4,
      completed: true,
      createdAt: `${date}T19:30:00`,
    });
  });

  const sleep: SleepLog[] = SLEEP_HISTORY.map((entry) => ({
    date: addDays(today, entry.offset),
    bedtime: entry.bedtime,
    wake: entry.wake,
    durationMin: durationBetween(entry.bedtime, entry.wake),
    soreness: entry.soreness,
    energy: entry.energy,
    stress: entry.stress,
    note: entry.offset === 0 ? "Begadang menyelesaikan kerjaan. Tidur pendek." : "",
  }));

  const nutrition: NutritionLog[] = SESSION_OFFSETS.map((offset, index) => {
    const date = addDays(today, offset);
    // Sparse mapping so logs don't land on rest-day gaps identically to sessions.
    const presetIds = NUTRITION_MENUS[index % NUTRITION_MENUS.length];
    return {
      date,
      meals: buildMeals(presetIds, date),
      waterMl: 2600 + (index % 4) * 150,
    };
  });
  // Fill the remaining logged days before the gap so adherence looks real.
  [addDays(today, -12), addDays(today, -9), addDays(today, -8), addDays(today, -5)].forEach(
    (date, index) => {
      if (nutrition.some((log) => log.date === date)) return;
      nutrition.push({
        date,
        meals: buildMeals(NUTRITION_MENUS[(index + 1) % NUTRITION_MENUS.length], date),
        waterMl: 2450 + index * 100,
      });
    },
  );
  nutrition.sort((a, b) => a.date.localeCompare(b.date));

  return {
    profile,
    sessions,
    sleep,
    nutrition,
    questOverrides: {},
    liteDays: {},
    activeDraft: null,
  };
}

export const ONBOARDING_MODES: { id: Mode; label: string; blurb: string }[] = [
  {
    id: "CALISTHENICS",
    label: "Calisthenics",
    blurb: "Bodyweight, leverage ladder, rings & bar. Fokus kontrol dan progresi gerakan.",
  },
  {
    id: "GYM",
    label: "Gym",
    blurb: "Beban eksternal, barbell & mesin. Progresi kg, e1RM, dan volume.",
  },
  {
    id: "HYBRID",
    label: "Hybrid",
    blurb: "Gabungan keduanya. Bisa ganti mode tiap sesi.",
  },
];

export const ONBOARDING_ENVIRONMENTS: {
  id: Environment;
  label: string;
  blurb: string;
}[] = [
  { id: "HOME", label: "Home", blurb: "Pull-up bar, band, dumbbell ringan, matras." },
  { id: "INDOOR_GYM", label: "Indoor Gym", blurb: "Peralatan lengkap: barbell, mesin, cable, rings." },
  { id: "OUTDOOR_GYM", label: "Outdoor Gym", blurb: "Pull-up bar, dip bar, parallettes, bench." },
];

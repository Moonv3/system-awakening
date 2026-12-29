import { durationBetween, parseISO, toISODate } from "./date";
import { EQUIPMENT } from "./exercise-library";
import { baseProfile, emptyState } from "./seed";
import type {
  DietPhase,
  Environment,
  EquipmentId,
  MealEntry,
  Mode,
  NutritionLog,
  Profile,
  ProgramArc,
  QuestId,
  Rank,
  SetEntry,
  SleepLog,
  SystemData,
  Targets,
  WorkoutSession,
} from "./types";

export const BACKUP_APP = "system-awakening";
export const BACKUP_VERSION = 1;
export const BACKUP_MAX_BYTES = 2 * 1024 * 1024;

const MODES: readonly Mode[] = ["CALISTHENICS", "GYM", "HYBRID"];
const ENVIRONMENTS: readonly Environment[] = ["HOME", "INDOOR_GYM", "OUTDOOR_GYM"];
const DIET_PHASES: readonly DietPhase[] = ["CUT", "MAINTAIN", "BULK", "REFED"];
const RANKS: readonly Rank[] = ["E", "D", "C", "B", "A", "S"];
const QUEST_IDS: readonly QuestId[] = ["gym", "macro", "sleep"];
const EQUIPMENT_IDS = new Set<string>(EQUIPMENT.map((item) => item.id));
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export type ParseBackupResult =
  | { ok: true; data: SystemData; lastSeenRank: Rank | null }
  | { ok: false; error: string };

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const number = finite(value);
  if (number === null) return fallback;
  return Math.min(max, Math.max(min, number));
}

function text(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : fallback;
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return null;
  return toISODate(parseISO(value)) === value ? value : null;
}

function clock(value: unknown, fallback: string): string {
  return typeof value === "string" && CLOCK.test(value) ? value : fallback;
}

/** Serialize everything the app persists, plus a header that identifies the file. */
export function buildBackup(
  data: SystemData,
  lastSeenRank: Rank | null,
  exportedAt: string = new Date().toISOString(),
): string {
  return JSON.stringify(
    {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt,
      data: {
        profile: data.profile,
        sessions: data.sessions,
        sleep: data.sleep,
        nutrition: data.nutrition,
        questOverrides: data.questOverrides,
        liteDays: data.liteDays,
        activeDraft: data.activeDraft,
      },
      lastSeenRank,
    },
    null,
    2,
  );
}

function sanitizeProfile(raw: Obj, fallback: Profile): Profile {
  const targetsRaw = isObj(raw.targets) ? raw.targets : {};
  const targets: Targets = {
    kcal: Math.round(clampNumber(targetsRaw.kcal, fallback.targets.kcal, 800, 10_000)),
    protein: Math.round(clampNumber(targetsRaw.protein, fallback.targets.protein, 30, 500)),
    carbs: Math.round(clampNumber(targetsRaw.carbs, fallback.targets.carbs, 0, 1500)),
    fat: Math.round(clampNumber(targetsRaw.fat, fallback.targets.fat, 0, 400)),
    waterMl: Math.round(clampNumber(targetsRaw.waterMl, fallback.targets.waterMl, 500, 10_000)),
    sleepMin: Math.round(clampNumber(targetsRaw.sleepMin, fallback.targets.sleepMin, 240, 900)),
  };

  const arcRaw = isObj(raw.arc) ? raw.arc : {};
  const arc: ProgramArc = {
    name: text(arcRaw.name, fallback.arc.name, 40),
    weeks: Math.round(clampNumber(arcRaw.weeks, fallback.arc.weeks, 1, 16)),
    startedAt: isoDate(arcRaw.startedAt) ?? fallback.arc.startedAt,
    bossLabel: text(arcRaw.bossLabel, fallback.arc.bossLabel, 40),
    bossTarget: text(arcRaw.bossTarget, fallback.arc.bossTarget, 80),
  };

  const exerciseLevels: Record<string, number> = {};
  if (isObj(raw.exerciseLevels)) {
    for (const [id, level] of Object.entries(raw.exerciseLevels)) {
      if (id.length === 0 || id.length > 64) continue;
      const number = finite(level);
      if (number === null) continue;
      exerciseLevels[id] = Math.round(clampNumber(number, 1, 1, 10));
    }
  }

  const equipment: EquipmentId[] = Array.isArray(raw.equipment)
    ? (Array.from(
        new Set(
          raw.equipment.filter(
            (item): item is string => typeof item === "string" && EQUIPMENT_IDS.has(item),
          ),
        ),
      ) as EquipmentId[])
    : [];
  const resolvedEquipment = equipment.length > 0 ? equipment : [...fallback.equipment];
  if (!resolvedEquipment.includes("none")) resolvedEquipment.unshift("none");

  return {
    name: text(typeof raw.name === "string" ? raw.name.trim() : raw.name, fallback.name, 24),
    mode: MODES.includes(raw.mode as Mode) ? (raw.mode as Mode) : fallback.mode,
    environment: ENVIRONMENTS.includes(raw.environment as Environment)
      ? (raw.environment as Environment)
      : fallback.environment,
    equipment: resolvedEquipment,
    bodyweightKg:
      Math.round(clampNumber(raw.bodyweightKg, fallback.bodyweightKg, 30, 250) * 10) / 10,
    heightCm: Math.round(clampNumber(raw.heightCm, fallback.heightCm, 120, 230)),
    dietPhase: DIET_PHASES.includes(raw.dietPhase as DietPhase)
      ? (raw.dietPhase as DietPhase)
      : fallback.dietPhase,
    targets,
    exerciseLevels,
    arc,
    onboarded: true,
  };
}

function sanitizeSet(raw: unknown, fallbackId: string): SetEntry | null {
  if (!isObj(raw)) return null;
  const exerciseId = text(raw.exerciseId, "", 64);
  if (!exerciseId) return null;
  const kg = finite(raw.kg);
  const holdSec = finite(raw.holdSec);
  return {
    id: text(raw.id, fallbackId, 80),
    exerciseId,
    kg: kg === null ? null : Math.round(clampNumber(kg, 0, 0, 2000) * 100) / 100,
    reps: Math.round(clampNumber(raw.reps, 0, 0, 1000)),
    holdSec: holdSec === null ? null : Math.round(clampNumber(holdSec, 0, 0, 3600)),
    rpe: Math.round(clampNumber(raw.rpe, 8, 1, 10) * 2) / 2,
    done: raw.done === true,
  };
}

function sanitizeSession(raw: unknown, index: number, completed: boolean): WorkoutSession | null {
  if (!isObj(raw)) return null;
  const date = isoDate(raw.date);
  if (!date || !Array.isArray(raw.sets)) return null;

  const id = text(raw.id, `import-${date}-${index}`, 80);
  const seenIds = new Set<string>();
  const sets: SetEntry[] = [];
  raw.sets.forEach((item, setIndex) => {
    const entry = sanitizeSet(item, `${id}-set-${setIndex}`);
    if (!entry) return;
    if (seenIds.has(entry.id)) entry.id = `${id}-set-${setIndex}`;
    seenIds.add(entry.id);
    sets.push(entry);
  });
  if (sets.length === 0) return null;

  return {
    id,
    date,
    templateId: text(raw.templateId, "custom", 64),
    templateName: text(raw.templateName, "Sesi Impor", 64),
    mode: MODES.includes(raw.mode as Mode) ? (raw.mode as Mode) : "HYBRID",
    environment: ENVIRONMENTS.includes(raw.environment as Environment)
      ? (raw.environment as Environment)
      : "INDOOR_GYM",
    sets,
    aal: typeof raw.aal === "string" ? raw.aal.slice(0, 140) : "",
    adjustmentPct: raw.adjustmentPct === 5 || raw.adjustmentPct === 10 ? raw.adjustmentPct : 0,
    durationMin: Math.round(clampNumber(raw.durationMin, 1, 0, 1440)),
    completed,
    createdAt:
      typeof raw.createdAt === "string" && raw.createdAt.length > 0 && raw.createdAt.length <= 40
        ? raw.createdAt
        : `${date}T12:00:00`,
  };
}

function dedupeByDate<T extends { date: string }>(items: T[]): T[] {
  const byDate = new Map<string, T>();
  for (const item of items) byDate.set(item.date, item);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function sanitizeSleep(raw: unknown): SleepLog | null {
  if (!isObj(raw)) return null;
  const date = isoDate(raw.date);
  if (!date) return null;
  const bedtime = clock(raw.bedtime, "23:00");
  const wake = clock(raw.wake, "07:00");
  const duration = finite(raw.durationMin);
  const durationMin =
    duration !== null && duration > 0 ? duration : durationBetween(bedtime, wake);
  return {
    date,
    bedtime,
    wake,
    durationMin: Math.round(clampNumber(durationMin, 0, 0, 1440)),
    soreness: Math.round(clampNumber(raw.soreness, 3, 1, 5)),
    energy: Math.round(clampNumber(raw.energy, 3, 1, 5)),
    stress: Math.round(clampNumber(raw.stress, 3, 1, 5)),
    note: typeof raw.note === "string" ? raw.note.slice(0, 200) : "",
  };
}

function sanitizeMeal(raw: unknown, fallbackId: string): MealEntry | null {
  if (!isObj(raw)) return null;
  return {
    id: text(raw.id, fallbackId, 80),
    name: text(raw.name, "Menu impor", 80),
    kcal: Math.round(clampNumber(raw.kcal, 0, 0, 10_000)),
    protein: Math.round(clampNumber(raw.protein, 0, 0, 1000)),
    carbs: Math.round(clampNumber(raw.carbs, 0, 0, 2000)),
    fat: Math.round(clampNumber(raw.fat, 0, 0, 1000)),
  };
}

function sanitizeNutrition(raw: unknown, index: number): NutritionLog | null {
  if (!isObj(raw)) return null;
  const date = isoDate(raw.date);
  if (!date) return null;

  const seenIds = new Set<string>();
  const meals: MealEntry[] = [];
  if (Array.isArray(raw.meals)) {
    raw.meals.forEach((item, mealIndex) => {
      const meal = sanitizeMeal(item, `${date}-meal-${index}-${mealIndex}`);
      if (!meal) return;
      if (seenIds.has(meal.id)) meal.id = `${date}-meal-${index}-${mealIndex}`;
      seenIds.add(meal.id);
      meals.push(meal);
    });
  }
  const waterMl = Math.round(clampNumber(raw.waterMl, 0, 0, 20_000));
  if (meals.length === 0 && waterMl === 0) return null;
  return { date, meals, waterMl };
}

function sanitizeQuestOverrides(raw: unknown): SystemData["questOverrides"] {
  const result: SystemData["questOverrides"] = {};
  if (!isObj(raw)) return result;
  for (const [dateKey, value] of Object.entries(raw)) {
    const date = isoDate(dateKey);
    if (!date || !isObj(value)) continue;
    const day: Partial<Record<QuestId, boolean>> = {};
    for (const id of QUEST_IDS) {
      const flag = value[id];
      if (typeof flag === "boolean") day[id] = flag;
    }
    if (Object.keys(day).length > 0) result[date] = day;
  }
  return result;
}

function sanitizeLiteDays(raw: unknown): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  if (!isObj(raw)) return result;
  for (const [dateKey, value] of Object.entries(raw)) {
    const date = isoDate(dateKey);
    if (date && value === true) result[date] = true;
  }
  return result;
}

/**
 * Validate and sanitize a backup file. Returns a friendly Indonesian error when
 * the envelope is wrong; individual malformed entries are dropped or clamped so
 * a partially corrupted file can never crash the app after import.
 */
export function parseBackup(raw: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "File bukan JSON yang valid." };
  }
  if (!isObj(parsed) || parsed.app !== BACKUP_APP) {
    return { ok: false, error: "Bukan file backup System Awakening." };
  }
  const version = finite(parsed.version);
  if (version === null || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: "Versi backup tidak dikenali." };
  }
  if (version > BACKUP_VERSION) {
    return {
      ok: false,
      error: `Backup dibuat versi lebih baru (v${version}). Perbarui aplikasi sebelum memulihkannya.`,
    };
  }
  const rawData = parsed.data;
  if (!isObj(rawData) || !isObj(rawData.profile)) {
    return { ok: false, error: "Struktur backup tidak lengkap: profil tidak ditemukan." };
  }
  if (
    !Array.isArray(rawData.sessions) ||
    !Array.isArray(rawData.sleep) ||
    !Array.isArray(rawData.nutrition)
  ) {
    return {
      ok: false,
      error: "Struktur backup tidak lengkap: data sesi, tidur, atau nutrisi hilang.",
    };
  }

  const defaults = emptyState(baseProfile());
  const profile = sanitizeProfile(rawData.profile, defaults.profile);

  const sessions: WorkoutSession[] = [];
  const sessionIds = new Set<string>();
  rawData.sessions.forEach((item, index) => {
    const session = sanitizeSession(item, index, true);
    if (!session) return;
    if (sessionIds.has(session.id)) session.id = `${session.id}-${index}`;
    sessionIds.add(session.id);
    sessions.push(session);
  });
  sessions.sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );

  const sleep = dedupeByDate(
    rawData.sleep
      .map((item) => sanitizeSleep(item))
      .filter((item): item is SleepLog => item !== null),
  );
  const nutrition = dedupeByDate(
    rawData.nutrition
      .map((item, index) => sanitizeNutrition(item, index))
      .filter((item): item is NutritionLog => item !== null),
  );
  const activeDraft = isObj(rawData.activeDraft)
    ? sanitizeSession(rawData.activeDraft, 0, false)
    : null;

  const data: SystemData = {
    profile,
    sessions,
    sleep,
    nutrition,
    questOverrides: sanitizeQuestOverrides(rawData.questOverrides),
    liteDays: sanitizeLiteDays(rawData.liteDays),
    activeDraft,
  };
  const lastSeenRank = RANKS.includes(parsed.lastSeenRank as Rank)
    ? (parsed.lastSeenRank as Rank)
    : null;

  return { ok: true, data, lastSeenRank };
}

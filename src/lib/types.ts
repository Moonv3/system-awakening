export type Mode = "CALISTHENICS" | "GYM" | "HYBRID";

export type Environment = "HOME" | "INDOOR_GYM" | "OUTDOOR_GYM";

export type EquipmentId =
  | "none"
  | "mat"
  | "bands"
  | "pullup-bar"
  | "dip-bar"
  | "parallettes"
  | "rings"
  | "barbell"
  | "rack"
  | "bench"
  | "dumbbells"
  | "kettlebell"
  | "cable"
  | "machines"
  | "weighted-vest";

export type Pattern = "push" | "pull" | "squat" | "hinge" | "core" | "carry";

export type DietPhase = "CUT" | "MAINTAIN" | "BULK" | "REFED";

export type Rank = "E" | "D" | "C" | "B" | "A" | "S";

export type QuestId = "gym" | "macro" | "sleep";

export type StatKey = "STR" | "END" | "VIT" | "DIS";

export type ExerciseUnit = "reps" | "hold";

export type ExerciseMode = "CALISTHENICS" | "GYM";

export interface Exercise {
  id: string;
  name: string;
  mode: ExerciseMode;
  pattern: Pattern;
  equipment: EquipmentId[];
  level: number;
  unit: ExerciseUnit;
  focus: string;
  /** Ordered progression ladder for calisthenics movements. */
  ladder?: string[];
}

export interface SetEntry {
  id: string;
  exerciseId: string;
  kg: number | null;
  reps: number;
  holdSec: number | null;
  rpe: number;
  done: boolean;
}

export interface WorkoutSession {
  id: string;
  date: string;
  templateId: string;
  templateName: string;
  mode: Mode;
  environment: Environment;
  sets: SetEntry[];
  aal: string;
  adjustmentPct: number;
  durationMin: number;
  completed: boolean;
  createdAt: string;
}

export interface SleepLog {
  date: string;
  bedtime: string;
  wake: string;
  durationMin: number;
  soreness: number;
  energy: number;
  stress: number;
  note: string;
}

export interface MealEntry {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionLog {
  date: string;
  meals: MealEntry[];
  waterMl: number;
}

export interface Targets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  sleepMin: number;
}

export interface ProgramArc {
  name: string;
  weeks: number;
  startedAt: string;
  bossLabel: string;
  bossTarget: string;
}

export interface Profile {
  name: string;
  mode: Mode;
  environment: Environment;
  equipment: EquipmentId[];
  bodyweightKg: number;
  heightCm: number;
  dietPhase: DietPhase;
  targets: Targets;
  exerciseLevels: Record<string, number>;
  arc: ProgramArc;
  onboarded: boolean;
}

export interface QuestState {
  id: QuestId;
  type: "GYM" | "MACRO" | "SLEEP";
  label: string;
  detail: string;
  xp: number;
  done: boolean;
  auto: boolean;
  manual: boolean;
}

export interface Debuff {
  id: string;
  label: string;
  effect: string;
  severity: "warning" | "strain";
}

export interface ReadinessResult {
  score: number;
  hasData: boolean;
  adjustPct: 0 | 5 | 10;
  parts: {
    duration: number;
    consistency: number;
    soreness: number;
    energy: number;
    stress: number;
  };
}

export interface StatResult {
  key: StatKey;
  value: number;
  label: string;
  detail: string;
}

export interface ProgressionSuggestion {
  kind: "LOAD" | "LEVEL" | "REPS" | "HOLD" | "HOLD_STEADY";
  headline: string;
  detail: string;
  kg?: number;
  reps?: number;
  holdSec?: number;
  level?: number;
}

export interface ComebackArc {
  active: boolean;
  daysMissed: number;
  dayIndex: number;
  totalDays: number;
  title: string;
  target: string;
}

export interface TemplateDay {
  id: string;
  name: string;
  subtitle: string;
  exerciseIds: string[];
}

export interface SystemData {
  profile: Profile;
  sessions: WorkoutSession[];
  sleep: SleepLog[];
  nutrition: NutritionLog[];
  questOverrides: Record<string, Partial<Record<QuestId, boolean>>>;
  liteDays: Record<string, boolean>;
  activeDraft: WorkoutSession | null;
}

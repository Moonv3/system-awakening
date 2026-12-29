import type { Environment, EquipmentId, Exercise, Mode, Profile } from "./types";

export const EQUIPMENT: { id: EquipmentId; label: string; short: string }[] = [
  { id: "none", label: "Tanpa alat", short: "BW" },
  { id: "mat", label: "Matras", short: "MAT" },
  { id: "bands", label: "Resistance band", short: "BAND" },
  { id: "pullup-bar", label: "Pull-up bar", short: "BAR" },
  { id: "dip-bar", label: "Dip bar", short: "DIP" },
  { id: "parallettes", label: "Parallettes", short: "PBL" },
  { id: "rings", label: "Gymnastic rings", short: "RING" },
  { id: "barbell", label: "Barbell", short: "BB" },
  { id: "rack", label: "Squat rack", short: "RACK" },
  { id: "bench", label: "Bench", short: "BNCH" },
  { id: "dumbbells", label: "Dumbbell", short: "DB" },
  { id: "kettlebell", label: "Kettlebell", short: "KB" },
  { id: "cable", label: "Cable station", short: "CBL" },
  { id: "machines", label: "Mesin gym", short: "MACH" },
  { id: "weighted-vest", label: "Weighted vest", short: "VEST" },
];

export const ENVIRONMENT_LABEL: Record<Environment, string> = {
  HOME: "Home",
  INDOOR_GYM: "Indoor Gym",
  OUTDOOR_GYM: "Outdoor Gym",
};

export const ENVIRONMENT_PRESET: Record<Environment, EquipmentId[]> = {
  HOME: ["none", "mat", "bands", "dumbbells", "pullup-bar"],
  OUTDOOR_GYM: ["none", "mat", "pullup-bar", "dip-bar", "parallettes", "bands", "bench"],
  INDOOR_GYM: [
    "none",
    "mat",
    "bands",
    "pullup-bar",
    "dip-bar",
    "parallettes",
    "rings",
    "barbell",
    "rack",
    "bench",
    "dumbbells",
    "kettlebell",
    "cable",
    "machines",
    "weighted-vest",
  ],
};

export const MODE_LABEL: Record<Mode, string> = {
  CALISTHENICS: "Calisthenics",
  GYM: "Gym",
  HYBRID: "Hybrid",
};

const c = (
  id: string,
  name: string,
  pattern: Exercise["pattern"],
  equipment: EquipmentId[],
  level: number,
  focus: string,
  unit: Exercise["unit"] = "reps",
  ladder?: string[],
): Exercise => ({
  id,
  name,
  mode: "CALISTHENICS",
  pattern,
  equipment,
  level,
  unit,
  focus,
  ladder,
});

const g = (
  id: string,
  name: string,
  pattern: Exercise["pattern"],
  equipment: EquipmentId[],
  level: number,
  focus: string,
  unit: Exercise["unit"] = "reps",
): Exercise => ({
  id,
  name,
  mode: "GYM",
  pattern,
  equipment,
  level,
  unit,
  focus,
});

export const EXERCISES: Exercise[] = [
  // ── Calisthenics · push ────────────────────────────────────────────────
  c("band-chest-press", "Band Chest Press", "push", ["bands"], 1, "Dada", "reps", [
    "Band Chest Press",
    "Push-Up",
    "Decline Push-Up",
    "Archer Push-Up",
    "One-Arm Push-Up",
  ]),
  c("incline-pushup", "Incline Push-Up", "push", ["bench"], 1, "Dada", "reps", [
    "Incline Push-Up",
    "Push-Up",
    "Decline Push-Up",
    "Archer Push-Up",
    "Pseudo Planche Push-Up",
  ]),
  c("knee-pushup", "Knee Push-Up", "push", ["mat"], 1, "Dada", "reps", [
    "Knee Push-Up",
    "Push-Up",
    "Decline Push-Up",
    "Archer Push-Up",
    "One-Arm Push-Up",
  ]),
  c("bench-dip", "Bench Dip", "push", ["bench"], 1, "Trisep", "reps", [
    "Bench Dip",
    "Parallel Bar Dip",
    "Ring Dip",
    "Weighted Dip",
    "One-Arm Dip",
  ]),
  c("pushup", "Push-Up", "push", ["none"], 2, "Dada", "reps", [
    "Knee Push-Up",
    "Push-Up",
    "Decline Push-Up",
    "Archer Push-Up",
    "One-Arm Push-Up",
  ]),
  c("diamond-pushup", "Diamond Push-Up", "push", ["none"], 3, "Trisep", "reps", [
    "Push-Up",
    "Diamond Push-Up",
    "Ring Push-Up",
    "Ring Dip",
    "Pseudo Planche Push-Up",
  ]),
  c("dip", "Parallel Bar Dip", "push", ["dip-bar"], 3, "Trisep", "reps", [
    "Bench Dip",
    "Parallel Bar Dip",
    "Ring Dip",
    "Weighted Dip",
    "One-Arm Dip",
  ]),
  c("pike-pushup", "Pike Push-Up", "push", ["none"], 3, "Bahu", "reps", [
    "Pike Push-Up",
    "Elevated Pike Push-Up",
    "Wall Handstand Push-Up",
    "Free Handstand Push-Up",
    "One-Arm Handstand Push-Up",
  ]),
  c("ring-pushup", "Ring Push-Up", "push", ["rings"], 4, "Dada", "reps", [
    "Push-Up",
    "Ring Push-Up",
    "Ring Dip",
    "Archer Push-Up",
    "Pseudo Planche Push-Up",
  ]),
  c("ring-dip", "Ring Dip", "push", ["rings"], 4, "Trisep", "reps", [
    "Bench Dip",
    "Parallel Bar Dip",
    "Ring Dip",
    "Weighted Ring Dip",
    "One-Arm Ring Dip",
  ]),
  c("pseudo-planche", "Pseudo Planche Push-Up", "push", ["parallettes"], 4, "Dada", "reps", [
    "Push-Up",
    "Pike Push-Up",
    "Pseudo Planche Push-Up",
    "Tuck Planche Push-Up",
    "Full Planche Push-Up",
  ]),
  c("wall-hspu", "Wall Handstand Push-Up", "push", ["none"], 5, "Bahu", "reps", [
    "Pike Push-Up",
    "Elevated Pike Push-Up",
    "Wall Handstand Push-Up",
    "Free Handstand Push-Up",
    "One-Arm Handstand Push-Up",
  ]),

  // ── Calisthenics · pull ────────────────────────────────────────────────
  c("table-row", "Bodyweight Table Row", "pull", ["none"], 1, "Punggung", "reps", [
    "Table Row",
    "Inverted Row",
    "Pull-Up",
    "Archer Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("band-row", "Band Row", "pull", ["bands"], 1, "Punggung", "reps", [
    "Band Row",
    "Inverted Row",
    "Pull-Up",
    "Archer Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("band-face-pull", "Band Face Pull", "pull", ["bands"], 2, "Bahu Belakang", "reps", [
    "Band Face Pull",
    "Ring Face Pull",
    "Ring Row",
    "Archer Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("inverted-row", "Inverted Row", "pull", ["pullup-bar"], 2, "Punggung", "reps", [
    "Table Row",
    "Inverted Row",
    "Pull-Up",
    "Archer Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("dead-hang", "Dead Hang", "pull", ["pullup-bar"], 2, "Grip", "hold", [
    "Dead Hang",
    "Active Hang",
    "Scapular Pull-Up",
    "Pull-Up",
    "Archer Pull-Up",
  ]),
  c("chinup", "Chin-Up", "pull", ["pullup-bar"], 3, "Bisep", "reps", [
    "Inverted Row",
    "Chin-Up",
    "Archer Chin-Up",
    "Weighted Chin-Up",
    "One-Arm Chin-Up",
  ]),
  c("pullup", "Pull-Up", "pull", ["pullup-bar"], 3, "Punggung", "reps", [
    "Inverted Row",
    "Pull-Up",
    "Archer Pull-Up",
    "Weighted Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("ring-row", "Ring Row", "pull", ["rings"], 3, "Punggung", "reps", [
    "Inverted Row",
    "Ring Row",
    "Pull-Up",
    "Archer Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("wide-pullup", "Wide Pull-Up", "pull", ["pullup-bar"], 4, "Lats", "reps", [
    "Pull-Up",
    "Wide Pull-Up",
    "Archer Pull-Up",
    "Weighted Pull-Up",
    "One-Arm Pull-Up",
  ]),
  c("band-curl", "Band Biceps Curl", "pull", ["bands"], 2, "Bisep", "reps", [
    "Band Biceps Curl",
    "Ring Biceps Curl",
    "Chin-Up",
    "Weighted Chin-Up",
    "One-Arm Chin-Up",
  ]),

  // ── Calisthenics · squat ───────────────────────────────────────────────
  c("wall-sit", "Wall Sit", "squat", ["none"], 1, "Kuadrisep", "hold", [
    "Wall Sit",
    "Bodyweight Squat",
    "Split Squat",
    "Bulgarian Split Squat",
    "Pistol Squat",
  ]),
  c("bodyweight-squat", "Bodyweight Squat", "squat", ["none"], 1, "Kuadrisep", "reps", [
    "Bodyweight Squat",
    "Split Squat",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("step-up", "Step-Up", "squat", ["bench"], 2, "Kuadrisep", "reps", [
    "Step-Up",
    "Reverse Lunge",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("split-squat", "Split Squat", "squat", ["none"], 2, "Kuadrisep", "reps", [
    "Split Squat",
    "Reverse Lunge",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("reverse-lunge", "Reverse Lunge", "squat", ["none"], 2, "Kuadrisep", "reps", [
    "Bodyweight Squat",
    "Reverse Lunge",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("jump-squat", "Jump Squat", "squat", ["none"], 3, "Power", "reps", [
    "Bodyweight Squat",
    "Jump Squat",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("bulgarian-split", "Bulgarian Split Squat", "squat", ["bench"], 3, "Kuadrisep", "reps", [
    "Split Squat",
    "Reverse Lunge",
    "Bulgarian Split Squat",
    "Shrimp Squat",
    "Pistol Squat",
  ]),
  c("pistol-progression", "Pistol Squat Progression", "squat", ["bench"], 4, "Kuadrisep", "reps", [
    "Bulgarian Split Squat",
    "Box Pistol Squat",
    "Pistol Squat",
    "Weighted Pistol Squat",
    "Shrimp Squat",
  ]),

  // ── Calisthenics · hinge ───────────────────────────────────────────────
  c("glute-bridge", "Glute Bridge", "hinge", ["mat"], 1, "Glute", "reps", [
    "Glute Bridge",
    "Single-Leg Glute Bridge",
    "Nordic Curl Negative",
    "Nordic Curl",
    "Weighted Nordic Curl",
  ]),
  c("single-leg-bridge", "Single-Leg Glute Bridge", "hinge", ["mat"], 2, "Glute", "reps", [
    "Glute Bridge",
    "Single-Leg Glute Bridge",
    "Nordic Curl Negative",
    "Nordic Curl",
    "Weighted Nordic Curl",
  ]),
  c("band-good-morning", "Band Good Morning", "hinge", ["bands"], 2, "Hamstring", "reps", [
    "Glute Bridge",
    "Band Good Morning",
    "Nordic Curl Negative",
    "Nordic Curl",
    "Weighted Nordic Curl",
  ]),
  c("nordic-negative", "Nordic Curl Negative", "hinge", ["mat"], 4, "Hamstring", "reps", [
    "Single-Leg Glute Bridge",
    "Nordic Curl Negative",
    "Nordic Curl",
    "Weighted Nordic Curl",
    "Full Range Nordic Curl",
  ]),

  // ── Calisthenics · core ────────────────────────────────────────────────
  c("plank", "Plank", "core", ["mat"], 1, "Core", "hold", [
    "Plank",
    "Long-Lever Plank",
    "Hollow Hold",
    "L-Sit",
    "V-Sit",
  ]),
  c("dead-bug", "Dead Bug", "core", ["mat"], 1, "Core", "reps", [
    "Dead Bug",
    "Bird Dog",
    "Hollow Rock",
    "Hanging Knee Raise",
    "Toes to Bar",
  ]),
  c("bird-dog", "Bird Dog", "core", ["mat"], 1, "Core", "reps", [
    "Bird Dog",
    "Dead Bug",
    "Hollow Rock",
    "Hanging Knee Raise",
    "Toes to Bar",
  ]),
  c("hollow-hold", "Hollow Hold", "core", ["mat"], 2, "Core", "hold", [
    "Plank",
    "Hollow Hold",
    "Hollow Rock",
    "L-Sit",
    "V-Sit",
  ]),
  c("side-plank", "Side Plank", "core", ["mat"], 2, "Oblique", "hold", [
    "Side Plank",
    "Weighted Side Plank",
    "Hanging Knee Raise",
    "L-Sit",
    "V-Sit",
  ]),
  c("hanging-knee-raise", "Hanging Knee Raise", "core", ["pullup-bar"], 3, "Core", "reps", [
    "Dead Bug",
    "Hollow Rock",
    "Hanging Knee Raise",
    "Hanging Leg Raise",
    "Toes to Bar",
  ]),
  c("l-sit", "L-Sit", "core", ["parallettes"], 4, "Core", "hold", [
    "Hollow Hold",
    "Tuck L-Sit",
    "L-Sit",
    "V-Sit",
    "Manna",
  ]),
  c("hanging-leg-raise", "Hanging Leg Raise", "core", ["pullup-bar"], 4, "Core", "reps", [
    "Hanging Knee Raise",
    "Hanging Leg Raise",
    "Toes to Bar",
    "Windshield Wiper",
    "Front Lever Raise",
  ]),

  // ── Calisthenics · carry / conditioning ────────────────────────────────
  c("bear-crawl", "Bear Crawl", "carry", ["mat"], 2, "Full Body", "hold", [
    "Bear Crawl",
    "Loaded Bear Crawl",
    "Weighted Bear Crawl",
    "Vest Bear Crawl",
    "Heavy Vest Bear Crawl",
  ]),
  c("vest-walk", "Weighted Vest Walk", "carry", ["weighted-vest"], 2, "Kondisi", "hold", [
    "Bodyweight Walk",
    "Weighted Vest Walk",
    "Heavy Vest Walk",
    "Hill Vest Walk",
    "Ruck March",
  ]),

  // ── Gym · push ─────────────────────────────────────────────────────────
  g("barbell-bench", "Barbell Bench Press", "push", ["barbell", "bench"], 3, "Dada"),
  g("db-floor-press", "Dumbbell Floor Press", "push", ["dumbbells"], 2, "Dada"),
  g("db-incline-press", "Dumbbell Incline Press", "push", ["dumbbells", "bench"], 3, "Dada Atas"),
  g("db-overhead-press", "Dumbbell Overhead Press", "push", ["dumbbells"], 2, "Bahu"),
  g("barbell-ohp", "Barbell Overhead Press", "push", ["barbell"], 3, "Bahu"),
  g("machine-chest-press", "Machine Chest Press", "push", ["machines"], 2, "Dada"),
  g("cable-fly", "Cable Fly", "push", ["cable"], 2, "Dada"),

  // ── Gym · pull ─────────────────────────────────────────────────────────
  g("db-row", "Dumbbell Row", "pull", ["dumbbells"], 2, "Punggung"),
  g("barbell-row", "Barbell Row", "pull", ["barbell"], 3, "Punggung"),
  g("lat-pulldown", "Lat Pulldown", "pull", ["machines"], 2, "Lats"),
  g("cable-row", "Cable Seated Row", "pull", ["cable"], 2, "Punggung"),
  g("db-curl", "Dumbbell Curl", "pull", ["dumbbells"], 1, "Bisep"),

  // ── Gym · squat ────────────────────────────────────────────────────────
  g("barbell-squat", "Barbell Back Squat", "squat", ["barbell", "rack"], 3, "Kuadrisep"),
  g("goblet-squat", "Goblet Squat", "squat", ["dumbbells"], 2, "Kuadrisep"),
  g("leg-press", "Leg Press", "squat", ["machines"], 2, "Kuadrisep"),
  g("db-lunge", "Dumbbell Lunge", "squat", ["dumbbells"], 2, "Kuadrisep"),

  // ── Gym · hinge ────────────────────────────────────────────────────────
  g("barbell-deadlift", "Barbell Deadlift", "hinge", ["barbell"], 3, "Hamstring"),
  g("barbell-rdl", "Romanian Deadlift", "hinge", ["barbell"], 3, "Hamstring"),
  g("db-rdl", "Dumbbell RDL", "hinge", ["dumbbells"], 2, "Hamstring"),
  g("kb-swing", "Kettlebell Swing", "hinge", ["kettlebell"], 2, "Power"),
  g("barbell-hip-thrust", "Barbell Hip Thrust", "hinge", ["barbell", "bench"], 3, "Glute"),

  // ── Gym · core / carry ─────────────────────────────────────────────────
  g("cable-crunch", "Cable Crunch", "core", ["cable"], 2, "Core"),
  g("weighted-plank", "Weighted Plank", "core", ["weighted-vest", "mat"], 2, "Core", "hold"),
  g("farmer-carry", "Farmer Carry", "carry", ["dumbbells"], 2, "Grip"),
  g("suitcase-carry", "Suitcase Carry", "carry", ["kettlebell"], 2, "Oblique"),
];

export const EXERCISE_MAP: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
);

export function getExercise(id: string): Exercise {
  return (
    EXERCISE_MAP[id] ?? {
      id,
      name: id,
      mode: "CALISTHENICS",
      pattern: "push",
      equipment: [],
      level: 1,
      unit: "reps",
      focus: "—",
    }
  );
}

/** Equipment the user actually has. "none" is always available. */
export function availableEquipment(profile: Profile): EquipmentId[] {
  return Array.from(new Set<EquipmentId>(["none", ...profile.equipment]));
}

export function exerciseAllowed(exercise: Exercise, profile: Profile): boolean {
  if (profile.mode === "CALISTHENICS" && exercise.mode !== "CALISTHENICS") return false;
  if (profile.mode === "GYM" && exercise.mode !== "GYM") return false;
  const owned = availableEquipment(profile);
  return exercise.equipment.every((item) => owned.includes(item));
}

export function equipmentLabel(exercise: Exercise): string {
  if (exercise.equipment.length === 0 || exercise.equipment.includes("none")) return "Bodyweight";
  return exercise.equipment
    .map((id) => EQUIPMENT.find((item) => item.id === id)?.short ?? id)
    .join("+");
}

export function availableExercises(profile: Profile): Exercise[] {
  return EXERCISES.filter((exercise) => exerciseAllowed(exercise, profile));
}

/** Current display name for a calisthenics ladder based on the user's level. */
export function exerciseDisplayName(exerciseId: string, profile: Profile): string {
  const exercise = getExercise(exerciseId);
  if (!exercise.ladder) return exercise.name;
  const level = profile.exerciseLevels[exerciseId] ?? exercise.level ?? 1;
  return exercise.ladder[Math.min(level, exercise.ladder.length) - 1] ?? exercise.name;
}

/** Current ladder level; untouched exercises start at their library baseline. */
export function exerciseLevel(exerciseId: string, profile: Profile): number {
  return profile.exerciseLevels[exerciseId] ?? getExercise(exerciseId).level ?? 1;
}

export function swapOptions(exerciseId: string, profile: Profile): Exercise[] {
  const exercise = getExercise(exerciseId);
  return availableExercises(profile)
    .filter((item) => item.id !== exerciseId && item.pattern === exercise.pattern)
    .sort((a, b) => Math.abs(a.level - exercise.level) - Math.abs(b.level - exercise.level));
}

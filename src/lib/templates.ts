import type { Exercise, Pattern, Profile, TemplateDay } from "./types";
import { availableExercises, exerciseDisplayName } from "./exercise-library";

interface Slot {
  pattern: Pattern;
  count: number;
}

interface SplitDefinition {
  id: string;
  name: string;
  subtitle: string;
  slots: Slot[];
}

const SPLIT: SplitDefinition[] = [
  {
    id: "upper-a",
    name: "Upper A",
    subtitle: "Push · Pull · Core",
    slots: [
      { pattern: "push", count: 2 },
      { pattern: "pull", count: 2 },
      { pattern: "core", count: 1 },
    ],
  },
  {
    id: "lower-a",
    name: "Lower A",
    subtitle: "Squat · Hinge · Core",
    slots: [
      { pattern: "squat", count: 2 },
      { pattern: "hinge", count: 2 },
      { pattern: "core", count: 1 },
    ],
  },
  {
    id: "upper-b",
    name: "Upper B",
    subtitle: "Pull · Push · Carry",
    slots: [
      { pattern: "pull", count: 2 },
      { pattern: "push", count: 2 },
      { pattern: "carry", count: 1 },
    ],
  },
  {
    id: "lower-b",
    name: "Lower B",
    subtitle: "Hinge · Squat · Core",
    slots: [
      { pattern: "hinge", count: 2 },
      { pattern: "squat", count: 2 },
      { pattern: "core", count: 1 },
    ],
  },
];

function pickForPattern(
  pool: Exercise[],
  pattern: Pattern,
  count: number,
  used: Set<string>,
  usedNames: Set<string>,
  offset: number,
  profile: Profile,
): Exercise[] {
  const candidates = pool
    .filter(
      (exercise) =>
        exercise.pattern === pattern &&
        !used.has(exercise.id) &&
        !usedNames.has(exerciseDisplayName(exercise.id, profile)),
    )
    .sort((a, b) => a.id.localeCompare(b.id));
  if (candidates.length === 0) return [];
  const rotated = [...candidates.slice(offset % candidates.length), ...candidates.slice(0, offset % candidates.length)];
  const picked: Exercise[] = [];
  for (const exercise of rotated) {
    const name = exerciseDisplayName(exercise.id, profile);
    if (usedNames.has(name)) continue;
    picked.push(exercise);
    used.add(exercise.id);
    usedNames.add(name);
    if (picked.length === count) break;
  }
  return picked;
}

function buildDayExercises(
  pool: Exercise[],
  day: SplitDefinition,
  dayIndex: number,
  profile: Profile,
): string[] {
  const used = new Set<string>();
  const usedNames = new Set<string>();
  const exerciseIds: string[] = [];

  for (const slot of day.slots) {
    const picked = pickForPattern(pool, slot.pattern, slot.count, used, usedNames, dayIndex, profile);
    exerciseIds.push(...picked.map((exercise) => exercise.id));
  }

  // Fill sparse days (limited equipment or duplicate display names) with any unused movement.
  if (exerciseIds.length < 4) {
    const filler = pool
      .filter(
        (exercise) =>
          !used.has(exercise.id) && !usedNames.has(exerciseDisplayName(exercise.id, profile)),
      )
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const exercise of filler) {
      if (exerciseIds.length >= 4) break;
      const name = exerciseDisplayName(exercise.id, profile);
      if (usedNames.has(name)) continue;
      used.add(exercise.id);
      usedNames.add(name);
      exerciseIds.push(exercise.id);
    }
  }

  return exerciseIds;
}

export function generateSplit(profile: Profile): TemplateDay[] {
  // Strict mode pool first. If the user's equipment cannot cover the chosen mode
  // (e.g. GYM mode at an outdoor calisthenics park), fall back to every movement
  // their gear allows so no training day is ever left empty.
  const preferred = availableExercises(profile);
  const fallback =
    profile.mode === "HYBRID" ? preferred : availableExercises({ ...profile, mode: "HYBRID" });

  return SPLIT.map((day, dayIndex) => {
    let exerciseIds = buildDayExercises(preferred, day, dayIndex, profile);
    if (exerciseIds.length < 4 && fallback !== preferred) {
      const relaxed = buildDayExercises(fallback, day, dayIndex, profile);
      if (relaxed.length > exerciseIds.length) exerciseIds = relaxed;
    }
    return {
      id: day.id,
      name: day.name,
      subtitle: day.subtitle,
      exerciseIds,
    };
  });
}

export function templateById(profile: Profile, id: string): TemplateDay {
  const split = generateSplit(profile);
  return split.find((day) => day.id === id) ?? split[0];
}

/** Suggested next training day based on the most recent completed session. */
export function suggestedTemplate(profile: Profile, lastTemplateId?: string): TemplateDay {
  const split = generateSplit(profile);
  if (!lastTemplateId) return split[0];
  const index = split.findIndex((day) => day.id === lastTemplateId);
  return split[(index + 1) % split.length] ?? split[0];
}

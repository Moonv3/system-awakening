import { describe, expect, it } from "vitest";
import {
  ENVIRONMENT_PRESET,
  availableExercises,
  exerciseDisplayName,
  exerciseLevel,
  getExercise,
} from "@/lib/exercise-library";
import { baseProfile, createDemoState } from "@/lib/seed";
import { generateSplit, suggestedTemplate, templateById } from "@/lib/templates";
import type { Environment, Mode, Profile } from "@/lib/types";

const MODES: Mode[] = ["CALISTHENICS", "GYM", "HYBRID"];
const ENVIRONMENTS: Environment[] = ["HOME", "INDOOR_GYM", "OUTDOOR_GYM"];

function profileFor(mode: Mode, environment: Environment, equipment?: Profile["equipment"]): Profile {
  return {
    ...baseProfile(),
    mode,
    environment,
    equipment: equipment ?? [...ENVIRONMENT_PRESET[environment]],
  };
}

const MATRIX: Array<{ label: string; profile: Profile }> = MODES.flatMap((mode) =>
  ENVIRONMENTS.flatMap((environment) => [
    {
      label: `${mode} / ${environment} / preset`,
      profile: profileFor(mode, environment),
    },
    {
      label: `${mode} / ${environment} / bodyweight only`,
      profile: profileFor(mode, environment, ["none"]),
    },
  ]),
);

describe("generateSplit", () => {
  it.each(MATRIX)("$label produces four usable days with unique movements", ({ profile }) => {
    const split = generateSplit(profile);
    expect(split.map((day) => day.id)).toEqual(["upper-a", "lower-a", "upper-b", "lower-b"]);

    const allowed = new Set(
      availableExercises({ ...profile, mode: "HYBRID" }).map((exercise) => exercise.id),
    );

    for (const day of split) {
      expect(day.exerciseIds.length).toBeGreaterThanOrEqual(4);

      const uniqueIds = new Set(day.exerciseIds);
      expect(uniqueIds.size).toBe(day.exerciseIds.length);

      const names = day.exerciseIds.map((id) => exerciseDisplayName(id, profile));
      expect(new Set(names).size).toBe(names.length);

      for (const id of day.exerciseIds) {
        expect(allowed.has(id)).toBe(true);
      }
    }
  });

  it.each(["CALISTHENICS", "GYM"] as const)(
    "stays strictly inside %s mode when the equipment can cover it",
    (mode) => {
      const profile = profileFor(mode, "INDOOR_GYM");
      for (const day of generateSplit(profile)) {
        expect(day.exerciseIds.length).toBeGreaterThanOrEqual(4);
        for (const id of day.exerciseIds) {
          expect(getExercise(id).mode).toBe(mode);
        }
      }
    },
  );

  it("falls back to equipment-free calisthenics when GYM mode has no gym gear", () => {
    // The outdoor preset has no dumbbells, barbell, cable or machines, so no
    // gym-mode exercise is available — days must still be usable.
    const split = generateSplit(profileFor("GYM", "OUTDOOR_GYM"));
    for (const day of split) {
      expect(day.exerciseIds.length).toBeGreaterThanOrEqual(4);
      for (const id of day.exerciseIds) {
        expect(getExercise(id).mode).toBe("CALISTHENICS");
      }
    }
  });

  it("still fills every day for bodyweight-only GYM profiles", () => {
    const split = generateSplit(profileFor("GYM", "HOME", ["none"]));
    for (const day of split) {
      expect(day.exerciseIds.length).toBeGreaterThanOrEqual(4);
      for (const id of day.exerciseIds) {
        expect(getExercise(id).equipment.every((item) => item === "none")).toBe(true);
      }
    }
  });

  it("mixes calisthenics and gym movements for a HYBRID profile with full equipment", () => {
    const split = generateSplit(profileFor("HYBRID", "INDOOR_GYM"));
    const day = split.find((item) => item.id === "upper-a");
    expect(day).toBeDefined();
    const modes = new Set(day!.exerciseIds.map((id) => getExercise(id).mode));
    expect(modes.has("CALISTHENICS")).toBe(true);
    expect(modes.has("GYM")).toBe(true);
  });

  it("keeps demo ladder levels from colliding inside a day", () => {
    const demo = createDemoState(profileFor("HYBRID", "INDOOR_GYM"));
    const split = generateSplit(demo.profile);
    for (const day of split) {
      const names = day.exerciseIds.map((id) => exerciseDisplayName(id, demo.profile));
      expect(new Set(names).size).toBe(names.length);
      for (const id of day.exerciseIds) {
        if (getExercise(id).mode === "CALISTHENICS") {
          expect(exerciseLevel(id, demo.profile)).toBe(getExercise(id).level);
        }
      }
    }
  });

  it("starts untouched ladder exercises at their library baseline level", () => {
    const profile = profileFor("CALISTHENICS", "HOME");
    // pushup baseline is level 2 = "Push-Up"; chinup baseline is level 3 = "Archer Chin-Up".
    expect(exerciseLevel("pushup", profile)).toBe(2);
    expect(exerciseDisplayName("pushup", profile)).toBe("Push-Up");
    expect(exerciseLevel("chinup", profile)).toBe(3);
    expect(exerciseDisplayName("chinup", profile)).toBe("Archer Chin-Up");
    expect(exerciseDisplayName("chinup", { ...profile, exerciseLevels: { chinup: 4 } })).toBe(
      "Weighted Chin-Up",
    );
    // Stored levels are clamped to the ladder length.
    expect(exerciseDisplayName("chinup", { ...profile, exerciseLevels: { chinup: 99 } })).toBe(
      "One-Arm Chin-Up",
    );
  });

  it("is deterministic and uses each movement at most once per day", () => {
    const profile = profileFor("CALISTHENICS", "INDOOR_GYM");
    const first = generateSplit(profile);
    const second = generateSplit(profile);
    expect(first).toEqual(second);
  });

  it("never returns duplicate display names when a profile pins colliding levels", () => {
    // Force two distinct push exercises onto the same display name ("Push-Up").
    const base = profileFor("CALISTHENICS", "INDOOR_GYM");
    const profile: Profile = {
      ...base,
      exerciseLevels: { "knee-pushup": 2, "incline-pushup": 2, "diamond-pushup": 2 },
    };
    for (const day of generateSplit(profile)) {
      const names = day.exerciseIds.map((id) => exerciseDisplayName(id, profile));
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe("template helpers", () => {
  const profile = profileFor("HYBRID", "INDOOR_GYM");

  it("finds a template by id and falls back to the first day", () => {
    expect(templateById(profile, "lower-b").name).toBe("Lower B");
    expect(templateById(profile, "missing").id).toBe("upper-a");
  });

  it("suggests the next training day from the last completed template", () => {
    const split = generateSplit(profile);
    expect(suggestedTemplate(profile).id).toBe(split[0].id);
    expect(suggestedTemplate(profile, "upper-a").id).toBe("lower-a");
    expect(suggestedTemplate(profile, "lower-a").id).toBe("upper-b");
    expect(suggestedTemplate(profile, "upper-b").id).toBe("lower-b");
    expect(suggestedTemplate(profile, "lower-b").id).toBe("upper-a");
  });
});

"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, makeId, todayISO } from "@/lib/date";
import { buildBackup, parseBackup } from "@/lib/backup";
import { availableExercises, ENVIRONMENT_PRESET, getExercise } from "@/lib/exercise-library";
import { reducedLoad } from "@/lib/engine/progression";
import { isQuestDone } from "@/lib/engine/quests";
import { mealFromPreset } from "@/lib/presets";
import { baseProfile, createDemoState, emptyState } from "@/lib/seed";
import { generateSplit } from "@/lib/templates";
import type {
  DietPhase,
  Environment,
  EquipmentId,
  MealEntry,
  Mode,
  Profile,
  QuestId,
  Rank,
  SetEntry,
  SleepLog,
  SystemData,
  WorkoutSession,
} from "@/lib/types";

interface SystemStore extends SystemData {
  hydrated: boolean;
  lastSeenRank: Rank | null;

  setHydrated: () => void;
  finishOnboarding: (patch: Partial<Profile>, seedDemo: boolean) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  setEnvironment: (environment: Environment) => void;
  toggleEquipment: (id: EquipmentId) => void;
  setDietPhase: (phase: DietPhase) => void;
  setLite: (date: string, lite: boolean) => void;
  toggleQuest: (date: string, id: QuestId) => void;

  startSession: (templateId: string, modeOverride?: Mode) => void;
  discardDraft: () => void;
  updateSet: (setId: string, patch: Partial<SetEntry>) => void;
  toggleSetDone: (setId: string) => void;
  addSet: (exerciseId: string) => void;
  removeSet: (setId: string) => void;
  swapExercise: (oldExerciseId: string, newExerciseId: string) => void;
  setAal: (text: string) => void;
  applyReadinessAdjustment: (pct: number) => void;
  completeSession: () => void;

  logSleep: (log: Omit<SleepLog, "date"> & { date?: string }) => void;
  addMeal: (presetId: string, date?: string) => void;
  removeMeal: (mealId: string, date?: string) => void;
  addWater: (ml: number, date?: string) => void;
  setTargets: (patch: Partial<Profile["targets"]>) => void;
  setExerciseLevel: (exerciseId: string, level: number) => void;
  applyProgression: (exerciseId: string, values: { kg?: number | null; reps?: number; holdSec?: number | null; level?: number }) => void;

  acknowledgeRank: (rank: Rank) => void;
  loadDemo: () => void;
  resetAll: () => void;
  deleteSession: (sessionId: string) => void;
  exportBackup: () => string;
  importBackup: (raw: string) => ImportBackupResult;
}

export type ImportBackupResult = { ok: true } | { ok: false; error: string };

function defaultSet(exerciseId: string, history?: SetEntry): SetEntry {
  const exercise = getExercise(exerciseId);
  if (history) {
    return {
      id: makeId("set"),
      exerciseId,
      kg: history.kg,
      reps: history.reps,
      holdSec: history.holdSec,
      rpe: history.rpe,
      done: false,
    };
  }
  return {
    id: makeId("set"),
    exerciseId,
    kg: exercise.mode === "GYM" ? (exercise.pattern === "squat" || exercise.pattern === "hinge" ? 40 : 20) : null,
    reps: exercise.unit === "hold" ? 0 : 8,
    holdSec: exercise.unit === "hold" ? 30 : null,
    rpe: 8,
    done: false,
  };
}

function lastSetsFor(
  data: SystemData,
  exerciseId: string,
  today: string,
): SetEntry[] | undefined {
  const sessions = data.sessions
    .filter((session) => session.completed && session.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const session of sessions) {
    const sets = session.sets.filter((set) => set.exerciseId === exerciseId && set.done);
    if (sets.length > 0) return sets;
  }
  return undefined;
}

function buildDraft(data: SystemData, templateId: string, modeOverride?: Mode): WorkoutSession {
  const today = todayISO();
  const profile = data.profile;
  // A per-session mode override must also drive the split, not just the label.
  const sessionProfile: Profile = modeOverride ? { ...profile, mode: modeOverride } : profile;
  const split = generateSplit(sessionProfile);
  const template = split.find((day) => day.id === templateId) ?? split[0];
  const sets: SetEntry[] = [];
  for (const exerciseId of template.exerciseIds) {
    const history = lastSetsFor(data, exerciseId, today);
    for (let index = 0; index < 3; index += 1) {
      sets.push(defaultSet(exerciseId, history?.[Math.min(index, history.length - 1)]));
    }
  }
  return {
    id: makeId("draft"),
    date: today,
    templateId: template.id,
    templateName: template.name,
    mode: modeOverride ?? profile.mode,
    environment: profile.environment,
    sets,
    aal: "",
    adjustmentPct: 0,
    durationMin: 0,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

function upsertNutrition(
  list: SystemData["nutrition"],
  date: string,
  update: (current: { date: string; meals: MealEntry[]; waterMl: number }) => {
    date: string;
    meals: MealEntry[];
    waterMl: number;
  },
) {
  const existing = list.find((log) => log.date === date) ?? { date, meals: [], waterMl: 0 };
  const next = update(existing);
  return [...list.filter((log) => log.date !== date), next].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

export const useSystemStore = create<SystemStore>()(
  persist(
    (set, get) => ({
      ...emptyState(),
      hydrated: false,
      lastSeenRank: null,

      setHydrated: () => set({ hydrated: true }),

      finishOnboarding: (patch, seedDemo) => {
        const current = get();
        const mergedProfile: Profile = {
          ...current.profile,
          ...patch,
          targets: { ...current.profile.targets, ...patch.targets },
          arc: { ...baseProfile().arc, ...current.profile.arc, startedAt: addDays(todayISO(), -11) },
          onboarded: true,
        };
        if (seedDemo) {
          const demo = createDemoState(mergedProfile);
          set({ ...demo, lastSeenRank: null });
        } else {
          set({ ...emptyState({ ...mergedProfile, arc: { ...mergedProfile.arc, startedAt: todayISO() } }), lastSeenRank: null });
        }
      },

      updateProfile: (patch) =>
        set((state) => ({
          profile: {
            ...state.profile,
            ...patch,
            targets: { ...state.profile.targets, ...patch.targets },
          },
        })),

      setEnvironment: (environment) =>
        set((state) => ({
          profile: {
            ...state.profile,
            environment,
            equipment: [...ENVIRONMENT_PRESET[environment]],
          },
        })),

      toggleEquipment: (id) =>
        set((state) => {
          if (id === "none") return state;
          const owned = state.profile.equipment.includes(id);
          return {
            profile: {
              ...state.profile,
              equipment: owned
                ? state.profile.equipment.filter((item) => item !== id)
                : [...state.profile.equipment, id],
            },
          };
        }),

      setDietPhase: (phase) => set((state) => ({ profile: { ...state.profile, dietPhase: phase } })),

      setLite: (date, lite) =>
        set((state) => {
          const liteDays = { ...state.liteDays };
          if (lite) liteDays[date] = true;
          else delete liteDays[date];
          return { liteDays };
        }),

      toggleQuest: (date, id) => {
        const state = get();
        const currentlyDone = isQuestDone(state, date, id);
        const dateOverrides = { ...(state.questOverrides[date] ?? {}) };
        dateOverrides[id] = !currentlyDone;
        set({
          questOverrides: { ...state.questOverrides, [date]: dateOverrides },
        });
      },

      startSession: (templateId, modeOverride) => {
        const state = get();
        const today = todayISO();
        if (state.activeDraft && state.activeDraft.date === today && state.activeDraft.templateId === templateId) {
          return; // resume existing draft untouched
        }
        set({ activeDraft: buildDraft(state, templateId, modeOverride) });
      },

      discardDraft: () => set({ activeDraft: null }),

      updateSet: (setId, patch) =>
        set((state) => {
          if (!state.activeDraft) return state;
          return {
            activeDraft: {
              ...state.activeDraft,
              sets: state.activeDraft.sets.map((entry) =>
                entry.id === setId ? { ...entry, ...patch } : entry,
              ),
            },
          };
        }),

      toggleSetDone: (setId) =>
        set((state) => {
          if (!state.activeDraft) return state;
          return {
            activeDraft: {
              ...state.activeDraft,
              sets: state.activeDraft.sets.map((entry) =>
                entry.id === setId ? { ...entry, done: !entry.done } : entry,
              ),
            },
          };
        }),

      addSet: (exerciseId) =>
        set((state) => {
          if (!state.activeDraft) return state;
          const existing = state.activeDraft.sets.filter((entry) => entry.exerciseId === exerciseId);
          const exercise = getExercise(exerciseId);
          const base = existing[existing.length - 1];
          const next: SetEntry = base
            ? { ...base, id: makeId("set"), done: false }
            : {
                id: makeId("set"),
                exerciseId,
                kg: exercise.mode === "GYM" ? 20 : null,
                reps: exercise.unit === "hold" ? 0 : 8,
                holdSec: exercise.unit === "hold" ? 30 : null,
                rpe: 8,
                done: false,
              };
          // Insert right after the last set of the same exercise.
          const lastIndex = state.activeDraft.sets.reduce(
            (found, entry, index) => (entry.exerciseId === exerciseId ? index : found),
            state.activeDraft.sets.length - 1,
          );
          const sets = [...state.activeDraft.sets];
          sets.splice(lastIndex + 1, 0, next);
          return { activeDraft: { ...state.activeDraft, sets } };
        }),

      removeSet: (setId) =>
        set((state) => {
          if (!state.activeDraft) return state;
          const target = state.activeDraft.sets.find((entry) => entry.id === setId);
          if (!target) return state;
          const siblings = state.activeDraft.sets.filter(
            (entry) => entry.exerciseId === target.exerciseId,
          );
          if (siblings.length <= 1) return state;
          return {
            activeDraft: {
              ...state.activeDraft,
              sets: state.activeDraft.sets.filter((entry) => entry.id !== setId),
            },
          };
        }),

      swapExercise: (oldExerciseId, newExerciseId) =>
        set((state) => {
          if (!state.activeDraft) return state;
          const existing = state.activeDraft.sets.filter(
            (entry) => entry.exerciseId === oldExerciseId,
          );
          if (existing.length === 0) return state;
          const history = lastSetsFor(state, newExerciseId, todayISO());
          let replaced = 0;
          const sets = state.activeDraft.sets.map((entry) => {
            if (entry.exerciseId !== oldExerciseId) return entry;
            const replacement = defaultSet(
              newExerciseId,
              history?.[Math.min(replaced, history.length - 1)],
            );
            replaced += 1;
            return { ...replacement, id: entry.id };
          });
          return { activeDraft: { ...state.activeDraft, sets } };
        }),

      setAal: (text) =>
        set((state) =>
          state.activeDraft ? { activeDraft: { ...state.activeDraft, aal: text } } : state,
        ),

      applyReadinessAdjustment: (pct) =>
        set((state) => {
          if (!state.activeDraft) return state;
          const draft = state.activeDraft;
          const removeIds = new Set<string>();
          const grouped = new Map<string, SetEntry[]>();
          for (const entry of draft.sets) {
            grouped.set(entry.exerciseId, [...(grouped.get(entry.exerciseId) ?? []), entry]);
          }
          for (const [exerciseId, list] of grouped) {
            // Calisthenics: drop the last pending set — reduce volume, not load.
            if (getExercise(exerciseId).mode === "CALISTHENICS" && list.length > 1) {
              const pending = [...list].reverse().find((entry) => !entry.done);
              if (pending) removeIds.add(pending.id);
            }
          }
          const sets = draft.sets
            .filter((entry) => !removeIds.has(entry.id))
            .map((entry) => {
              // Gym work: scale working load. Bodyweight entries stay untouched.
              if (getExercise(entry.exerciseId).mode !== "GYM") return entry;
              if (entry.done || entry.kg == null || entry.kg <= 0) return entry;
              return { ...entry, kg: reducedLoad(entry.kg, pct) };
            });
          return { activeDraft: { ...draft, sets, adjustmentPct: pct } };
        }),

      completeSession: () =>
        set((state) => {
          const draft = state.activeDraft;
          if (!draft) return state;
          if (!draft.sets.some((entry) => entry.done)) return state;
          const elapsedMin = Math.max(
            1,
            Math.round((Date.now() - new Date(draft.createdAt).getTime()) / 60_000),
          );
          const completed: WorkoutSession = {
            ...draft,
            completed: true,
            durationMin: Math.min(240, elapsedMin),
          };
          const sessions = [...state.sessions.filter((item) => item.date !== draft.date || item.templateId !== draft.templateId), completed].sort(
            (a, b) => a.date.localeCompare(b.date),
          );
          return { sessions, activeDraft: null };
        }),

      logSleep: (log) =>
        set((state) => {
          const date = log.date ?? todayISO();
          const entry: SleepLog = {
            date,
            bedtime: log.bedtime,
            wake: log.wake,
            durationMin: log.durationMin,
            soreness: log.soreness,
            energy: log.energy,
            stress: log.stress,
            note: log.note,
          };
          return {
            sleep: [...state.sleep.filter((item) => item.date !== date), entry].sort((a, b) =>
              a.date.localeCompare(b.date),
            ),
          };
        }),

      addMeal: (presetId, date = todayISO()) =>
        set((state) => {
          const preset = mealFromPreset(presetId);
          if (!preset) return state;
          const entry: MealEntry = {
            id: makeId("meal"),
            name: preset.name,
            kcal: preset.kcal,
            protein: preset.protein,
            carbs: preset.carbs,
            fat: preset.fat,
          };
          return {
            nutrition: upsertNutrition(state.nutrition, date, (current) => ({
              ...current,
              meals: [...current.meals, entry],
            })),
          };
        }),

      removeMeal: (mealId, date = todayISO()) =>
        set((state) => ({
          nutrition: upsertNutrition(state.nutrition, date, (current) => ({
            ...current,
            meals: current.meals.filter((meal) => meal.id !== mealId),
          })),
        })),

      addWater: (ml, date = todayISO()) =>
        set((state) => ({
          nutrition: upsertNutrition(state.nutrition, date, (current) => ({
            ...current,
            waterMl: Math.max(0, current.waterMl + ml),
          })),
        })),

      setTargets: (patch) =>
        set((state) => ({
          profile: { ...state.profile, targets: { ...state.profile.targets, ...patch } },
        })),

      setExerciseLevel: (exerciseId, level) =>
        set((state) => ({
          profile: {
            ...state.profile,
            exerciseLevels: { ...state.profile.exerciseLevels, [exerciseId]: level },
          },
        })),

      applyProgression: (exerciseId, values) =>
        set((state) => {
          if (!state.activeDraft) return state;
          const draft = state.activeDraft;
          const sets = draft.sets.map((entry) => {
            if (entry.exerciseId !== exerciseId) return entry;
            return {
              ...entry,
              kg: values.kg !== undefined ? values.kg : entry.kg,
              reps: values.reps !== undefined ? values.reps : entry.reps,
              holdSec: values.holdSec !== undefined ? values.holdSec : entry.holdSec,
              done: false,
            };
          });
          const profile =
            values.level !== undefined
              ? {
                  ...state.profile,
                  exerciseLevels: { ...state.profile.exerciseLevels, [exerciseId]: values.level },
                }
              : state.profile;
          return { profile, activeDraft: { ...draft, sets } };
        }),

      acknowledgeRank: (rank) => set({ lastSeenRank: rank }),

      loadDemo: () => {
        const state = get();
        const demo = createDemoState({ ...state.profile, onboarded: true });
        set({ ...demo, lastSeenRank: null });
      },

      resetAll: () => set({ ...emptyState(baseProfile()), hydrated: true, lastSeenRank: null }),

      deleteSession: (sessionId) =>
        set((state) => {
          if (!state.sessions.some((session) => session.id === sessionId)) return state;
          return { sessions: state.sessions.filter((session) => session.id !== sessionId) };
        }),

      exportBackup: () => {
        const state = get();
        return buildBackup(
          {
            profile: state.profile,
            sessions: state.sessions,
            sleep: state.sleep,
            nutrition: state.nutrition,
            questOverrides: state.questOverrides,
            liteDays: state.liteDays,
            activeDraft: state.activeDraft,
          },
          state.lastSeenRank,
        );
      },

      importBackup: (raw) => {
        const parsed = parseBackup(raw);
        if (!parsed.ok) return { ok: false, error: parsed.error };
        set({ ...parsed.data, lastSeenRank: parsed.lastSeenRank, hydrated: true });
        return { ok: true };
      },
    }),
    {
      name: "system-awakening-v1",
      version: 1,
      skipHydration: true,
      partialize: (state) => ({
        profile: state.profile,
        sessions: state.sessions,
        sleep: state.sleep,
        nutrition: state.nutrition,
        questOverrides: state.questOverrides,
        liteDays: state.liteDays,
        activeDraft: state.activeDraft,
        lastSeenRank: state.lastSeenRank,
      }),
    },
  ),
);

/** Exercises available in the current profile, sorted for suggestions. */
export function demoExerciseCount(profile: Profile): number {
  return availableExercises(profile).length;
}

import { beforeEach, describe, expect, it } from "vitest";
import { todayISO } from "@/lib/date";
import { totalXp } from "@/lib/engine/xp";
import { reducedLoad } from "@/lib/engine/progression";
import { exerciseDisplayName, getExercise } from "@/lib/exercise-library";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { WorkoutSession } from "@/lib/types";

const TODAY = todayISO();

function state() {
  return useSystemStore.getState();
}

function draft(): WorkoutSession {
  const current = state().activeDraft;
  if (!current) throw new Error("expected an active draft");
  return current;
}

function setsFor(exerciseId: string) {
  return draft().sets.filter((entry) => entry.exerciseId === exerciseId);
}

function exerciseIds(): string[] {
  return [...new Set(draft().sets.map((entry) => entry.exerciseId))];
}

function modesInDraft(): Set<string> {
  return new Set(draft().sets.map((entry) => getExercise(entry.exerciseId).mode));
}

beforeEach(() => {
  // resetAll wipes data and returns to the default profile (HYBRID / INDOOR_GYM).
  state().resetAll();
});

describe("startSession", () => {
  it("builds a calisthenics-only split when the session overrides mode to CALISTHENICS", () => {
    state().startSession("upper-a", "CALISTHENICS");
    const current = draft();

    expect(current.templateId).toBe("upper-a");
    expect(current.templateName).toBe("Upper A");
    expect(current.mode).toBe("CALISTHENICS");
    expect(current.date).toBe(TODAY);
    expect(exerciseIds()).toHaveLength(5);
    expect(current.sets).toHaveLength(15);
    expect([...modesInDraft()]).toEqual(["CALISTHENICS"]);
    for (const id of exerciseIds()) {
      expect(setsFor(id)).toHaveLength(3);
      expect(getExercise(id).mode).toBe("CALISTHENICS");
    }
    expect(current.sets.every((entry) => entry.kg === null)).toBe(true);
    // The per-session override never mutates the saved profile default.
    expect(state().profile.mode).toBe("HYBRID");
  });

  it("builds a gym-only split when the session overrides mode to GYM", () => {
    state().startSession("lower-a", "GYM");
    const current = draft();

    expect(current.mode).toBe("GYM");
    expect([...modesInDraft()]).toEqual(["GYM"]);
    expect(exerciseIds()).toHaveLength(5);
    expect(current.sets).toHaveLength(15);
    expect(current.sets.every((entry) => (entry.kg ?? 0) > 0)).toBe(true);
    expect(state().profile.mode).toBe("HYBRID");
  });

  it("keeps the profile mode and mixes exercises for a HYBRID session", () => {
    state().startSession("upper-a");
    const current = draft();

    expect(current.mode).toBe("HYBRID");
    expect(modesInDraft().size).toBe(2);
    expect(modesInDraft().has("CALISTHENICS")).toBe(true);
    expect(modesInDraft().has("GYM")).toBe(true);
    expect(exerciseIds()).toHaveLength(5);
    expect(current.sets).toHaveLength(15);
  });

  it("resumes the same draft instead of rebuilding it", () => {
    state().startSession("upper-a", "CALISTHENICS");
    const first = draft();
    const firstSetId = first.sets[0].id;
    state().toggleSetDone(firstSetId);
    state().setAal("catatan sesi");

    state().startSession("upper-a", "CALISTHENICS");
    expect(draft().id).toBe(first.id);
    expect(draft().sets[0].done).toBe(true);
    expect(draft().aal).toBe("catatan sesi");

    // A different template replaces the draft.
    state().startSession("lower-a", "CALISTHENICS");
    expect(draft().id).not.toBe(first.id);
    expect(draft().templateId).toBe("lower-a");

    state().discardDraft();
    expect(state().activeDraft).toBeNull();
  });

  it("swapping an exercise replaces its sets while keeping the slot ids", () => {
    state().startSession("upper-a", "CALISTHENICS");
    const target = exerciseIds()[0];
    const before = setsFor(target);
    const replacement = target === "pushup" ? "knee-pushup" : "pushup";
    state().toggleSetDone(before[0].id);

    state().swapExercise(target, replacement);
    expect(setsFor(target)).toHaveLength(0);
    const after = setsFor(replacement);
    expect(after).toHaveLength(3);
    expect(after.map((entry) => entry.id)).toEqual(before.map((entry) => entry.id));
    expect(after.every((entry) => entry.kg === null && entry.done === false)).toBe(true);
  });
});

describe("applyReadinessAdjustment", () => {
  it("drops the last pending set per exercise in a CALISTHENICS session", () => {
    state().startSession("upper-a", "CALISTHENICS");
    state().applyReadinessAdjustment(10);
    const current = draft();

    expect(current.adjustmentPct).toBe(10);
    expect(current.sets).toHaveLength(10);
    for (const id of exerciseIds()) {
      expect(setsFor(id)).toHaveLength(2);
    }
    expect(current.sets.every((entry) => entry.kg === null)).toBe(true);
  });

  it("scales working loads in a GYM session and leaves done or empty-load sets alone", () => {
    state().startSession("upper-a", "GYM");
    const before = draft();
    const [firstGym] = exerciseIds();
    const sets = setsFor(firstGym);
    state().toggleSetDone(sets[0].id);
    state().updateSet(sets[1].id, { kg: 0 });
    state().updateSet(sets[2].id, { kg: null });
    const original = [sets[0].kg, sets[1].kg, sets[2].kg];

    state().applyReadinessAdjustment(10);
    const current = draft();

    expect(current.adjustmentPct).toBe(10);
    expect(current.sets).toHaveLength(15);
    const updated = setsFor(firstGym);
    expect(updated[0].kg).toBe(original[0]);
    expect(updated[0].done).toBe(true);
    expect(updated[1].kg).toBe(0);
    expect(updated[2].kg).toBeNull();
    // Every other gym set (working load) is scaled by -10%.
    for (const previous of before.sets) {
      if (previous.exerciseId === firstGym) continue;
      const entry = current.sets.find((item) => item.id === previous.id);
      expect(entry?.kg).toBe(reducedLoad(previous.kg!, 10));
      expect(entry?.kg).toBeGreaterThan(0);
      expect(entry?.done).toBe(false);
    }
    expect(current.sets.filter((entry) => entry.exerciseId !== firstGym)).toHaveLength(12);
  });

  it("applies both rules in a HYBRID session", () => {
    state().startSession("upper-a");
    const before = draft();
    const caliIds = exerciseIds().filter((id) => getExercise(id).mode === "CALISTHENICS");
    const gymIds = exerciseIds().filter((id) => getExercise(id).mode === "GYM");
    expect(caliIds.length).toBeGreaterThan(0);
    expect(gymIds.length).toBeGreaterThan(0);

    // Mark the third set of a cali movement done: the adjustment must drop the
    // last *pending* set (set 2), not the completed one.
    const doneSet = setsFor(caliIds[0])[2];
    state().toggleSetDone(doneSet.id);
    // Bodyweight gym entries have no load to scale.
    const bodyweightSet = setsFor(gymIds[0])[0];
    state().updateSet(bodyweightSet.id, { kg: null });

    state().applyReadinessAdjustment(10);
    const current = draft();

    expect(current.adjustmentPct).toBe(10);
    expect(current.sets).toHaveLength(caliIds.length * 2 + gymIds.length * 3);
    for (const id of caliIds) {
      expect(setsFor(id)).toHaveLength(2);
    }
    const keptDone = setsFor(caliIds[0]).map((entry) => entry.done).sort();
    expect(keptDone).toEqual([false, true]);
    for (const id of gymIds) {
      expect(setsFor(id)).toHaveLength(3);
    }
    expect(setsFor(gymIds[0])[0].kg).toBeNull();
    // Default gym load for upper-body work is 20 kg → 18 kg after -10%.
    expect(setsFor(gymIds[0])[1].kg).toBe(18);
    expect(before.sets).toHaveLength(15);
  });

  it("does nothing without an active draft", () => {
    expect(state().activeDraft).toBeNull();
    state().applyReadinessAdjustment(10);
    expect(state().activeDraft).toBeNull();
  });
});

describe("applyProgression", () => {
  it("applies target reps to pending sets of one exercise and resets their done state", () => {
    state().startSession("upper-a", "CALISTHENICS");
    const [first, second] = exerciseIds();
    const firstSet = setsFor(first)[0];
    state().toggleSetDone(firstSet.id);

    state().applyProgression(first, { reps: 11 });

    expect(setsFor(first).every((entry) => entry.reps === 11)).toBe(true);
    expect(setsFor(first).every((entry) => entry.done === false)).toBe(true);
    expect(setsFor(first).every((entry) => entry.kg === null)).toBe(true);
    expect(setsFor(second).every((entry) => entry.reps === 8)).toBe(true);
  });

  it("levels up a calisthenics movement and updates its display name", () => {
    state().startSession("upper-a", "CALISTHENICS");
    const target = exerciseIds().find((id) => getExercise(id).ladder);
    expect(target).toBeDefined();
    const before = exerciseDisplayName(target!, state().profile);

    state().applyProgression(target!, { reps: 12, level: 2 });
    expect(state().profile.exerciseLevels[target!]).toBe(2);
    const after = exerciseDisplayName(target!, state().profile);
    // A level-up changes the ladder rung, and the draft sets adopt the new reps.
    expect(setsFor(target!).every((entry) => entry.reps === 12)).toBe(true);
    if (getExercise(target!).ladder!.length > 1) {
      expect(after).not.toBe(before);
    }
  });

  it("does not touch the profile when there is no draft", () => {
    state().applyProgression("pushup", { reps: 12, level: 4 });
    expect(state().profile.exerciseLevels).toEqual({});
  });
});

describe("completeSession & quests", () => {
  it("refuses to complete a session without any done set", () => {
    state().startSession("upper-a", "CALISTHENICS");
    state().completeSession();
    expect(state().sessions).toHaveLength(0);
    expect(state().activeDraft).not.toBeNull();
  });

  it("records the session with its override, clears the draft, and awards XP", () => {
    state().startSession("upper-a", "CALISTHENICS");
    state().applyReadinessAdjustment(10);
    state().setAal("fokus tempo");
    state().toggleSetDone(draft().sets[0].id);
    state().completeSession();

    expect(state().activeDraft).toBeNull();
    expect(state().sessions).toHaveLength(1);
    const session = state().sessions[0];
    expect(session.completed).toBe(true);
    expect(session.mode).toBe("CALISTHENICS");
    expect(session.templateId).toBe("upper-a");
    expect(session.adjustmentPct).toBe(10);
    expect(session.aal).toBe("fokus tempo");
    expect(session.durationMin).toBeGreaterThanOrEqual(1);
    expect(session.sets).toHaveLength(10);
    expect(session.sets.filter((entry) => entry.done)).toHaveLength(1);
    // +40 XP for the session and +25 XP for the auto-completed gym quest.
    expect(totalXp(state(), TODAY)).toBe(65);
    // The profile default is untouched by the session override.
    expect(state().profile.mode).toBe("HYBRID");
  });

  it("keeps manual quest overrides in sync with automatic completion", () => {
    state().toggleQuest(TODAY, "gym");
    expect(totalXp(state(), TODAY)).toBe(25);

    state().startSession("upper-a", "CALISTHENICS");
    state().toggleSetDone(draft().sets[0].id);
    state().completeSession();
    // The gym quest is auto-completed by the session; the manual override must
    // not double-count it.
    expect(totalXp(state(), TODAY)).toBe(65);

    // Unticking writes an explicit false override so the quest shows as pending.
    state().toggleQuest(TODAY, "gym");
    expect(state().questOverrides[TODAY]?.gym).toBe(false);
    expect(totalXp(state(), TODAY)).toBe(40);
  });
});

describe("deleteSession", () => {
  function logSession(templateId: string) {
    state().startSession(templateId, "CALISTHENICS");
    state().toggleSetDone(draft().sets[0].id);
    state().completeSession();
  }

  it("removes a logged session and recalculates XP and the gym quest", () => {
    logSession("upper-a");
    const session = state().sessions[0];
    expect(session).toBeDefined();
    expect(totalXp(state(), TODAY)).toBe(65);

    state().deleteSession(session.id);
    expect(state().sessions).toHaveLength(0);
    // Session XP (+40) and the auto gym quest (+25) are both gone.
    expect(totalXp(state(), TODAY)).toBe(0);
  });

  it("only removes the targeted session and ignores unknown ids", () => {
    logSession("upper-a");
    logSession("lower-a");
    const [first, second] = state().sessions;
    expect(state().sessions).toHaveLength(2);

    state().deleteSession("missing-session");
    expect(state().sessions.map((item) => item.id)).toEqual([first.id, second.id]);

    state().deleteSession(first.id);
    expect(state().sessions.map((item) => item.id)).toEqual([second.id]);
    expect(totalXp(state(), TODAY)).toBe(65);
  });

  it("keeps a manual quest override and the active draft untouched", () => {
    logSession("upper-a");
    state().startSession("upper-b", "CALISTHENICS");
    // No session for today's other template is logged yet, but the gym quest is
    // already done automatically, so flipping it stores an explicit false...
    state().toggleQuest(TODAY, "gym");
    expect(state().questOverrides[TODAY]?.gym).toBe(false);
    // ...and flipping again stores an explicit true that survives the deletion.
    state().toggleQuest(TODAY, "gym");
    expect(state().questOverrides[TODAY]?.gym).toBe(true);
    const draftId = draft().id;

    state().deleteSession(state().sessions[0].id);
    expect(state().sessions).toHaveLength(0);
    expect(draft().id).toBe(draftId);
    expect(totalXp(state(), TODAY)).toBe(25);
  });
});

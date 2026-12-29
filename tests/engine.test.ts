import { describe, expect, it } from "vitest";
import { addDays, durationBetween, bedtimeToNormalizedMinutes, todayISO } from "@/lib/date";
import { detectComeback, programArcProgress } from "@/lib/engine/arcs";
import { suggestProgression, reducedLoad } from "@/lib/engine/progression";
import {
  buildQuests,
  isLiteDay,
  questTargets,
  streakInfo,
} from "@/lib/engine/quests";
import { rankForXp, rankProgress } from "@/lib/engine/rank";
import {
  adjustmentAdvice,
  adjustmentMix,
  appliedAdjustmentSummary,
  bedtimeStdDevMinutes,
  computeDebuffs,
  computeReadiness,
  durationScore,
} from "@/lib/engine/readiness";
import { computeStats } from "@/lib/engine/stats";
import { totalXp } from "@/lib/engine/xp";
import { baseProfile, createDemoState, emptyState } from "@/lib/seed";
import type { NutritionLog, SetEntry, SleepLog, SystemData, WorkoutSession } from "@/lib/types";

const TODAY = "2026-01-10";

function goodSleep(date: string, overrides: Partial<SleepLog> = {}): SleepLog {
  return {
    date,
    bedtime: "23:00",
    wake: "07:00",
    durationMin: 480,
    soreness: 1,
    energy: 5,
    stress: 1,
    note: "",
    ...overrides,
  };
}

function withSleep(data: SystemData, logs: SleepLog[]): SystemData {
  return { ...data, sleep: [...data.sleep, ...logs] };
}

function session(date: string, sets: SetEntry[]): WorkoutSession {
  return {
    id: `s-${date}`,
    date,
    templateId: "upper-a",
    templateName: "Upper A",
    mode: "GYM",
    environment: "INDOOR_GYM",
    sets,
    aal: "",
    adjustmentPct: 0,
    durationMin: 50,
    completed: true,
    createdAt: `${date}T18:00:00`,
  };
}

function set(exerciseId: string, kg: number | null, reps: number, rpe: number, id = "x"): SetEntry {
  return { id, exerciseId, kg, reps, holdSec: null, rpe, done: true };
}

describe("rank", () => {
  it("maps XP to rank tiers at every boundary", () => {
    expect(rankForXp(0).rank).toBe("E");
    expect(rankForXp(999).rank).toBe("E");
    expect(rankForXp(1000).rank).toBe("D");
    expect(rankForXp(2499).rank).toBe("D");
    expect(rankForXp(2500).rank).toBe("C");
    expect(rankForXp(4500).rank).toBe("B");
    expect(rankForXp(7000).rank).toBe("A");
    expect(rankForXp(10000).rank).toBe("S");
    expect(rankForXp(99_999).rank).toBe("S");
  });

  it("computes progress toward the next rank", () => {
    const progress = rankProgress(1750);
    expect(progress.current.rank).toBe("D");
    expect(progress.next?.rank).toBe("C");
    expect(progress.xpIntoRank).toBe(750);
    expect(progress.xpForNext).toBe(1500);
    expect(progress.progress).toBeCloseTo(0.5, 5);
  });

  it("caps progress at rank S", () => {
    const progress = rankProgress(12_000);
    expect(progress.current.rank).toBe("S");
    expect(progress.next).toBeNull();
    expect(progress.progress).toBe(1);
  });
});

describe("time helpers", () => {
  it("computes sleep duration across midnight", () => {
    expect(durationBetween("23:00", "07:00")).toBe(480);
    expect(durationBetween("00:40", "06:50")).toBe(370);
    expect(bedtimeToNormalizedMinutes("00:30") - bedtimeToNormalizedMinutes("23:30")).toBe(60);
  });

  it("treats 23:40 and 00:10 as close bedtimes", () => {
    const logs = [goodSleep("2026-01-01", { bedtime: "23:40" }), goodSleep("2026-01-02", { bedtime: "00:10" })];
    const sd = bedtimeStdDevMinutes(logs);
    expect(sd).toBeGreaterThan(10);
    expect(sd).toBeLessThan(20);
  });
});

describe("readiness", () => {
  it("scores sleep duration with 7.5h as optimal", () => {
    expect(durationScore(240)).toBe(0);
    expect(durationScore(450)).toBe(100);
    expect(durationScore(370)).toBeLessThan(durationScore(450));
  });

  it("flags FATIGUED and -10% adjustment after a short, sore night", () => {
    const data = withSleep(emptyState(baseProfile()), [
      ...Array.from({ length: 5 }, (_, index) =>
        goodSleep(addDays(TODAY, index - 5), { bedtime: "23:00" }),
      ),
      goodSleep(TODAY, { bedtime: "00:40", wake: "06:50", durationMin: 370, soreness: 4, energy: 2, stress: 4 }),
    ]);
    const readiness = computeReadiness(data, TODAY);
    expect(readiness.hasData).toBe(true);
    expect(readiness.score).toBeLessThan(50);
    expect(readiness.adjustPct).toBe(10);
    const debuffs = computeDebuffs(data, TODAY, readiness);
    expect(debuffs.map((debuff) => debuff.id)).toContain("fatigued");
  });

  it("reports no debuffs and no adjustment when recovery is good", () => {
    const data = withSleep(
      emptyState(baseProfile()),
      Array.from({ length: 7 }, (_, index) => goodSleep(addDays(TODAY, index - 6))),
    );
    const readiness = computeReadiness(data, TODAY);
    expect(readiness.score).toBeGreaterThanOrEqual(75);
    expect(readiness.adjustPct).toBe(0);
    expect(computeDebuffs(data, TODAY, readiness)).toHaveLength(0);
  });

  it("falls back to neutral 60 without sleep data", () => {
    const readiness = computeReadiness(emptyState(baseProfile()), TODAY);
    expect(readiness.hasData).toBe(false);
    expect(readiness.score).toBe(60);
    expect(readiness.adjustPct).toBe(0);
  });

  it("flags STRAINED with -5% when readiness sits between 50 and 65", () => {
    const data = withSleep(
      emptyState(baseProfile()),
      Array.from({ length: 5 }, (_, index) => goodSleep(addDays(TODAY, index - 4))),
    );
    // Tune one night into the strained band.
    const tuned = {
      ...data,
      sleep: data.sleep.map((log) =>
        log.date === TODAY
          ? { ...log, durationMin: 390, wake: "06:30", soreness: 4, energy: 2, stress: 3 }
          : log,
      ),
    };
    const readiness = computeReadiness(tuned, TODAY);
    expect(readiness.score).toBeGreaterThanOrEqual(50);
    expect(readiness.score).toBeLessThan(65);
    expect(readiness.adjustPct).toBe(5);
    expect(computeDebuffs(tuned, TODAY, readiness).map((debuff) => debuff.id)).toContain("strained");
  });
});

describe("readiness adjustment copy", () => {
  it("describes the rule that applies to the actual exercise modes", () => {
    expect(adjustmentMix(["pushup", "barbell-bench"])).toEqual({ cali: true, gym: true });
    expect(adjustmentMix(["pushup", "pull-up"])).toEqual({ cali: true, gym: false });
    expect(adjustmentMix(["barbell-bench"])).toEqual({ cali: false, gym: true });

    expect(adjustmentAdvice(["pushup", "barbell-bench"], 10)).toBe(
      "turunkan beban gym 10% dan kurangi 1 set gerakan calisthenics",
    );
    expect(adjustmentAdvice(["pushup"], 5)).toBe("kurangi 1 set terakhir tiap gerakan");
    expect(adjustmentAdvice(["barbell-bench"], 10)).toBe("turunkan beban 10%");
  });

  it("summarises what was applied for calisthenics, gym and mixed sessions", () => {
    expect(appliedAdjustmentSummary(["pushup", "barbell-bench"], 10)).toBe(
      "Beban gym dikurangi -10% dan 1 set terakhir tiap gerakan calisthenics dihapus.",
    );
    expect(appliedAdjustmentSummary(["pushup"], 5)).toBe(
      "Volume dikurangi -5% (1 set terakhir tiap gerakan dihapus).",
    );
    expect(appliedAdjustmentSummary(["barbell-bench"], 10)).toBe(
      "Beban kerja dikurangi -10% dari kesiapan tidur malam ini.",
    );
  });

  it("explains both adaptation rules in the STRAINED and FATIGUED debuffs", () => {
    const shortNight = withSleep(emptyState(baseProfile()), [
      ...Array.from({ length: 5 }, (_, index) => goodSleep(addDays(TODAY, index - 5))),
      goodSleep(TODAY, { bedtime: "00:40", wake: "06:50", durationMin: 370, soreness: 4, energy: 2, stress: 4 }),
    ]);
    const fatigued = computeDebuffs(
      shortNight,
      TODAY,
      computeReadiness(shortNight, TODAY),
    ).find((debuff) => debuff.id === "fatigued");
    expect(fatigued?.effect).toContain("beban gym -10%");
    expect(fatigued?.effect).toContain("calisthenics");

    const tuned = withSleep(
      emptyState(baseProfile()),
      Array.from({ length: 5 }, (_, index) => goodSleep(addDays(TODAY, index - 4))),
    );
    const strainedData: SystemData = {
      ...tuned,
      sleep: tuned.sleep.map((log) =>
        log.date === TODAY
          ? { ...log, durationMin: 390, wake: "06:30", soreness: 4, energy: 2, stress: 3 }
          : log,
      ),
    };
    const strained = computeDebuffs(
      strainedData,
      TODAY,
      computeReadiness(strainedData, TODAY),
    ).find((debuff) => debuff.id === "strained");
    expect(strained?.effect).toContain("beban gym -5%");
    expect(strained?.effect).toContain("RPE ≤ 8");
  });
});

describe("quests & XP", () => {
  function proteinData(grams: number): SystemData {
    const log: NutritionLog = {
      date: TODAY,
      waterMl: 0,
      meals: [{ id: "m1", name: "Test", kcal: 1500, protein: grams, carbs: 100, fat: 40 }],
    };
    return { ...emptyState(baseProfile()), nutrition: [log] };
  }

  it("relaxes macro and sleep thresholds in Lite Mode and lowers XP", () => {
    const normal = questTargets(proteinData(0), TODAY);
    expect(normal.protein).toBe(160);
    expect(normal.sleepMin).toBe(450);
    expect(normal.xpEach).toBe(25);

    const liteData: SystemData = { ...proteinData(0), liteDays: { [TODAY]: true } };
    const lite = questTargets(liteData, TODAY);
    expect(lite.protein).toBe(128);
    expect(lite.sleepMin).toBe(390);
    expect(lite.xpEach).toBe(10);
    expect(isLiteDay(liteData, TODAY)).toBe(true);
  });

  it("auto-completes the protein quest only when the threshold is reached", () => {
    const macroNormal = buildQuests(proteinData(130), TODAY).find((quest) => quest.id === "macro");
    expect(macroNormal?.done).toBe(false);
    expect(macroNormal?.xp).toBe(25);

    const liteData: SystemData = { ...proteinData(130), liteDays: { [TODAY]: true } };
    const macroLite = buildQuests(liteData, TODAY).find((quest) => quest.id === "macro");
    expect(macroLite?.done).toBe(true);
    expect(macroLite?.xp).toBe(10);
  });

  it("adds XP live for manual overrides and session completion", () => {
    const data = proteinData(0);
    expect(totalXp(data, TODAY)).toBe(0);

    const withOverride: SystemData = {
      ...data,
      questOverrides: { [TODAY]: { gym: true, macro: true } },
    };
    expect(totalXp(withOverride, TODAY)).toBe(50);

    const withSession: SystemData = {
      ...withOverride,
      sessions: [session(TODAY, [set("barbell-bench", 80, 8, 8, "a")])],
    };
    // Manual gym override + auto gym quest are the same 25 XP — no double count.
    expect(totalXp(withSession, TODAY)).toBe(90);
    expect(buildQuests(withSession, TODAY).find((quest) => quest.id === "gym")?.done).toBe(true);
  });

  it("awards session XP once per completed session with at least one done set", () => {
    const undone: SetEntry = { ...set("barbell-bench", 80, 8, 8, "u"), done: false };
    const data: SystemData = {
      ...emptyState(baseProfile()),
      sessions: [
        session(TODAY, [set("barbell-bench", 80, 8, 8, "a")]),
        { ...session(addDays(TODAY, -1), [undone]), id: "s-undone" },
      ],
    };
    expect(totalXp(data, TODAY)).toBe(40 + 25);
  });
});

describe("streak forgiveness", () => {
  it("bridges up to 2 blank days instead of resetting the streak", () => {
    const dates = [-5, -4, -3, 0];
    const data = withSleep(
      emptyState(baseProfile()),
      dates.map((offset) => goodSleep(addDays(TODAY, offset))),
    );
    const streak = streakInfo(data, TODAY);
    expect(streak.days).toBe(4);
    expect(streak.graceUsed).toBe(2);
  });

  it("breaks once 3 consecutive blank days appear", () => {
    const dates = [-6, -5, -4, 0];
    const data = withSleep(
      emptyState(baseProfile()),
      dates.map((offset) => goodSleep(addDays(TODAY, offset))),
    );
    const streak = streakInfo(data, TODAY);
    expect(streak.days).toBe(1);
  });

  it("counts 0 when there is no data", () => {
    expect(streakInfo(emptyState(baseProfile()), TODAY).days).toBe(0);
  });

  it("freezes the streak when today is still pending or within the grace window", () => {
    const data = withSleep(
      emptyState(baseProfile()),
      [-5, -4, -3].map((offset) => goodSleep(addDays(TODAY, offset))),
    );
    const streak = streakInfo(data, TODAY);
    expect(streak.days).toBe(3);
    expect(streak.graceUsed).toBe(2);
  });
});

describe("comeback arc", () => {
  function activeData(): SystemData {
    const data = withSleep(
      emptyState(baseProfile()),
      [goodSleep(addDays(TODAY, -4)), goodSleep(addDays(TODAY, -3))],
    );
    return data;
  }

  it("does not trigger without a 2-day gap", () => {
    const data = withSleep(emptyState(baseProfile()), [goodSleep(addDays(TODAY, -1)), goodSleep(TODAY)]);
    expect(detectComeback(data, TODAY).active).toBe(false);
  });

  it("triggers Redemption Day 1 after 2 missed days", () => {
    const arc = detectComeback(activeData(), TODAY);
    expect(arc.active).toBe(true);
    expect(arc.daysMissed).toBe(2);
    expect(arc.dayIndex).toBe(1);
    expect(arc.totalDays).toBe(7);
    expect(arc.target).toContain("Lite Quest");
  });

  it("advances and then expires after 7 days", () => {
    const activeDays = [
      "2026-01-10",
      "2026-01-11",
      "2026-01-12",
      "2026-01-13",
      "2026-01-14",
      "2026-01-15",
      "2026-01-16",
    ].map((date) => goodSleep(date));
    const returned = withSleep(activeData(), activeDays);
    expect(detectComeback(returned, "2026-01-11").dayIndex).toBe(2);
    expect(detectComeback(returned, "2026-01-16").dayIndex).toBe(7);
    expect(detectComeback(returned, "2026-01-17").active).toBe(false);
  });
});

describe("progression suggestions", () => {
  const base = emptyState(baseProfile());

  it("suggests +2.5 kg on a bench press when all sets hit 8 reps at RPE ≤ 8", () => {
    const data: SystemData = {
      ...base,
      sessions: [
        session("2026-01-08", [
          set("barbell-bench", 80, 8, 8, "a"),
          set("barbell-bench", 80, 8, 8, "b"),
          set("barbell-bench", 80, 8, 8, "c"),
        ]),
      ],
    };
    const suggestion = suggestProgression(data, "barbell-bench", TODAY);
    expect(suggestion.kind).toBe("LOAD");
    expect(suggestion.kg).toBe(82.5);
  });

  it("holds the load when RPE is too high", () => {
    const data: SystemData = {
      ...base,
      sessions: [
        session("2026-01-08", [
          set("barbell-bench", 80, 8, 9.5, "a"),
          set("barbell-bench", 80, 8, 9.5, "b"),
        ]),
      ],
    };
    expect(suggestProgression(data, "barbell-bench", TODAY).kind).toBe("HOLD_STEADY");
  });

  it("levels up a calisthenics ladder after 3×12 easy reps", () => {
    const data: SystemData = {
      ...base,
      sessions: [
        session("2026-01-08", [
          set("pushup", null, 12, 7.5, "a"),
          set("pushup", null, 12, 8, "b"),
          set("pushup", null, 12, 8, "c"),
        ]),
      ],
    };
    const suggestion = suggestProgression(data, "pushup", TODAY);
    expect(suggestion.kind).toBe("LEVEL");
    // pushup baseline is level 2 (Push-Up) → next ladder step is level 3.
    expect(suggestion.level).toBe(3);
    expect(suggestion.headline).toBe("Decline Push-Up");
  });

  it("returns baseline when there is no history", () => {
    expect(suggestProgression(base, "pushup", TODAY).kind).toBe("HOLD_STEADY");
  });

  it("reduces working load for readiness adjustments", () => {
    expect(reducedLoad(80, 5)).toBe(76);
    expect(reducedLoad(80, 10)).toBe(72);
    expect(reducedLoad(77.5, 5)).toBe(73.5);
  });
});

describe("stats & demo seed", () => {
  it("derives four 0–100 stats from the demo seed", () => {
    const profile = baseProfile();
    profile.onboarded = true;
    const data = createDemoState(profile);
    const stats = computeStats(data, todayISO());
    expect(stats.map((stat) => stat.key)).toEqual(["STR", "END", "VIT", "DIS"]);
    for (const stat of stats) {
      expect(stat.value).toBeGreaterThanOrEqual(0);
      expect(stat.value).toBeLessThanOrEqual(100);
    }
    const byKey = Object.fromEntries(stats.map((stat) => [stat.key, stat.value]));
    expect(byKey.STR).toBeGreaterThan(50);
    expect(byKey.END).toBeGreaterThan(50);
    expect(byKey.DIS).toBeGreaterThan(50);
  });

  it("seeds an active Redemption arc for the demo profile", () => {
    const profile = baseProfile();
    profile.onboarded = true;
    const data = createDemoState(profile);
    const today = todayISO();
    const arc = detectComeback(data, today);
    expect(arc.active).toBe(true);
    expect(arc.dayIndex).toBe(1);

    const xp = totalXp(data, today);
    expect(rankForXp(xp).rank).toBe("D");
  });

  it("tracks program arc progress from sessions in the arc window", () => {
    const profile = baseProfile();
    profile.onboarded = true;
    const data = createDemoState(profile);
    const today = todayISO();
    const progress = programArcProgress(data, today);
    expect(progress.weeks).toBe(4);
    expect(progress.sessionsTarget).toBe(16);
    expect(progress.sessionsInArc).toBeGreaterThan(0);
    expect(progress.progressPct).toBeGreaterThan(0);
  });
});

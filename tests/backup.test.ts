import { beforeEach, describe, expect, it } from "vitest";
import { BACKUP_APP, BACKUP_VERSION, buildBackup, parseBackup } from "@/lib/backup";
import { todayISO } from "@/lib/date";
import { totalXp } from "@/lib/engine/xp";
import { baseProfile, createDemoState, emptyState } from "@/lib/seed";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { SystemData } from "@/lib/types";

const TODAY = todayISO();

function state() {
  return useSystemStore.getState();
}

function currentData(): SystemData {
  const { profile, sessions, sleep, nutrition, questOverrides, liteDays, activeDraft } = state();
  return { profile, sessions, sleep, nutrition, questOverrides, liteDays, activeDraft };
}

function envelope(overrides: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: "2026-12-22T00:00:00.000Z",
    data: {
      profile: baseProfile(),
      sessions: [],
      sleep: [],
      nutrition: [],
      questOverrides: {},
      liteDays: {},
      activeDraft: null,
      ...overrides,
    },
    lastSeenRank: null,
    ...extra,
  });
}

function parseOk(raw: string) {
  const result = parseBackup(raw);
  if (!result.ok) throw new Error(`expected a valid backup, got: ${result.error}`);
  return result;
}

describe("buildBackup / parseBackup", () => {
  it("wraps the exported state in a versioned envelope", () => {
    const demo = createDemoState(baseProfile());
    const raw = buildBackup(demo, "C", "2026-12-22T10:00:00.000Z");
    const envelopeJson = JSON.parse(raw) as Record<string, unknown>;

    expect(envelopeJson.app).toBe("system-awakening");
    expect(envelopeJson.version).toBe(1);
    expect(envelopeJson.exportedAt).toBe("2026-12-22T10:00:00.000Z");
    expect(envelopeJson.lastSeenRank).toBe("C");
    expect(Object.keys(envelopeJson.data as object).sort()).toEqual([
      "activeDraft",
      "liteDays",
      "nutrition",
      "profile",
      "questOverrides",
      "sessions",
      "sleep",
    ]);
  });

  it("round-trips the 14-day demo state without losing data", () => {
    const demo = createDemoState(baseProfile());
    const parsed = parseOk(buildBackup(demo, "D"));

    expect(parsed.lastSeenRank).toBe("D");
    expect(parsed.data).toEqual(demo);
    expect(parsed.data.sessions).toHaveLength(8);
    expect(parsed.data.sleep).toHaveLength(demo.sleep.length);
    expect(parsed.data.sleep).toHaveLength(13);
    expect(parsed.data.nutrition).toHaveLength(12);
  });

  it("round-trips an empty fresh state", () => {
    const fresh = emptyState({ ...baseProfile(), onboarded: true });
    const parsed = parseOk(buildBackup(fresh, null));

    expect(parsed.lastSeenRank).toBeNull();
    expect(parsed.data).toEqual(fresh);
  });

  it("round-trips profile customisations such as ladder levels and targets", () => {
    const profile = {
      ...baseProfile(),
      name: "Raka",
      mode: "CALISTHENICS" as const,
      environment: "HOME" as const,
      equipment: ["none", "pullup-bar", "bands"] as SystemData["profile"]["equipment"],
      targets: { ...baseProfile().targets, protein: 180, sleepMin: 420 },
      exerciseLevels: { pushup: 3 },
      arc: { ...baseProfile().arc, name: "ARC II — ASCENT", weeks: 6 },
      onboarded: true,
    };
    const parsed = parseOk(buildBackup(emptyState(profile), null));

    expect(parsed.data.profile).toEqual(profile);
  });
});

describe("parseBackup validation", () => {
  it("rejects files that are not JSON or not System Awakening backups", () => {
    expect(parseBackup("{not json")).toEqual({ ok: false, error: "File bukan JSON yang valid." });
    expect(parseBackup("[]")).toEqual({ ok: false, error: "Bukan file backup System Awakening." });
    expect(parseBackup(JSON.stringify({ app: "other-app", version: 1 }))).toEqual({
      ok: false,
      error: "Bukan file backup System Awakening.",
    });
  });

  it("rejects unknown or newer backup versions", () => {
    expect(parseBackup(envelope({}, { version: 2 }))).toEqual({
      ok: false,
      error: "Backup dibuat versi lebih baru (v2). Perbarui aplikasi sebelum memulihkannya.",
    });
    expect(parseBackup(envelope({}, { version: 0 }))).toEqual({
      ok: false,
      error: "Versi backup tidak dikenali.",
    });
    expect(parseBackup(envelope({}, { version: "1" }))).toEqual({
      ok: false,
      error: "Versi backup tidak dikenali.",
    });
  });

  it("rejects backups missing the profile or the data arrays", () => {
    expect(parseBackup(envelope({ profile: null }))).toEqual({
      ok: false,
      error: "Struktur backup tidak lengkap: profil tidak ditemukan.",
    });
    expect(parseBackup(envelope({ sessions: {} }))).toEqual({
      ok: false,
      error: "Struktur backup tidak lengkap: data sesi, tidur, atau nutrisi hilang.",
    });
    expect(parseBackup(envelope({ sleep: null }))).toEqual({
      ok: false,
      error: "Struktur backup tidak lengkap: data sesi, tidur, atau nutrisi hilang.",
    });
  });
});

describe("parseBackup sanitising", () => {
  it("clamps corrupt profile fields to safe ranges and fallbacks", () => {
    const defaults = baseProfile();
    const parsed = parseOk(
      envelope({
        profile: {
          name: "   ",
          mode: "POWERLIFTING",
          environment: 42,
          equipment: ["barbell", "barbell", "jetpack", "pullup-bar"],
          bodyweightKg: 9999,
          heightCm: "tinggi",
          dietPhase: "EXTREME",
          targets: { kcal: -50, protein: 9999, carbs: "x", fat: -3, waterMl: 1, sleepMin: 10 },
          exerciseLevels: { pushup: 99, "": 4, squat: "x", "pull-up": 2.4 },
          arc: { name: "  ", weeks: 0, startedAt: "2026-13-40", bossLabel: "", bossTarget: "" },
          onboarded: false,
        },
      }),
    );
    const profile = parsed.data.profile;

    expect(profile.name).toBe(defaults.name);
    expect(profile.mode).toBe("HYBRID");
    expect(profile.environment).toBe("INDOOR_GYM");
    expect(profile.equipment).toEqual(["none", "barbell", "pullup-bar"]);
    expect(profile.bodyweightKg).toBe(250);
    expect(profile.heightCm).toBe(defaults.heightCm);
    expect(profile.dietPhase).toBe("MAINTAIN");
    expect(profile.targets).toEqual({
      kcal: 800,
      protein: 500,
      carbs: defaults.targets.carbs,
      fat: 0,
      waterMl: 500,
      sleepMin: 240,
    });
    expect(profile.exerciseLevels).toEqual({ pushup: 10, "pull-up": 2 });
    expect(profile.arc).toEqual({
      ...defaults.arc,
      weeks: 1,
      startedAt: defaults.arc.startedAt,
    });
    // Importing always yields an onboarded profile so the app opens on /status.
    expect(profile.onboarded).toBe(true);
  });

  it("keeps only valid sessions, dedupes ids, clamps sets and repairs set fallbacks", () => {
    const parsed = parseOk(
      envelope({
        sessions: [
          null,
          { date: "2026-02-31", sets: [{ exerciseId: "pushup" }] },
          { date: "2026-12-20", sets: "nope" },
          { date: "2026-12-20", sets: [{ exerciseId: "  " }] },
          {
            id: "s2",
            date: "2026-12-21",
            templateId: "upper-a",
            templateName: "Upper A",
            mode: "BOGUS",
            environment: "MOON",
            aal: 123,
            adjustmentPct: 7,
            durationMin: 99999,
            completed: false,
            createdAt: "x".repeat(200),
            sets: [
              { id: "dup", exerciseId: "pushup", reps: 12, rpe: 9.7, done: true },
              { id: "dup", exerciseId: "pushup", kg: 99999, reps: "x", holdSec: "x", rpe: 0, done: "yes" },
              { exerciseId: "", reps: 5 },
              "garbage",
            ],
          },
          {
            id: "s1",
            date: "2026-12-19",
            templateId: "lower-a",
            templateName: "Lower A",
            mode: "GYM",
            environment: "INDOOR_GYM",
            adjustmentPct: 5,
            durationMin: 55,
            sets: [{ exerciseId: "barbell-squat", kg: 100, reps: 5, holdSec: null, rpe: 8.5, done: true }],
          },
          {
            id: "s1",
            date: "2026-12-18",
            sets: [{ exerciseId: "pushup", reps: 10, rpe: 8, done: true }],
          },
        ],
      }),
    );
    const { sessions } = parsed.data;

    expect(sessions.map((session) => session.date)).toEqual([
      "2026-12-18",
      "2026-12-19",
      "2026-12-21",
    ]);
    expect(new Set(sessions.map((session) => session.id)).size).toBe(3);
    // A duplicate session id gets a deterministic suffix.
    expect(sessions[0].id).toMatch(/^s1-/);
    expect(sessions[2].id).toBe("s2");

    const repaired = sessions[2];
    expect(repaired.mode).toBe("HYBRID");
    expect(repaired.environment).toBe("INDOOR_GYM");
    expect(repaired.templateName).toBe("Upper A");
    expect(repaired.aal).toBe("");
    expect(repaired.adjustmentPct).toBe(0);
    expect(repaired.durationMin).toBe(1440);
    expect(repaired.completed).toBe(true);
    expect(repaired.createdAt).toBe("2026-12-21T12:00:00");
    expect(repaired.sets).toHaveLength(2);
    expect(repaired.sets[0]).toEqual({
      id: "dup",
      exerciseId: "pushup",
      kg: null,
      reps: 12,
      holdSec: null,
      rpe: 9.5,
      done: true,
    });
    expect(repaired.sets[1]).toEqual({
      id: "s2-set-1",
      exerciseId: "pushup",
      kg: 2000,
      reps: 0,
      holdSec: null,
      rpe: 1,
      done: false,
    });

    // Valid sessions keep their values and fallbacks fill missing names.
    expect(sessions[1]).toMatchObject({
      id: "s1",
      templateId: "lower-a",
      templateName: "Lower A",
      mode: "GYM",
      adjustmentPct: 5,
      durationMin: 55,
      completed: true,
      createdAt: "2026-12-19T12:00:00",
    });
    expect(sessions[0].templateName).toBe("Sesi Impor");
    expect(sessions[0].templateId).toBe("custom");
  });

  it("cleans sleep logs: drops invalid dates, keeps the last entry per day and derives duration", () => {
    const parsed = parseOk(
      envelope({
        sleep: [
          "junk",
          { date: "not-a-date", bedtime: "23:00", wake: "07:00" },
          { date: "2026-12-20", bedtime: "22:00", wake: "06:00", durationMin: 100 },
          { date: "2026-12-20", bedtime: "23:00", wake: "07:00", soreness: 99, energy: -4, stress: 3.2, note: 5 },
          { date: "2026-12-19", bedtime: "25:99", wake: "07:30", durationMin: 0, soreness: 2, energy: 4, stress: 2 },
        ],
      }),
    );
    const { sleep } = parsed.data;

    expect(sleep.map((log) => log.date)).toEqual(["2026-12-19", "2026-12-20"]);
    expect(sleep[1]).toEqual({
      date: "2026-12-20",
      bedtime: "23:00",
      wake: "07:00",
      durationMin: 480,
      soreness: 5,
      energy: 1,
      stress: 3,
      note: "",
    });
    // Invalid clock strings fall back to defaults, and a zero duration is derived from them.
    expect(sleep[0]).toMatchObject({ bedtime: "23:00", wake: "07:30", durationMin: 510, note: "" });
  });

  it("cleans nutrition logs and drops empty days", () => {
    const parsed = parseOk(
      envelope({
        nutrition: [
          { date: "2026-12-20", meals: [], waterMl: 0 },
          { date: "bad", meals: [], waterMl: 500 },
          {
            date: "2026-12-20",
            waterMl: 999999,
            meals: [
              "junk",
              { id: "m1", name: "  ", kcal: -100, protein: 30, carbs: 40, fat: 10 },
              { id: "m1", name: "Nasi Ayam", kcal: 520.4, protein: 38, carbs: 62, fat: 14 },
            ],
          },
          { date: "2026-12-19", waterMl: 1500, meals: "nope" },
        ],
      }),
    );
    const { nutrition } = parsed.data;

    expect(nutrition.map((log) => log.date)).toEqual(["2026-12-19", "2026-12-20"]);
    expect(nutrition[0]).toEqual({ date: "2026-12-19", meals: [], waterMl: 1500 });
    expect(nutrition[1].waterMl).toBe(20_000);
    expect(nutrition[1].meals).toEqual([
      { id: "m1", name: "Menu impor", kcal: 0, protein: 30, carbs: 40, fat: 10 },
      { id: "2026-12-20-meal-2-2", name: "Nasi Ayam", kcal: 520, protein: 38, carbs: 62, fat: 14 },
    ]);
  });

  it("filters overrides, lite days, rank and the active draft", () => {
    const partial = parseOk(
      envelope({
        questOverrides: {
          "2026-12-22": { gym: false, macro: true, sleep: "yes", extra: true },
          "2026-12-21": { gym: "nope" },
          "bad-date": { gym: true },
          "2026-12-20": "nope",
        },
        liteDays: { "2026-12-22": true, "2026-12-21": 1, "bad-date": true, "2026-12-20": false },
        activeDraft: {
          id: "draft-1",
          date: "2026-12-22",
          templateId: "upper-a",
          templateName: "Upper A",
          mode: "CALISTHENICS",
          environment: "INDOOR_GYM",
          sets: [{ id: "set-1", exerciseId: "pushup", kg: null, reps: 9, holdSec: null, rpe: 8, done: false }],
          aal: "",
          adjustmentPct: 10,
          durationMin: 0,
          completed: true,
          createdAt: "2026-12-22T08:00:00.000Z",
        },
      }, { lastSeenRank: "Z" }),
    );

    expect(partial.lastSeenRank).toBeNull();
    expect(partial.data.questOverrides).toEqual({
      "2026-12-22": { gym: false, macro: true },
    });
    expect(partial.data.liteDays).toEqual({ "2026-12-22": true });
    expect(partial.data.activeDraft).toMatchObject({
      id: "draft-1",
      completed: false,
      adjustmentPct: 10,
      sets: [{ id: "set-1", exerciseId: "pushup", reps: 9, done: false }],
    });

    const brokenDraft = parseOk(envelope({ activeDraft: { date: "2026-12-22", sets: [{ exerciseId: "" }] } }));
    expect(brokenDraft.data.activeDraft).toBeNull();

    const ranked = parseOk(envelope({}, { lastSeenRank: "A" }));
    expect(ranked.lastSeenRank).toBe("A");
  });
});

describe("store backup & restore", () => {
  beforeEach(() => {
    state().resetAll();
  });

  it("restores demo data, XP and last seen rank from an exported backup", () => {
    state().loadDemo();
    state().acknowledgeRank("C");
    const demoData = currentData();
    const xpBefore = totalXp(state(), TODAY);
    const raw = state().exportBackup();

    state().resetAll();
    expect(state().sessions).toHaveLength(0);

    expect(state().importBackup(raw)).toEqual({ ok: true });
    expect(currentData()).toEqual(demoData);
    expect(totalXp(state(), TODAY)).toBe(xpBefore);
    expect(state().lastSeenRank).toBe("C");
  });

  it("restores an in-progress draft that can still be completed", () => {
    state().startSession("upper-a", "CALISTHENICS");
    state().applyReadinessAdjustment(10);
    state().setAal("lanjut setelah impor");
    const draftBefore = state().activeDraft;
    state().toggleSetDone(draftBefore!.sets[0].id);
    const raw = state().exportBackup();

    state().resetAll();
    expect(state().activeDraft).toBeNull();
    expect(state().importBackup(raw)).toEqual({ ok: true });
    expect(state().activeDraft).toMatchObject({
      id: draftBefore!.id,
      adjustmentPct: 10,
      aal: "lanjut setelah impor",
    });
    expect(state().activeDraft!.sets.filter((entry) => entry.done)).toHaveLength(1);
    expect(state().activeDraft!.sets).toHaveLength(10);

    state().completeSession();
    expect(state().sessions).toHaveLength(1);
    expect(totalXp(state(), TODAY)).toBe(65);
  });

  it("keeps the current state untouched when the import is invalid", () => {
    state().loadDemo();
    const before = currentData();
    const beforeXp = totalXp(state(), TODAY);

    const result = state().importBackup("{\"app\":\"system-awakening\",\"version\":1,\"data\":{}}");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("profil tidak ditemukan");
    expect(currentData()).toEqual(before);
    expect(totalXp(state(), TODAY)).toBe(beforeXp);

    expect(state().importBackup("not json").ok).toBe(false);
    expect(currentData()).toEqual(before);
  });

  it("marks the store as hydrated when a backup is imported over a cold boot", () => {
    state().loadDemo();
    const raw = state().exportBackup();
    state().resetAll();
    useSystemStore.setState({ hydrated: false });

    expect(state().importBackup(raw)).toEqual({ ok: true });
    expect(state().hydrated).toBe(true);
  });
});

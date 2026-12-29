"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Dumbbell, Home, MapPin, Swords, Trees } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ENVIRONMENT_PRESET,
  EQUIPMENT,
  exerciseDisplayName,
  getExercise,
  MODE_LABEL,
  ENVIRONMENT_LABEL,
} from "@/lib/exercise-library";
import { DEFAULT_TARGETS, ONBOARDING_ENVIRONMENTS, ONBOARDING_MODES } from "@/lib/seed";
import { useSystemStore } from "@/lib/store/useSystemStore";
import { generateSplit } from "@/lib/templates";
import type { Environment, EquipmentId, Mode, Profile } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";

const ENV_ICON: Record<Environment, typeof Home> = {
  HOME: Home,
  INDOOR_GYM: Dumbbell,
  OUTDOOR_GYM: Trees,
};

const SELECTABLE_EQUIPMENT = EQUIPMENT.filter((item) => item.id !== "none");

export function Onboarding() {
  const router = useRouter();
  const finishOnboarding = useSystemStore((state) => state.finishOnboarding);

  const [name, setName] = useState("Hunter");
  const [mode, setMode] = useState<Mode>("HYBRID");
  const [environment, setEnvironment] = useState<Environment>("INDOOR_GYM");
  const [equipment, setEquipment] = useState<EquipmentId[]>([
    ...ENVIRONMENT_PRESET.INDOOR_GYM,
  ]);
  const [bodyweightKg, setBodyweightKg] = useState(76);
  const [heightCm, setHeightCm] = useState(178);
  const [seedDemo, setSeedDemo] = useState(true);

  function pickEnvironment(next: Environment) {
    setEnvironment(next);
    setEquipment([...ENVIRONMENT_PRESET[next]]);
  }

  function toggleEquipment(id: EquipmentId) {
    setEquipment((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  const previewProfile: Profile = useMemo(
    () => ({
      name,
      mode,
      environment,
      equipment,
      bodyweightKg,
      heightCm,
      dietPhase: "MAINTAIN",
      targets: { ...DEFAULT_TARGETS },
      exerciseLevels: {},
      arc: {
        name: "ARC I — FOUNDATION",
        weeks: 4,
        startedAt: new Date().toISOString().slice(0, 10),
        bossLabel: "BOSS MILESTONE",
        bossTarget: "16 sesi selesai dalam 4 minggu",
      },
      onboarded: false,
    }),
    [name, mode, environment, equipment, bodyweightKg, heightCm],
  );

  const split = useMemo(() => generateSplit(previewProfile), [previewProfile]);

  function submit() {
    finishOnboarding(
      {
        name: name.trim() || "Hunter",
        mode,
        environment,
        equipment,
        bodyweightKg: Math.max(30, Math.min(250, bodyweightKg || 76)),
        heightCm: Math.max(120, Math.min(230, heightCm || 178)),
        targets: { ...DEFAULT_TARGETS },
      },
      seedDemo,
    );
    router.replace("/status");
  }

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <div className="hud-label text-system">SYSTEM AWAKENING // INITIAL PROTOCOL</div>
          <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-[0.06em] text-fg sm:text-4xl">
            Bangun Hunter Profile
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Tiga menit kalibrasi. Mode latihan, lingkungan, dan alat yang kamu punya menentukan
            split serta saran progresi yang muncul di System.
          </p>
        </header>

        <div className="space-y-4">
          <Panel kicker="01 / IDENTITAS" title="Callsign & Fisik" accent="system">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-3">
                <span className="hud-label text-faint">Nama Hunter</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={24}
                  placeholder="Hunter"
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg placeholder:text-faint focus:border-system"
                />
              </label>
              <label className="block">
                <span className="hud-label text-faint">Berat badan (kg)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={30}
                  max={250}
                  step={0.5}
                  value={bodyweightKg}
                  onChange={(event) => setBodyweightKg(Number(event.target.value))}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                />
              </label>
              <label className="block">
                <span className="hud-label text-faint">Tinggi (cm)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={120}
                  max={230}
                  value={heightCm}
                  onChange={(event) => setHeightCm(Number(event.target.value))}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                />
              </label>
              <div className="flex items-end">
                <p className="text-[11px] leading-snug text-faint">
                  Berat badan dipakai untuk relative strength calisthenics dan estimasi beban
                  efektif.
                </p>
              </div>
            </div>
          </Panel>

          <Panel kicker="02 / TRAINING" title="Mode Latihan" accent="system">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {ONBOARDING_MODES.map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    aria-pressed={active}
                    className={`rounded-[4px] border p-3.5 text-left transition-colors duration-150 ${
                      active
                        ? "border-system/70 bg-system/[0.08]"
                        : "border-hairline bg-panel-2 hover:border-hairline-strong hover:bg-active"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-display text-base font-bold uppercase tracking-[0.08em] ${
                          active ? "text-system" : "text-fg"
                        }`}
                      >
                        {item.label}
                      </span>
                      {active && <Check size={15} className="text-system" aria-hidden />}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.blurb}</p>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-faint">
              Mode default bisa diganti per sesi di Gym Logger. Hybrid mengizinkan keduanya.
            </p>
          </Panel>

          <Panel kicker="03 / LINGKUNGAN" title="Lokasi Latihan" accent="system">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {ONBOARDING_ENVIRONMENTS.map((item) => {
                const active = environment === item.id;
                const Icon = ENV_ICON[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pickEnvironment(item.id)}
                    aria-pressed={active}
                    className={`rounded-[4px] border p-3.5 text-left transition-colors duration-150 ${
                      active
                        ? "border-system/70 bg-system/[0.08]"
                        : "border-hairline bg-panel-2 hover:border-hairline-strong hover:bg-active"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon size={16} className={active ? "text-system" : "text-muted"} aria-hidden />
                      {active && <Check size={15} className="text-system" aria-hidden />}
                    </div>
                    <div
                      className={`mt-2 font-display text-base font-bold uppercase tracking-[0.08em] ${
                        active ? "text-system" : "text-fg"
                      }`}
                    >
                      {item.label}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{item.blurb}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="hud-label text-faint">
                  Alat yang tersedia ({equipment.filter((id) => id !== "none").length})
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                  <MapPin size={11} className="mr-1 inline" aria-hidden />
                  {ENVIRONMENT_LABEL[environment]}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SELECTABLE_EQUIPMENT.map((item) => {
                  const owned = equipment.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleEquipment(item.id)}
                      aria-pressed={owned}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] transition-colors duration-150 ${
                        owned
                          ? "border-system/60 bg-system/10 text-system"
                          : "border-hairline bg-panel-2 text-faint hover:border-hairline-strong hover:text-muted"
                      }`}
                    >
                      <span className="font-display text-[10px] font-semibold tracking-[0.08em] opacity-70">
                        {item.short}
                      </span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Panel>

          <Panel kicker="04 / SPLIT TERDETEKSI" title="Preview Program" accent="rank">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {split.map((day) => (
                <div key={day.id} className="rounded-[4px] border border-hairline bg-panel-2 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold uppercase tracking-[0.1em] text-fg">
                      {day.name}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                      {MODE_LABEL[mode]}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-muted">{day.subtitle}</div>
                  <ul className="mt-2 space-y-1">
                    {day.exerciseIds.map((id) => (
                      <li key={id} className="flex items-center gap-2 text-xs text-fg/90">
                        <span className="h-1 w-1 rounded-full bg-system" aria-hidden />
                        {exerciseDisplayName(id, previewProfile)}
                        <span className="ml-auto font-mono text-[10px] uppercase text-faint">
                          {getExercise(id).pattern}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {split.every((day) => day.exerciseIds.length === 0) && (
              <p className="mt-3 text-xs text-warn">
                Equipment terlalu minim untuk mode ini — tambahkan minimal alat dasar atau ganti
                lingkungan.
              </p>
            )}
          </Panel>

          <Panel accent="ok">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={seedDemo}
                onChange={(event) => setSeedDemo(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-400"
              />
              <span>
                <span className="block font-display text-sm font-semibold uppercase tracking-[0.08em] text-fg">
                  Isi data demo 14 hari
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                  Riwayat latihan, tidur, dan nutrisi realistis agar dashboard, tren, dan Comeback
                  Arc langsung terlihat. Bisa direset kapan pun di Pengaturan.
                </span>
              </span>
            </label>
          </Panel>

          <div className="flex flex-col-reverse items-stretch gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[11px] text-faint">
              <Swords size={13} className="text-rank" aria-hidden />
              Data tersimpan lokal di browser ini.
            </div>
            <Button variant="primary" size="lg" onClick={submit} className="w-full sm:w-auto">
              Awaken System
              <ArrowRight size={16} aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

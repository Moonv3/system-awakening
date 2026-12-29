"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import { durationBetween, minutesToLabel, todayISO } from "@/lib/date";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { SleepLog } from "@/lib/types";
import { Button } from "@/components/ui/Button";

const SCALES = {
  soreness: { label: "Pegal otot", low: "Segar", high: "Sangat pegal", color: "accent-amber-400" },
  energy: { label: "Energi", low: "Habis", high: "Meledak", color: "accent-sky-400" },
  stress: { label: "Stres", low: "Tenang", high: "Berat", color: "accent-indigo-400" },
} as const;

type ScaleKey = keyof typeof SCALES;

interface SleepFormProps {
  todayLog?: SleepLog;
}

export function SleepForm({ todayLog }: SleepFormProps) {
  const logSleep = useSystemStore((state) => state.logSleep);
  const targetMin = useSystemStore((state) => state.profile.targets.sleepMin);

  const [bedtime, setBedtime] = useState(todayLog?.bedtime ?? "23:00");
  const [wake, setWake] = useState(todayLog?.wake ?? "07:00");
  const [soreness, setSoreness] = useState(todayLog?.soreness ?? 3);
  const [energy, setEnergy] = useState(todayLog?.energy ?? 3);
  const [stress, setStress] = useState(todayLog?.stress ?? 3);
  const [note, setNote] = useState(todayLog?.note ?? "");
  const [saved, setSaved] = useState(false);

  const duration = durationBetween(bedtime, wake);
  const meetsTarget = duration >= targetMin;
  const deltaMin = duration - targetMin;

  const values: Record<ScaleKey, number> = { soreness, energy, stress };
  const setters: Record<ScaleKey, (value: number) => void> = {
    soreness: setSoreness,
    energy: setEnergy,
    stress: setStress,
  };

  function touch() {
    if (saved) setSaved(false);
  }

  function submit() {
    logSleep({
      date: todayISO(),
      bedtime,
      wake,
      durationMin: duration,
      soreness,
      energy,
      stress,
      note: note.trim(),
    });
    setSaved(true);
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="hud-label text-faint">Jam tidur</span>
          <input
            type="time"
            value={bedtime}
            onChange={(event) => {
              touch();
              setBedtime(event.target.value);
            }}
            className="mt-1.5 h-11 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-base tabular-nums text-fg focus:border-system"
          />
        </label>
        <label className="block">
          <span className="hud-label text-faint">Jam bangun</span>
          <input
            type="time"
            value={wake}
            onChange={(event) => {
              touch();
              setWake(event.target.value);
            }}
            className="mt-1.5 h-11 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-base tabular-nums text-fg focus:border-system"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-hairline bg-panel-2 px-3.5 py-3">
        <div>
          <div className="hud-label text-faint">Durasi terhitung</div>
          <div className="mt-0.5 font-mono text-2xl font-semibold tabular-nums leading-none text-fg">
            {minutesToLabel(duration)}
          </div>
        </div>
        <div className="text-right text-[11px] leading-snug">
          <div className={meetsTarget ? "text-ok" : "text-warn"}>
            {meetsTarget ? "Memenuhi target" : `Kurang ${minutesToLabel(Math.abs(deltaMin))}`}
          </div>
          <div className="font-mono tabular-nums text-faint">
            target {minutesToLabel(targetMin)}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {(Object.keys(SCALES) as ScaleKey[]).map((key) => {
          const scale = SCALES[key];
          return (
            <label key={key} className="block">
              <div className="flex items-center justify-between">
                <span className="hud-label text-muted">{scale.label}</span>
                <span className="font-mono text-xs tabular-nums text-fg">
                  {values[key]}
                  <span className="text-faint">/5</span>
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={values[key]}
                onChange={(event) => {
                  touch();
                  setters[key](Number(event.target.value));
                }}
                aria-label={`${scale.label}: ${scale.low} sampai ${scale.high}`}
                className={`mt-2 w-full ${scale.color}`}
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-faint">
                <span>{scale.low}</span>
                <span>{scale.high}</span>
              </div>
            </label>
          );
        })}
      </div>

      <label className="mt-4 block">
        <span className="hud-label text-faint">Catatan stres (opsional)</span>
        <input
          value={note}
          onChange={(event) => {
            touch();
            setNote(event.target.value);
          }}
          maxLength={120}
          placeholder="Mis. lembur, kafein sore, layar sebelum tidur…"
          className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg placeholder:text-faint focus:border-system"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={submit}>
          <Save size={14} aria-hidden />
          Simpan Log Tidur
        </Button>
        {saved && (
          <span className="rise-in inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ok">
            <Check size={13} aria-hidden /> Tersimpan — readiness dihitung ulang
          </span>
        )}
        {!todayLog && !saved && (
          <span className="text-[11px] text-faint">Belum ada log untuk malam ini.</span>
        )}
      </div>
    </div>
  );
}

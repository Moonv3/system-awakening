"use client";

import { Check, Plus, Repeat2, X } from "lucide-react";
import { todayISO } from "@/lib/date";
import {
  equipmentLabel,
  exerciseDisplayName,
  exerciseLevel,
  getExercise,
  swapOptions,
} from "@/lib/exercise-library";
import { lastExerciseSets, suggestProgression } from "@/lib/engine/progression";
import { useRestTimer } from "@/lib/store/useRestTimer";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { Profile, SetEntry, SystemData } from "@/lib/types";
import { Button } from "@/components/ui/Button";

const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

interface ExerciseBlockProps {
  exerciseId: string;
  sets: SetEntry[];
  draftProfile: Profile;
  data: SystemData;
}

function formatHistorySet(set: SetEntry, exerciseId: string): string {
  const exercise = getExercise(exerciseId);
  if (exercise.unit === "hold") return `${set.holdSec ?? 0} dtk`;
  if (exercise.mode === "GYM") return `${set.kg ?? 0}×${set.reps}`;
  return set.kg ? `${set.reps} (+${set.kg}kg)` : `${set.reps} rep`;
}

export function ExerciseBlock({ exerciseId, sets, draftProfile, data }: ExerciseBlockProps) {
  const updateSet = useSystemStore((state) => state.updateSet);
  const toggleSetDone = useSystemStore((state) => state.toggleSetDone);
  const addSet = useSystemStore((state) => state.addSet);
  const removeSet = useSystemStore((state) => state.removeSet);
  const swapExercise = useSystemStore((state) => state.swapExercise);
  const applyProgression = useSystemStore((state) => state.applyProgression);
  const startTimer = useRestTimer((state) => state.start);

  const exercise = getExercise(exerciseId);
  const today = todayISO();
  const displayName = exerciseDisplayName(exerciseId, draftProfile);
  const level = exerciseLevel(exerciseId, draftProfile);
  const ladderLength = exercise.ladder?.length ?? 0;
  const isHold = exercise.unit === "hold";
  const isGym = exercise.mode === "GYM";
  const suggestion = suggestProgression(data, exerciseId, today);
  const history = lastExerciseSets(data, exerciseId, today);
  const alternatives = swapOptions(exerciseId, draftProfile);

  const restSeconds =
    isGym && (exercise.pattern === "squat" || exercise.pattern === "hinge")
      ? 150
      : exercise.pattern === "core" || exercise.pattern === "carry"
        ? 60
        : 90;

  const canApply =
    suggestion.kind === "LOAD" ||
    suggestion.kind === "REPS" ||
    suggestion.kind === "HOLD" ||
    suggestion.kind === "LEVEL";

  function handleApply() {
    if (!canApply) return;
    applyProgression(exerciseId, {
      kg: suggestion.kind === "LOAD" ? (suggestion.kg ?? null) : undefined,
      reps:
        suggestion.kind === "LOAD" || suggestion.kind === "REPS" || suggestion.kind === "LEVEL"
          ? suggestion.reps
          : undefined,
      holdSec:
        suggestion.kind === "HOLD" || (suggestion.kind === "LEVEL" && isHold)
          ? (suggestion.holdSec ?? null)
          : undefined,
      level: suggestion.kind === "LEVEL" ? suggestion.level : undefined,
    });
  }

  function handleDone(set: SetEntry) {
    const markingDone = !set.done;
    toggleSetDone(set.id);
    if (markingDone) startTimer(restSeconds, isGym ? "ISTIRAHAT · SET BERAT" : "ISTIRAHAT");
  }

  return (
    <article className="rounded-[4px] border border-hairline bg-panel p-3.5 sm:p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-lg font-bold uppercase tracking-[0.05em] text-fg">
              {displayName}
            </h3>
            <span
              className={`inline-flex h-5 items-center rounded-[2px] border px-1.5 font-display text-[10px] font-semibold tracking-[0.1em] ${
                isGym
                  ? "border-system/40 bg-system/[0.08] text-system"
                  : "border-rank/40 bg-rank/[0.08] text-rank"
              }`}
            >
              {isGym ? "GYM" : "CALI"}
            </span>
            {ladderLength > 0 && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-rank">
                Lv {level}/{ladderLength}
              </span>
            )}
          </div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-faint">
            {exercise.focus} · {exercise.pattern} · {equipmentLabel(exercise)}
          </div>
        </div>

        {alternatives.length > 0 && (
          <label className="relative inline-flex items-center">
            <Repeat2 size={12} className="pointer-events-none absolute left-2 text-muted" aria-hidden />
            <select
              aria-label={`Ganti latihan untuk ${displayName}`}
              value=""
              onChange={(event) => {
                if (event.target.value) swapExercise(exerciseId, event.target.value);
              }}
              className="h-7 max-w-[150px] appearance-none truncate rounded-md border border-hairline bg-canvas/60 pl-7 pr-2 text-[11px] text-muted transition-colors hover:border-hairline-strong hover:text-fg focus:border-system"
            >
              <option value="">Tukar latihan…</option>
              {alternatives.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-hairline bg-panel-2 px-3 py-2">
        <div className="min-w-0 text-[11px]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-faint">
            Saran progresi
          </div>
          <div className="mt-0.5 leading-snug text-fg">
            {suggestion.headline}{" "}
            <span className="text-muted">— {suggestion.detail}</span>
          </div>
          {history && (
            <div className="mt-1 truncate font-mono text-[10px] tabular-nums text-faint">
              Terakhir {history.date} · {history.templateName}:{" "}
              {history.sets.map((set) => formatHistorySet(set, exerciseId)).join("  ·  ")}
            </div>
          )}
        </div>
        {canApply && (
          <Button size="sm" variant={suggestion.kind === "LEVEL" ? "success" : "outline"} onClick={handleApply}>
            {suggestion.kind === "LEVEL" ? "Naik tingkat" : "Terapkan target"}
          </Button>
        )}
      </div>

      {/* Column labels */}
      <div className="mt-3 flex items-center gap-1.5 px-2 font-mono text-[9px] uppercase tracking-wider text-faint">
        <span className="w-5 shrink-0 text-center">#</span>
        <span className="w-[64px] shrink-0 text-center">{isGym ? "KG" : "+KG"}</span>
        <span className="w-[54px] shrink-0 text-center">{isHold ? "DTK" : "REPS"}</span>
        <span className="w-[62px] shrink-0 text-center">RPE</span>
        <span className="w-8 shrink-0 text-center">✓</span>
        <span className="w-8 shrink-0" />
      </div>

      <div className="mt-1 space-y-1">
        {sets.map((set, index) => (
          <div
            key={set.id}
            className={`flex items-center gap-1.5 rounded-[3px] px-2 py-1 transition-colors duration-150 ${
              set.done ? "bg-ok/[0.07]" : "hover:bg-active/60"
            }`}
          >
            <span
              className={`w-5 shrink-0 text-center font-mono text-[11px] tabular-nums ${
                set.done ? "text-ok" : "text-faint"
              }`}
            >
              {index + 1}
            </span>

            <input
              type="number"
              inputMode="decimal"
              step={isGym ? 0.5 : 1}
              min={0}
              aria-label={`Beban set ${index + 1} ${displayName}`}
              placeholder={isGym ? "0" : "—"}
              value={set.kg ?? ""}
              onChange={(event) =>
                updateSet(set.id, {
                  kg: event.target.value === "" ? null : Math.max(0, Number(event.target.value)),
                })
              }
              className="h-8 w-[64px] shrink-0 rounded-md border border-hairline bg-canvas/60 px-1.5 text-center font-mono text-sm tabular-nums text-fg placeholder:text-faint focus:border-system"
            />

            {isHold ? (
              <input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label={`Hold set ${index + 1} ${displayName} (detik)`}
                value={set.holdSec ?? 0}
                onChange={(event) =>
                  updateSet(set.id, { holdSec: Math.max(0, Number(event.target.value)) })
                }
                className="h-8 w-[54px] shrink-0 rounded-md border border-hairline bg-canvas/60 px-1.5 text-center font-mono text-sm tabular-nums text-fg focus:border-system"
              />
            ) : (
              <input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label={`Reps set ${index + 1} ${displayName}`}
                value={set.reps}
                onChange={(event) =>
                  updateSet(set.id, { reps: Math.max(0, Number(event.target.value)) })
                }
                className="h-8 w-[54px] shrink-0 rounded-md border border-hairline bg-canvas/60 px-1.5 text-center font-mono text-sm tabular-nums text-fg focus:border-system"
              />
            )}

            <select
              aria-label={`RPE set ${index + 1} ${displayName}`}
              value={set.rpe}
              onChange={(event) => updateSet(set.id, { rpe: Number(event.target.value) })}
              className="h-8 w-[62px] shrink-0 rounded-md border border-hairline bg-canvas/60 px-1 text-center font-mono text-sm tabular-nums text-fg focus:border-system"
            >
              {RPE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <button
              type="button"
              role="checkbox"
              aria-checked={set.done}
              aria-label={`Selesaikan set ${index + 1} ${displayName}`}
              onClick={() => handleDone(set)}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ${
                set.done
                  ? "border-ok bg-ok text-canvas"
                  : "border-hairline-strong bg-canvas/40 text-transparent hover:border-ok hover:text-ok/60"
              }`}
            >
              <Check size={15} strokeWidth={3} aria-hidden />
            </button>

            <button
              type="button"
              aria-label={`Hapus set ${index + 1} ${displayName}`}
              onClick={() => removeSet(set.id)}
              disabled={sets.length <= 1}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-faint"
            >
              <X size={14} aria-hidden />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => addSet(exerciseId)}
        className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-hairline-strong px-3 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-muted transition-colors duration-150 hover:border-system/50 hover:text-system"
      >
        <Plus size={13} aria-hidden /> Tambah set
      </button>
    </article>
  );
}

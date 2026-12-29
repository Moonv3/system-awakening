"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  Play,
  Repeat2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { formatDateID, minutesToLabel, parseISO, todayISO } from "@/lib/date";
import {
  ENVIRONMENT_LABEL,
  MODE_LABEL,
  exerciseDisplayName,
  getExercise,
} from "@/lib/exercise-library";
import {
  adjustmentAdvice,
  appliedAdjustmentSummary,
  computeReadiness,
} from "@/lib/engine/readiness";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import { generateSplit, suggestedTemplate } from "@/lib/templates";
import type { Mode, Profile, SetEntry } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { ExerciseBlock } from "@/components/gym/ExerciseBlock";
import { RestTimer } from "@/components/gym/RestTimer";

const MODES: Mode[] = ["CALISTHENICS", "GYM", "HYBRID"];

function shortDate(iso: string): string {
  return parseISO(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export default function GymPage() {
  const data = useSystemData();
  const profile = data.profile;
  const draft = data.activeDraft;
  const today = todayISO();

  const startSession = useSystemStore((state) => state.startSession);
  const discardDraft = useSystemStore((state) => state.discardDraft);
  const setAal = useSystemStore((state) => state.setAal);
  const applyReadinessAdjustment = useSystemStore((state) => state.applyReadinessAdjustment);
  const completeSession = useSystemStore((state) => state.completeSession);
  const deleteSession = useSystemStore((state) => state.deleteSession);

  const [sessionMode, setSessionMode] = useState<Mode>(profile.mode);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [justCompleted, setJustCompleted] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const readiness = useMemo(() => computeReadiness(data, today), [data, today]);

  const completedSessions = useMemo(
    () =>
      data.sessions
        .filter((session) => session.completed)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [data.sessions],
  );
  const lastSession = completedSessions[0];

  const sessionProfile: Profile = useMemo(
    () => ({ ...profile, mode: sessionMode }),
    [profile, sessionMode],
  );
  const split = useMemo(() => generateSplit(sessionProfile), [sessionProfile]);
  const suggestedId = suggestedTemplate(sessionProfile, lastSession?.templateId).id;
  const effectiveTemplateId = split.some((day) => day.id === selectedTemplate)
    ? selectedTemplate
    : suggestedId;
  const selectedDay = split.find((day) => day.id === effectiveTemplateId) ?? split[0];

  const draftProfile: Profile = useMemo(
    () => ({ ...profile, mode: draft?.mode ?? profile.mode }),
    [profile, draft?.mode],
  );

  const groups = useMemo(() => {
    if (!draft) return [] as { exerciseId: string; sets: SetEntry[] }[];
    const map = new Map<string, SetEntry[]>();
    for (const set of draft.sets) {
      const list = map.get(set.exerciseId);
      if (list) list.push(set);
      else map.set(set.exerciseId, [set]);
    }
    return [...map.entries()].map(([exerciseId, sets]) => ({ exerciseId, sets }));
  }, [draft]);

  const doneCount = draft?.sets.filter((set) => set.done).length ?? 0;
  // Summaries follow the actual movements present (readiness adjust is applied
  // per exercise mode), including when GYM/CALI mode had to fall back due to gear.
  const draftExerciseIds = useMemo(
    () => (draft ? [...new Set(draft.sets.map((entry) => entry.exerciseId))] : []),
    [draft],
  );
  const adjustText = adjustmentAdvice(
    draft ? draftExerciseIds : selectedDay.exerciseIds,
    readiness.adjustPct,
  );
  const fallbackUsed =
    sessionMode !== "HYBRID" &&
    selectedDay.exerciseIds.some((id) => getExercise(id).mode !== sessionMode);

  // ── Active session logger ─────────────────────────────────────────────
  if (draft) {
    return (
      <div className="space-y-4 pb-16 sm:space-y-5">
        <RestTimer />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="hud-label text-system">GYM LOGGER // SESI BERLANGSUNG</div>
            <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
              {draft.templateName}
            </h1>
            <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-faint">
              {MODE_LABEL[draft.mode]} · {ENVIRONMENT_LABEL[draft.environment]} ·{" "}
              {formatDateID(draft.date)} · {doneCount}/{draft.sets.length} set selesai
            </div>
          </div>
          <Button variant="danger" size="sm" onClick={discardDraft} className="self-start sm:self-auto">
            <Trash2 size={13} aria-hidden /> Batalkan Sesi
          </Button>
        </div>

        {readiness.hasData && readiness.adjustPct > 0 && draft.adjustmentPct === 0 && (
          <div className="chamfer-sm p-px bg-warn/50">
            <div className="chamfer-sm flex flex-col gap-3 bg-warn/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />
                <div className="text-xs leading-relaxed">
                  <div className="hud-label text-warn">
                    SYSTEM NOTICE · READINESS {readiness.score}/100
                  </div>
                  <div className="mt-0.5 text-fg/90">
                    Recovery di bawah ambang — disarankan {adjustText} hari ini, lalu fokus
                    kualitas rep.
                  </div>
                </div>
              </div>
              <Button
                variant="warning"
                size="sm"
                className="shrink-0 self-start sm:self-auto"
                onClick={() => applyReadinessAdjustment(readiness.adjustPct)}
              >
                Terima Penyesuaian (-{readiness.adjustPct}%)
              </Button>
            </div>
          </div>
        )}

        {draft.adjustmentPct > 0 && (
          <div className="flex items-start gap-2.5 rounded-[3px] border border-ok/30 bg-ok/[0.06] px-3.5 py-2.5 text-xs text-fg/90">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-ok" aria-hidden />
            <div>
              <span className="hud-label mr-2 text-ok">PENYESUAIAN DITERAPKAN</span>
              {appliedAdjustmentSummary(draftExerciseIds, draft.adjustmentPct)}
            </div>
          </div>
        )}

        {readiness.hasData && readiness.adjustPct === 0 && (
          <div className="flex items-center gap-2.5 rounded-[3px] border border-hairline bg-panel/60 px-3.5 py-2.5 text-xs text-muted">
            <ShieldCheck size={15} className="shrink-0 text-ok" aria-hidden />
            <span>
              <span className="hud-label mr-2 text-ok">RECOVERY OK</span>
              Readiness {readiness.score}/100 — tidak perlu penyesuaian. Serang target hari ini.
            </span>
          </div>
        )}

        <div className="space-y-3">
          {groups.map((group) => (
            <ExerciseBlock
              key={group.exerciseId}
              exerciseId={group.exerciseId}
              sets={group.sets}
              draftProfile={draftProfile}
              data={data}
            />
          ))}
        </div>

        <Panel kicker="MICRO-JOURNAL" title="After-Action Log" accent="rank">
          <label className="block">
            <span className="hud-label text-faint">Satu kalimat refleksi</span>
            <input
              value={draft.aal}
              onChange={(event) => setAal(event.target.value)}
              maxLength={140}
              placeholder="Apa yang bikin sesi ini berat? (mis. grip gagal di set terakhir)"
              className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg placeholder:text-faint focus:border-rank"
            />
          </label>
          <div className="mt-1.5 flex justify-between text-[11px] text-faint">
            <span>Tersimpan bersama sesi dan tampil di riwayat performa.</span>
            <span className="font-mono tabular-nums">{draft.aal.length}/140</span>
          </div>
        </Panel>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-relaxed text-muted">
            {doneCount === 0
              ? "Tandai minimal 1 set selesai untuk mengunci sesi."
              : "Sesi selesai memberi +40 XP dan otomatis menandai quest gym hari ini."}
          </p>
          <Button
            variant="primary"
            size="lg"
            disabled={doneCount === 0}
            onClick={() => {
              completeSession();
              setJustCompleted(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="w-full sm:w-auto"
          >
            Selesaikan Sesi
            <ArrowRight size={16} aria-hidden />
          </Button>
        </div>
      </div>
    );
  }

  // ── Planner view ──────────────────────────────────────────────────────
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="hud-label text-system">GYM LOGGER // PROGRAM AKTIF</div>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
            Pilih Sesi Hari Ini
          </h1>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-faint">
          {MODE_LABEL[profile.mode]} · {ENVIRONMENT_LABEL[profile.environment]}
        </div>
      </div>

      {justCompleted && (
        <div className="rise-in flex flex-col gap-2 rounded-[3px] border border-ok/35 bg-ok/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />
            <div>
              <span className="hud-label mr-2 text-ok">SESI TERCATAT</span>
              <span className="text-fg/90">
                +40 XP masuk. Quest gym hari ini otomatis selesai — cek System Status.
              </span>
            </div>
          </div>
          <Link
            href="/status"
            className="inline-flex shrink-0 items-center gap-1 self-start font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-system hover:text-sky-300 sm:self-auto"
          >
            Lihat Status <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
      )}

      {readiness.hasData && readiness.adjustPct > 0 && (
        <p className="rounded-[3px] border border-warn/25 bg-warn/[0.04] px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-200/85">
          Readiness {readiness.score}/100 hari ini. Saat sesi dimulai, System akan menawarkan
          penyesuaian {adjustText}.
        </p>
      )}

      {/* Session mode */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="hud-label text-faint">Mode sesi</div>
          <div className="mt-0.5 text-[11px] text-muted">
            Default profil: {MODE_LABEL[profile.mode]}. Bisa diganti untuk sesi ini saja.
          </div>
        </div>
        <div
          className="flex rounded-md border border-hairline bg-canvas/50 p-0.5"
          role="group"
          aria-label="Mode sesi"
        >
          {MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSessionMode(mode)}
              aria-pressed={sessionMode === mode}
              className={`h-8 rounded-[4px] px-3 font-display text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                sessionMode === mode
                  ? "bg-system/15 text-system"
                  : "text-faint hover:text-muted"
              }`}
            >
              {MODE_LABEL[mode]}
            </button>
          ))}
        </div>
      </div>

      {/* Split selection */}
      <div className="grid gap-3 sm:grid-cols-2">
        {split.map((day) => {
          const active = day.id === effectiveTemplateId;
          const isLast = day.id === lastSession?.templateId;
          const latestForDay = completedSessions.find((session) => session.templateId === day.id);
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => setSelectedTemplate(day.id)}
              aria-pressed={active}
              className={`relative rounded-[4px] border p-4 text-left transition-colors duration-150 ${
                active
                  ? "border-system/70 bg-system/[0.06]"
                  : "border-hairline bg-panel hover:border-hairline-strong hover:bg-active/60"
              }`}
            >
              <span
                className={`absolute inset-y-0 left-0 w-[3px] rounded-l-[3px] ${
                  active ? "bg-system" : "bg-transparent"
                }`}
                aria-hidden
              />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-lg font-bold uppercase tracking-[0.06em] text-fg">
                    {day.name}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-faint">
                    {day.subtitle}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {isLast && (
                    <span className="rounded-[2px] border border-rank/40 bg-rank/10 px-1.5 py-0.5 font-display text-[9px] font-semibold tracking-[0.1em] text-rank">
                      TERAKHIR
                    </span>
                  )}
                  <span className="font-mono text-[10px] tabular-nums text-faint">
                    {latestForDay ? shortDate(latestForDay.date) : "belum pernah"}
                  </span>
                </div>
              </div>
              <ul className="mt-3 space-y-1">
                {day.exerciseIds.map((id) => (
                  <li key={id} className="flex items-center gap-2 text-xs text-fg/85">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-muted" aria-hidden />
                    {exerciseDisplayName(id, sessionProfile)}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {fallbackUsed && (
        <p className="rounded-[3px] border border-hairline bg-panel/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
          <span className="hud-label mr-2 text-system">AUTO-ADAPT</span>
          Alat di lingkungan ini belum cukup untuk semua pola gerakan mode{" "}
          {MODE_LABEL[sessionMode]}. System memakai gerakan yang bisa dilakukan dengan alatmu —
          tambahkan alat di Pengaturan untuk membuka gerakan {MODE_LABEL[sessionMode]} lainnya.
        </p>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {lastSession ? (
          <Button
            variant="outline"
            onClick={() => startSession(lastSession.templateId, lastSession.mode)}
            className="w-full sm:w-auto"
          >
            <Repeat2 size={14} aria-hidden />
            Ulangi Sesi Terakhir ({lastSession.templateName})
          </Button>
        ) : (
          <span className="text-[11px] text-faint">
            Belum ada sesi sebelumnya — mulai dari {selectedDay.name}.
          </span>
        )}
        <Button
          variant="primary"
          size="lg"
          onClick={() => startSession(effectiveTemplateId, sessionMode)}
          className="w-full sm:w-auto"
        >
          <Play size={15} aria-hidden />
          Mulai Sesi {selectedDay.name}
        </Button>
      </div>

      {/* History */}
      <Panel kicker="RIWAYAT" title="Sesi Terakhir" accent="rank" right={<History size={15} className="text-faint" aria-hidden />}>
        {completedSessions.length === 0 ? (
          <p className="text-xs text-muted">
            Belum ada sesi tercatat. Selesaikan sesi pertama untuk membuka saran progresi beban.
          </p>
        ) : (
          <ul className="divide-y divide-hairline">
            {completedSessions.slice(0, 5).map((session) => {
              const done = session.sets.filter((set) => set.done).length;
              const confirming = confirmDeleteId === session.id;
              return (
                <li key={session.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono text-[11px] tabular-nums text-faint">
                      {shortDate(session.date)}
                    </span>
                    <span className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-fg">
                      {session.templateName}
                    </span>
                    <span className="rounded-[2px] border border-hairline px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted">
                      {MODE_LABEL[session.mode]}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-muted">
                      <Clock size={11} aria-hidden />
                      {minutesToLabel(session.durationMin)} · {done} set
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(confirming ? null : session.id)}
                      aria-expanded={confirming}
                      aria-label={`Hapus sesi ${session.templateName} tanggal ${shortDate(session.date)}`}
                      title="Hapus sesi dari riwayat"
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-[3px] border transition-colors duration-150 ${
                        confirming
                          ? "border-danger/50 bg-danger/10 text-danger"
                          : "border-transparent text-faint hover:border-hairline-strong hover:bg-active hover:text-danger"
                      }`}
                    >
                      <Trash2 size={12} aria-hidden />
                    </button>
                  </div>
                  {session.aal && (
                    <p className="mt-1.5 border-l-2 border-rank/40 pl-2.5 text-xs italic leading-relaxed text-muted">
                      “{session.aal}”
                    </p>
                  )}
                  {confirming && (
                    <div className="rise-in mt-2 flex flex-col gap-2 rounded-[3px] border border-danger/30 bg-danger/[0.05] px-3 py-2.5 text-[11px] leading-relaxed sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-rose-100/90">
                        Hapus sesi {session.templateName} ({shortDate(session.date)})? XP, streak,
                        dan quest gym dihitung ulang dari data yang tersisa.
                      </span>
                      <span className="flex shrink-0 gap-2">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            deleteSession(session.id);
                            setConfirmDeleteId(null);
                            setJustCompleted(false);
                          }}
                        >
                          <Trash2 size={12} aria-hidden /> Hapus
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Batal
                        </Button>
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

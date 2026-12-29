"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, BedDouble, MoonStar, TimerReset } from "lucide-react";
import {
  formatDateID,
  lastNDates,
  minutesToLabel,
  parseISO,
  todayISO,
  weekdayShort,
} from "@/lib/date";
import { detectComeback } from "@/lib/engine/arcs";
import { isLiteDay } from "@/lib/engine/quests";
import {
  adjustmentAdvice,
  computeDebuffs,
  computeReadiness,
  readinessTone,
  sleepConsistency,
  STRAINED_THRESHOLD,
} from "@/lib/engine/readiness";
import { generateSplit } from "@/lib/templates";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import { ComebackBanner } from "@/components/hud/ComebackBanner";
import { DebuffBanner } from "@/components/hud/DebuffBanner";
import { SleepForm } from "@/components/recovery/SleepForm";
import { Panel } from "@/components/ui/Panel";
import { Ring } from "@/components/ui/Ring";

const TONE_HEX = {
  emerald: "#10B981",
  cyan: "#38BDF8",
  amber: "#F59E0B",
  danger: "#FB7185",
} as const;

function readinessLabel(score: number, hasData: boolean): string {
  if (!hasData) return "NO SLEEP DATA";
  if (score >= 85) return "PRIME";
  if (score >= 75) return "READY";
  if (score >= STRAINED_THRESHOLD) return "STABIL";
  if (score >= 50) return "STRAINED";
  return "FATIGUED";
}

function dayLabel(iso: string): string {
  return `${weekdayShort(iso)} ${parseISO(iso).getDate()}`;
}

export default function RecoveryPage() {
  const data = useSystemData();
  const today = todayISO();
  const setLite = useSystemStore((state) => state.setLite);

  const todayLog = data.sleep.find((log) => log.date === today);
  const readiness = useMemo(() => computeReadiness(data, today), [data, today]);
  const adjustmentIds = useMemo(() => {
    if (data.activeDraft) {
      return [...new Set(data.activeDraft.sets.map((entry) => entry.exerciseId))];
    }
    return [...new Set(generateSplit(data.profile).flatMap((day) => day.exerciseIds))];
  }, [data.activeDraft, data.profile]);
  const debuffs = useMemo(() => computeDebuffs(data, today, readiness), [data, today, readiness]);
  const consistency = useMemo(() => sleepConsistency(data, today), [data, today]);
  const comeback = useMemo(() => detectComeback(data, today), [data, today]);
  const lite = isLiteDay(data, today);

  const tone = readinessTone(readiness.score);
  const toneHex = TONE_HEX[tone];
  const targetMin = data.profile.targets.sleepMin;

  const week = lastNDates(today, 7);
  const weekLogs = week.map((date) => ({ date, log: data.sleep.find((item) => item.date === date) }));
  const maxBarMin = Math.max(targetMin * 1.25, ...weekLogs.map((item) => item.log?.durationMin ?? 0), 1);
  const targetPct = Math.min(100, (targetMin / maxBarMin) * 100);

  const parts = (
    [
      ["Durasi", readiness.parts.duration],
      ["Konsistensi", readiness.parts.consistency],
      ["Pegal", readiness.parts.soreness],
      ["Energi", readiness.parts.energy],
      ["Stres", readiness.parts.stress],
    ] as const
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="hud-label text-rank">SLEEP & RECOVERY</div>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
            Pemulihan yang Disengaja
          </h1>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-faint">
          {formatDateID(today)}
        </div>
      </div>

      {comeback.active && (
        <ComebackBanner
          arc={comeback}
          liteActive={lite}
          onActivateLite={() => setLite(today, true)}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="space-y-4 lg:col-span-7 lg:space-y-5">
          <Panel
            kicker="LOG MALAM INI"
            title="Tidur & Readiness Subjektif"
            accent="system"
            right={<BedDouble size={16} className="text-faint" aria-hidden />}
          >
            <SleepForm todayLog={todayLog} />
          </Panel>

          <Panel
            kicker="KONSISTENSI 7 MALAM"
            title="Jam Tidur & Bangun"
            accent="rank"
            right={<TimerReset size={15} className="text-faint" aria-hidden />}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Rata-rata tidur</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-fg">
                  {consistency.averageBedtime}
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Simpangan jam</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-fg">
                  ±{consistency.stdDevMin}
                  <span className="text-xs text-faint"> mnt</span>
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Rata-rata durasi</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-fg">
                  {consistency.nightsLogged > 0 ? minutesToLabel(consistency.averageDurationMin) : "—"}
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Malam tercatat</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-fg">
                  {consistency.nightsLogged}
                  <span className="text-xs text-faint">/7</span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {weekLogs.map(({ date, log }) => {
                const duration = log?.durationMin ?? 0;
                const hit = log ? duration >= targetMin : false;
                const pct = log ? Math.min(100, (duration / maxBarMin) * 100) : 0;
                return (
                  <div
                    key={date}
                    className="grid grid-cols-[52px_1fr_58px] items-center gap-2.5 sm:grid-cols-[64px_1fr_76px]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                      {dayLabel(date)}
                    </span>
                    <div
                      className="relative h-2.5 overflow-hidden rounded-[1px] bg-active"
                      title={
                        log
                          ? `${log.bedtime} → ${log.wake} · ${minutesToLabel(duration)}`
                          : "Tidak ada log"
                      }
                    >
                      {log && (
                        <div
                          className={`h-full transition-[width] duration-200 ${hit ? "bg-system" : "bg-warn"}`}
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span
                        className="absolute inset-y-0 w-px bg-fg/40"
                        style={{ left: `${targetPct}%` }}
                        aria-hidden
                      />
                    </div>
                    <span
                      className={`text-right font-mono text-[11px] tabular-nums ${
                        log ? (hit ? "text-fg" : "text-warn") : "text-faint"
                      }`}
                    >
                      {log ? minutesToLabel(duration) : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 border-t border-hairline pt-3 text-[11px] leading-relaxed text-faint">
              Garis vertikal menandai target {minutesToLabel(targetMin)}. Konsistensi jam tidur
              berbobot 15% dari readiness — jam yang stabil sama pentingnya dengan durasi.
            </p>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-5 lg:space-y-5">
          <Panel kicker="READINESS SCORE" title="Kesiapan Hari Ini" accent="ok">
            <div className="flex items-center gap-4">
              <Ring
                value={readiness.score}
                max={100}
                size={108}
                stroke={8}
                color={toneHex}
                ariaLabel={`Readiness ${readiness.score} dari 100`}
              >
                <span className="font-mono text-3xl font-semibold leading-none tabular-nums text-fg">
                  {readiness.score}
                </span>
                <span className="mt-1 font-mono text-[9px] uppercase tracking-widest text-faint">
                  /100
                </span>
              </Ring>
              <div className="min-w-0">
                <div
                  className="font-display text-xl font-bold uppercase tracking-[0.08em]"
                  style={{ color: toneHex }}
                >
                  {readinessLabel(readiness.score, readiness.hasData)}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <MoonStar size={13} className="text-rank" aria-hidden />
                  {todayLog
                    ? `Tidur ${minutesToLabel(todayLog.durationMin)} · ${todayLog.bedtime} → ${todayLog.wake}`
                    : "Belum ada log tidur malam ini"}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  {readiness.hasData
                    ? readiness.adjustPct > 0
                      ? `Recovery di bawah ambang. Sesi hari ini disarankan ${adjustmentAdvice(adjustmentIds, readiness.adjustPct)}.`
                      : "Readiness cukup untuk menjalankan target normal."
                    : "Skor netral 60 dipakai sampai tidur malam ini dicatat."}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
              {parts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[86px_1fr_34px] items-center gap-2.5">
                  <span className="hud-label text-faint">{label}</span>
                  <div className="h-1.5 overflow-hidden rounded-[1px] bg-active">
                    <div
                      className="h-full bg-system transition-[width] duration-200"
                      style={{ width: `${readiness.hasData ? value : 0}%` }}
                    />
                  </div>
                  <span className="text-right font-mono text-[11px] tabular-nums text-muted">
                    {readiness.hasData ? value : "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-hairline pt-4">
              <DebuffBanner debuffs={debuffs} />
            </div>

            <Link
              href="/gym"
              className="mt-4 inline-flex items-center gap-1 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-system hover:text-sky-300"
            >
              Terapkan ke sesi hari ini di Gym Logger <ArrowRight size={13} aria-hidden />
            </Link>
          </Panel>

          <div className="rounded-[3px] border border-hairline bg-panel/60 px-4 py-3.5 text-[11px] leading-relaxed text-muted">
            <div className="hud-label mb-1.5 text-faint">SLEEP-TO-PLAN AUTO ADJUST</div>
            Skor readiness = 40% durasi tidur + 15% konsistensi jam + 15% pegal + 15% energi + 15%
            stres. Di bawah 65 → saran penyesuaian −5%; di bawah 50 → saran −10%. Penyesuaian
            diterapkan per jenis gerakan: beban gym diturunkan sesuai persentase, gerakan
            calisthenics kehilangan 1 set terakhir yang belum selesai. Tidak ada hukuman — hanya
            penyesuaian agar kamu tidak memaksa PR saat sistem saraf belum pulih.
          </div>
        </div>
      </div>
    </div>
  );
}

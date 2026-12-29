"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Activity, ChevronRight, Flame, MoonStar } from "lucide-react";
import { formatDateID, minutesToLabel, todayISO } from "@/lib/date";
import { detectComeback, programArcProgress } from "@/lib/engine/arcs";
import { buildQuests, isLiteDay, streakInfo } from "@/lib/engine/quests";
import { rankProgress } from "@/lib/engine/rank";
import {
  adjustmentAdvice,
  computeDebuffs,
  computeReadiness,
  readinessTone,
  STRAINED_THRESHOLD,
} from "@/lib/engine/readiness";
import { generateSplit } from "@/lib/templates";
import { computeStats } from "@/lib/engine/stats";
import { totalXp, xpForDate } from "@/lib/engine/xp";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import { ArcTracker } from "@/components/hud/ArcTracker";
import { ComebackBanner } from "@/components/hud/ComebackBanner";
import { DebuffBanner } from "@/components/hud/DebuffBanner";
import { QuestRow } from "@/components/hud/QuestRow";
import { RankBadge } from "@/components/hud/RankBadge";
import { StatBar } from "@/components/hud/StatBar";
import { XpBar } from "@/components/hud/XpBar";
import { Ring } from "@/components/ui/Ring";
import { ChamferBox } from "@/components/ui/ChamferBox";
import { Panel } from "@/components/ui/Panel";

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

export default function StatusPage() {
  const data = useSystemData();
  const today = todayISO();
  const setLite = useSystemStore((state) => state.setLite);
  const toggleQuest = useSystemStore((state) => state.toggleQuest);

  const xp = useMemo(() => totalXp(data, today), [data, today]);
  const rank = useMemo(() => rankProgress(xp), [xp]);
  const stats = useMemo(() => computeStats(data, today), [data, today]);
  const readiness = useMemo(() => computeReadiness(data, today), [data, today]);
  // Actual movements the next session will use: the active draft if there is
  // one, otherwise the split for the current profile (fallback included).
  const adjustmentIds = useMemo(() => {
    if (data.activeDraft) {
      return [...new Set(data.activeDraft.sets.map((entry) => entry.exerciseId))];
    }
    return [...new Set(generateSplit(data.profile).flatMap((day) => day.exerciseIds))];
  }, [data.activeDraft, data.profile]);
  const debuffs = useMemo(() => computeDebuffs(data, today, readiness), [data, today, readiness]);
  const quests = useMemo(() => buildQuests(data, today), [data, today]);
  const streak = useMemo(() => streakInfo(data, today), [data, today]);
  const arc = useMemo(() => programArcProgress(data, today), [data, today]);
  const comeback = useMemo(() => detectComeback(data, today), [data, today]);
  const lite = isLiteDay(data, today);
  const xpToday = xpForDate(data, today);
  const doneToday = quests.filter((quest) => quest.done).length;
  const sleepToday = data.sleep.find((item) => item.date === today);
  const tone = readinessTone(readiness.score);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="hud-label text-system">SYSTEM STATUS WINDOW</div>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
            {data.profile.name}, bangun.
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
          {/* ── Rank card ─────────────────────────────────────────────── */}
          <ChamferBox tone="rank" innerClassName="relative overflow-hidden p-5 sm:p-6">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                background:
                  "radial-gradient(420px 200px at 0% 0%, rgba(129,140,248,0.16), transparent 70%)",
              }}
              aria-hidden
            />
            <div className="relative">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="hud-label text-rank">HUNTER STATUS</div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok ticker" aria-hidden />
                  Aktif
                </div>
              </div>

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <RankBadge rank={rank.current.rank} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
                    Hunter Rank {rank.current.rank}
                  </div>
                  <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-[0.06em] text-fg sm:text-4xl">
                    {rank.current.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {rank.next
                      ? `Butuh ${(rank.next.min - xp).toLocaleString("id-ID")} XP lagi untuk naik ke Rank ${rank.next.rank} — ${rank.next.title}.`
                      : "Rank tertinggi. Konsistensi adalah identitas."}
                  </p>
                  <div className="mt-4">
                    <XpBar
                      progress={rank.progress}
                      xpIntoRank={rank.xpIntoRank}
                      xpForNext={rank.xpForNext}
                      currentRank={rank.current.rank}
                      nextRank={rank.next?.rank ?? null}
                      totalXp={xp}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-[3px] border border-hairline bg-canvas/40 px-3 py-2.5">
                  <div className="hud-label text-faint">STREAK</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <Flame size={14} className="translate-y-0.5 text-warn" aria-hidden />
                    <span className="font-mono text-xl font-semibold tabular-nums text-fg">
                      {streak.days}
                    </span>
                    <span className="text-[11px] text-muted">hari</span>
                  </div>
                </div>
                <div className="rounded-[3px] border border-hairline bg-canvas/40 px-3 py-2.5">
                  <div className="hud-label text-faint">QUEST HARI INI</div>
                  <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-fg">
                    {doneToday}
                    <span className="text-sm text-faint">/3</span>
                  </div>
                </div>
                <div className="rounded-[3px] border border-hairline bg-canvas/40 px-3 py-2.5">
                  <div className="hud-label text-faint">XP HARI INI</div>
                  <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-system">
                    +{xpToday.total}
                  </div>
                </div>
              </div>

              {streak.graceUsed > 0 && (
                <p className="mt-3 text-[11px] text-faint">
                  Streak aman: {streak.graceUsed} hari kosong dijembatani tanpa reset (maks 2 hari
                  berturut-turut).
                </p>
              )}
            </div>
          </ChamferBox>

          {/* ── Debuffs ───────────────────────────────────────────────── */}
          <Panel kicker="ACTIVE EFFECTS" title="Status Effects" accent="warn">
            <DebuffBanner debuffs={debuffs} />
            {readiness.hasData && readiness.adjustPct > 0 && (
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                Readiness {readiness.score}/100 — Gym Logger akan menawarkan penyesuaian sesi{" "}
                <span className="font-mono tabular-nums text-warn">-{readiness.adjustPct}%</span>:{" "}
                {adjustmentAdvice(adjustmentIds, readiness.adjustPct)}. Tidur yang lebih panjang
                malam ini akan memulihkan status.
              </p>
            )}
          </Panel>

          {/* ── Daily quests ──────────────────────────────────────────── */}
          <Panel
            kicker="MISI HARIAN"
            title="Today's Daily Quests"
            accent="system"
            right={
              <div
                className="flex rounded-md border border-hairline bg-canvas/50 p-0.5"
                role="group"
                aria-label="Mode quest harian"
              >
                <button
                  type="button"
                  onClick={() => setLite(today, false)}
                  aria-pressed={!lite}
                  className={`h-7 rounded-[4px] px-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                    !lite ? "bg-system/15 text-system" : "text-faint hover:text-muted"
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setLite(today, true)}
                  aria-pressed={lite}
                  className={`h-7 rounded-[4px] px-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                    lite ? "bg-warn/15 text-warn" : "text-faint hover:text-muted"
                  }`}
                >
                  Lite
                </button>
              </div>
            }
          >
            {lite && (
              <div className="rise-in mb-3 flex items-start gap-2 rounded-[3px] border border-warn/30 bg-warn/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-200/90">
                <span className="mt-0.5 shrink-0 font-display font-semibold tracking-[0.08em] text-warn">
                  LITE MODE
                </span>
                Hari berat tetap menang: target protein 80%, tidur -60 menit, sesi singkat. XP per
                quest 10.
              </div>
            )}
            <div className="space-y-2">
              {quests.map((quest) => (
                <QuestRow
                  key={quest.id}
                  quest={quest}
                  onToggle={() => toggleQuest(today, quest.id)}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
              <span>
                Centang manual tercatat sebagai override — data asli tetap dihitung otomatis.
              </span>
              <Link href="/gym" className="inline-flex items-center gap-1 text-system hover:text-sky-300">
                Buka Gym Logger <ChevronRight size={13} aria-hidden />
              </Link>
            </div>
          </Panel>
        </div>

        {/* ── Right column ────────────────────────────────────────────── */}
        <div className="space-y-4 lg:col-span-5 lg:space-y-5">
          <Panel kicker="ATRIBUT TURUNAN" title="Derived Stats" accent="system" right={<span className="font-mono text-[10px] uppercase tracking-wider text-faint">14 hari</span>}>
            <div className="space-y-4">
              {stats.map((stat) => (
                <StatBar
                  key={stat.key}
                  statKey={stat.key}
                  value={stat.value}
                  label={stat.label}
                  detail={stat.detail}
                />
              ))}
            </div>
          </Panel>

          <Panel kicker="RECOVERY SNAPSHOT" title="Readiness Hari Ini" accent="ok">
            <div className="flex items-center gap-4">
              <Ring
                value={readiness.score}
                max={100}
                size={96}
                stroke={7}
                color={TONE_HEX[tone]}
                ariaLabel={`Readiness ${readiness.score} dari 100`}
              >
                <span className="font-mono text-2xl font-semibold tabular-nums text-fg">
                  {readiness.score}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-widest text-faint">/100</span>
              </Ring>
              <div className="min-w-0">
                <div
                  className="font-display text-lg font-bold uppercase tracking-[0.08em]"
                  style={{ color: TONE_HEX[tone] }}
                >
                  {readinessLabel(readiness.score, readiness.hasData)}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <MoonStar size={13} className="text-rank" aria-hidden />
                  {sleepToday
                    ? `Tidur ${minutesToLabel(sleepToday.durationMin)} · target ${minutesToLabel(data.profile.targets.sleepMin)}`
                    : "Belum ada log tidur malam ini"}
                </div>
                <Link
                  href="/recovery"
                  className="mt-2 inline-flex items-center gap-1 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-rank hover:text-indigo-300"
                >
                  Log tidur & readiness <ChevronRight size={13} aria-hidden />
                </Link>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-hairline pt-3">
              {(
                [
                  ["Durasi", readiness.parts.duration],
                  ["Konsist", readiness.parts.consistency],
                  ["Pegal", readiness.parts.soreness],
                  ["Energi", readiness.parts.energy],
                  ["Stres", readiness.parts.stress],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-faint">{label}</div>
                  <div className="mt-1 font-mono text-xs tabular-nums text-fg">
                    {readiness.hasData ? value : "—"}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel kicker="PROGRAM BERJALAN" title="Active Arc" accent="rank">
            <ArcTracker arc={arc} />
          </Panel>

          <div className="flex items-center gap-2 rounded-[3px] border border-hairline bg-panel/60 px-3.5 py-2.5 text-[11px] text-faint">
            <Activity size={13} className="shrink-0 text-system" aria-hidden />
            XP dihitung dari data asli: quest selesai, sesi gym, protein, dan tidur — bukan angka
            kosong.
          </div>
        </div>
      </div>
    </div>
  );
}

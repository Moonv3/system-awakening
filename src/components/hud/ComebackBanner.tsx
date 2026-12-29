"use client";

import Link from "next/link";
import { Flame } from "lucide-react";
import type { ComebackArc } from "@/lib/types";

interface ComebackBannerProps {
  arc: ComebackArc;
  onActivateLite?: () => void;
  liteActive?: boolean;
}

/** Redemption arc strip — supportive, never punishing. */
export function ComebackBanner({ arc, onActivateLite, liteActive }: ComebackBannerProps) {
  if (!arc.active) return null;
  const pct = Math.round((arc.dayIndex / arc.totalDays) * 100);

  return (
    <div className="chamfer p-px bg-rank/50">
      <div className="chamfer bg-[#121627] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-rank/40 bg-rank/10">
              <Flame size={17} className="text-rank" aria-hidden />
            </div>
            <div>
              <div className="hud-label text-rank">ARC INITIATED</div>
              <h3 className="mt-1 font-display text-xl font-bold uppercase tracking-[0.06em] text-fg">
                Redemption · Hari {arc.dayIndex}/{arc.totalDays}
              </h3>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
                {arc.daysMissed} hari terlewat bukan akhir. Streak dibekukan, bukan di-reset — XP
                dan progres latihanmu tetap utuh. Selesaikan satu target kecil hari ini untuk
                menyalakan kembali Arc.
              </p>
            </div>
          </div>
          <span className="rounded-[3px] border border-rank/40 bg-rank/10 px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-rank">
            {arc.dayIndex}/{arc.totalDays} HARI
          </span>
        </div>

        <div className="mt-4 flex gap-1" aria-hidden>
          {Array.from({ length: arc.totalDays }).map((_, index) => (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-[1px] ${
                index < arc.dayIndex ? "bg-rank" : "bg-active"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-fg/90">
            <span className="hud-label mr-2 text-faint">TARGET HARI INI</span>
            {arc.target}
            <span className="ml-2 text-faint">· streak aman · progres {pct}%</span>
          </div>
          {onActivateLite && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onActivateLite}
                disabled={liteActive}
                className="inline-flex h-8 items-center rounded-md border border-rank/50 bg-rank/15 px-3 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-rank transition-colors duration-150 hover:bg-rank/25 disabled:opacity-50"
              >
                {liteActive ? "Lite Mode aktif hari ini" : "Aktifkan Lite Mode hari ini"}
              </button>
              <Link
                href="/gym"
                className="inline-flex h-8 items-center rounded-md bg-rank px-3 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-canvas transition-colors duration-150 hover:bg-indigo-300"
              >
                Buka Gym
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

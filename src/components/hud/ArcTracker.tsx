import { Swords } from "lucide-react";
import type { ProgramArcProgress } from "@/lib/engine/arcs";

interface ArcTrackerProps {
  arc: ProgramArcProgress;
}

export function ArcTracker({ arc }: ArcTrackerProps) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="hud-label text-rank">ACTIVE ARC</div>
          <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-[0.05em] text-fg">
            {arc.name}
          </h3>
        </div>
        <span className="shrink-0 rounded-[3px] border border-rank/40 bg-rank/10 px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-rank">
          MINGGU {arc.weekIndex}/{arc.weeks}
        </span>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-[1px] bg-active">
        <div
          className="h-full bg-gradient-to-r from-rank/60 to-rank transition-[width] duration-200"
          style={{ width: `${arc.progressPct}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-faint">
        <span>
          {arc.sessionsInArc}/{arc.sessionsTarget} sesi
        </span>
        <span>{Math.round(arc.progressPct)}%</span>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-[3px] border border-rank/25 bg-rank/[0.06] px-3 py-2.5">
        <Swords size={15} className="mt-0.5 shrink-0 text-rank" aria-hidden />
        <div>
          <div className="hud-label text-rank">{arc.bossLabel}</div>
          <div className="mt-0.5 text-xs leading-snug text-fg/90">{arc.bossTarget}</div>
        </div>
      </div>
      {arc.ended && (
        <p className="mt-2 text-[11px] text-muted">
          Arc ini sudah selesai — mulai arc berikutnya dengan target baru di Pengaturan.
        </p>
      )}
    </div>
  );
}

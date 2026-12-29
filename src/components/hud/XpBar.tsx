interface XpBarProps {
  progress: number;
  xpIntoRank: number;
  xpForNext: number;
  currentRank: string;
  nextRank: string | null;
  totalXp: number;
}

export function XpBar({
  progress,
  xpIntoRank,
  xpForNext,
  currentRank,
  nextRank,
  totalXp,
}: XpBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="hud-label text-faint">
          XP · RANK {currentRank}
          {nextRank ? ` → ${nextRank}` : " · MAX"}
        </div>
        <div className="font-mono text-xs tabular-nums text-muted">
          <span className="text-system">{totalXp.toLocaleString("id-ID")}</span> XP total
        </div>
      </div>
      <div
        className="relative h-2.5 w-full overflow-hidden rounded-[2px] bg-active"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Progres XP rank"
      >
        <div
          className="h-full bg-gradient-to-r from-system/70 to-system transition-[width] duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
        <div className="pointer-events-none absolute inset-0 flex justify-between">
          {Array.from({ length: 9 }).map((_, index) => (
            <span key={index} className="h-full w-px bg-canvas/60" />
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-faint">
        <span>
          {nextRank ? `${xpIntoRank.toLocaleString("id-ID")} / ${xpForNext.toLocaleString("id-ID")} XP` : "Rank tertinggi tercapai"}
        </span>
        <span>{nextRank ? `${pct}% menuju ${nextRank}` : "SOVEREIGN"}</span>
      </div>
    </div>
  );
}

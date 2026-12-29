import type { Rank } from "@/lib/types";

interface RankBadgeProps {
  rank: Rank;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const DIMENSIONS = {
  sm: "h-8 w-8 text-base",
  md: "h-11 w-11 text-2xl",
  lg: "h-28 w-28 text-[72px] sm:h-32 sm:w-32 sm:text-[88px]",
} as const;

/** Chamfered rank emblem — the one place indigo carries the visual weight. */
export function RankBadge({ rank, size = "md", className = "" }: RankBadgeProps) {
  return (
    <div className={`chamfer-all p-px bg-rank/70 shrink-0 ${className}`} aria-label={`Hunter Rank ${rank}`}>
      <div
        className={`chamfer-all flex items-center justify-center bg-[#141b2e] font-display font-bold leading-none text-rank ${DIMENSIONS[size]}`}
        style={{ textShadow: "0 0 22px rgba(129,140,248,0.5)" }}
      >
        {rank}
      </div>
    </div>
  );
}

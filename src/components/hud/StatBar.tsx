import type { StatKey } from "@/lib/types";

interface StatBarProps {
  statKey: StatKey;
  value: number;
  label: string;
  detail?: string;
}

const TONE: Record<StatKey, string> = {
  STR: "bg-system",
  END: "bg-system",
  VIT: "bg-ok",
  DIS: "bg-rank",
};

const VALUE_TONE: Record<StatKey, string> = {
  STR: "text-system",
  END: "text-system",
  VIT: "text-ok",
  DIS: "text-rank",
};

export function StatBar({ statKey, value, label, detail }: StatBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-sm font-bold tracking-[0.08em] text-fg">{statKey}</span>
          <span className="text-[11px] text-muted">{label}</span>
        </div>
        <span className={`font-mono text-sm font-semibold tabular-nums ${VALUE_TONE[statKey]}`}>
          {Math.round(value)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-active">
        <div
          className={`h-full ${TONE[statKey]} transition-[width] duration-200 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {detail && <div className="mt-1.5 text-[11px] leading-snug text-faint">{detail}</div>}
    </div>
  );
}

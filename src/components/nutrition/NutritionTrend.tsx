"use client";

import { weekdayShort } from "@/lib/date";

export interface TrendDay {
  date: string;
  kcal: number;
  protein: number;
}

interface NutritionTrendProps {
  days: TrendDay[];
  kcalTarget: number;
  proteinTarget: number;
}

const W = 322;
const H = 112;
const BASELINE = H - 4;
const PLOT_H = H - 14;

export function NutritionTrend({ days, kcalTarget, proteinTarget }: NutritionTrendProps) {
  const count = Math.max(1, days.length);
  const slot = W / count;
  const barW = Math.min(20, slot * 0.46);
  const maxKcal = Math.max(kcalTarget * 1.25, ...days.map((day) => day.kcal), 1);
  const maxProtein = Math.max(proteinTarget * 1.35, ...days.map((day) => day.protein), 1);
  const targetY = BASELINE - (kcalTarget / maxKcal) * PLOT_H;

  const proteinPoints = days
    .map((day, index) => {
      const x = index * slot + slot / 2;
      const y = BASELINE - (day.protein / maxProtein) * PLOT_H;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-wider text-faint">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[1px] bg-system/70" aria-hidden /> Kalori
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden /> Protein
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-4 border-t border-dashed border-warn" aria-hidden /> Target kalori
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 h-auto w-full"
        role="img"
        aria-label={`Tren kalori dan protein ${count} hari terakhir`}
      >
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={fraction}
            x1={0}
            x2={W}
            y1={BASELINE - PLOT_H * fraction}
            y2={BASELINE - PLOT_H * fraction}
            stroke="rgba(148,163,184,0.1)"
            strokeWidth={1}
          />
        ))}
        <line x1={0} x2={W} y1={BASELINE} y2={BASELINE} stroke="rgba(148,163,184,0.2)" strokeWidth={1} />

        {days.map((day, index) => {
          const x = index * slot + (slot - barW) / 2;
          const barH = Math.max(day.kcal > 0 ? 3 : 0, (day.kcal / maxKcal) * PLOT_H);
          const hitProtein = day.protein >= proteinTarget;
          return (
            <g key={day.date}>
              <title>
                {day.date}: {Math.round(day.kcal)} kkal · {Math.round(day.protein)} g protein
              </title>
              <rect
                x={x}
                y={BASELINE - barH}
                width={barW}
                height={barH}
                rx={1}
                fill={day.kcal > 0 ? "rgba(56,189,248,0.55)" : "rgba(148,163,184,0.12)"}
                stroke={day.kcal > 0 ? "rgba(56,189,248,0.75)" : "none"}
                strokeWidth={1}
              />
              {hitProtein && (
                <rect x={x} y={BASELINE - barH - 4} width={barW} height={2.5} rx={1} fill="#10B981" />
              )}
              {day.kcal === 0 && (
                <rect x={x} y={BASELINE - 3} width={barW} height={3} rx={1} fill="rgba(148,163,184,0.2)" />
              )}
            </g>
          );
        })}

        <line
          x1={0}
          x2={W}
          y1={targetY}
          y2={targetY}
          stroke="#F59E0B"
          strokeOpacity={0.6}
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        <polyline
          points={proteinPoints}
          fill="none"
          stroke="#10B981"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {days.map((day, index) => {
          const x = index * slot + slot / 2;
          const y = BASELINE - (day.protein / maxProtein) * PLOT_H;
          return (
            <circle
              key={day.date}
              cx={x}
              cy={y}
              r={2.4}
              fill={day.protein >= proteinTarget ? "#10B981" : "#0B1017"}
              stroke="#10B981"
              strokeWidth={1.5}
            />
          );
        })}
      </svg>

      <div className="mt-1.5 grid font-mono text-[10px] uppercase tracking-wider text-faint" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {days.map((day) => (
          <span key={day.date} className="text-center">
            {weekdayShort(day.date)}
          </span>
        ))}
      </div>
    </div>
  );
}

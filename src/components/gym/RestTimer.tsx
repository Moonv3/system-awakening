"use client";

import { useEffect } from "react";
import { Plus, TimerReset, X } from "lucide-react";
import { useRestTimer } from "@/lib/store/useRestTimer";

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Floating rest timer that bridges straight into the next set check-off. */
export function RestTimer() {
  const endsAt = useRestTimer((state) => state.endsAt);
  const totalSec = useRestTimer((state) => state.totalSec);
  const label = useRestTimer((state) => state.label);
  const start = useRestTimer((state) => state.start);
  const stop = useRestTimer((state) => state.stop);
  const now = useRestTimer((state) => state.now);
  const tick = useRestTimer((state) => state.tick);

  useEffect(() => {
    if (!endsAt) return;
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [endsAt, tick]);

  if (!endsAt) return null;

  const remainingMs = Math.max(0, endsAt - now);
  const remaining = Math.ceil(remainingMs / 1000);
  const done = remainingMs <= 0;
  const pct = totalSec > 0 ? Math.max(0, Math.min(1, remainingMs / (totalSec * 1000))) : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[84px] z-40 flex justify-center px-4 lg:bottom-6">
      <div className="pointer-events-auto w-full max-w-sm rise-in">
        <div className={`chamfer-all p-px ${done ? "bg-ok/70" : "bg-system/60"}`}>
          <div className="chamfer-all relative overflow-hidden bg-[#0e1524] px-4 pb-4 pt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <TimerReset size={15} className={done ? "text-ok" : "text-system"} aria-hidden />
                <div>
                  <div className={`hud-label ${done ? "text-ok" : "text-system"}`}>
                    {done ? "SIAP — SET BERIKUTNYA" : label}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-faint">
                    Rest timer
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={stop}
                aria-label="Tutup rest timer"
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-active hover:text-fg"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-2 flex items-center justify-between gap-3">
              <div
                className={`font-mono text-4xl font-semibold tabular-nums leading-none ${
                  done ? "text-ok ticker" : "text-fg"
                }`}
                aria-live="polite"
              >
                {formatClock(remaining)}
              </div>
              <button
                type="button"
                onClick={() => start(remaining + 30, label)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline-strong px-3 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-fg transition-colors duration-150 hover:bg-active"
              >
                <Plus size={13} aria-hidden /> 30 dtk
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-active">
              <div
                className={`h-full transition-[width] duration-200 ease-linear ${
                  done ? "bg-ok" : "bg-system"
                }`}
                style={{ width: `${pct * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

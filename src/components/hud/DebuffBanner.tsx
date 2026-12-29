import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { Debuff } from "@/lib/types";

interface DebuffBannerProps {
  debuffs: Debuff[];
}

export function DebuffBanner({ debuffs }: DebuffBannerProps) {
  if (debuffs.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-[3px] border border-ok/25 bg-ok/[0.05] px-3.5 py-2.5">
        <ShieldCheck size={15} className="shrink-0 text-ok" aria-hidden />
        <span className="hud-label text-ok">STATUS: OPTIMAL</span>
        <span className="text-[11px] text-muted">Tidak ada status effect aktif. Recovery dalam ambang aman.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {debuffs.map((debuff) => (
        <div
          key={debuff.id}
          className={`rise-in flex items-start gap-2.5 rounded-[3px] border px-3.5 py-2.5 ${
            debuff.severity === "strain"
              ? "border-warn/50 bg-warn/[0.09]"
              : "border-warn/30 bg-warn/[0.05]"
          }`}
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="hud-label text-warn">{debuff.label}</span>
              <span className="font-mono text-[11px] tabular-nums text-amber-200/90">{debuff.effect}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { Check } from "lucide-react";
import type { QuestState } from "@/lib/types";

interface QuestRowProps {
  quest: QuestState;
  onToggle: () => void;
}

const TYPE_STYLE: Record<QuestState["type"], { stripe: string; tag: string }> = {
  GYM: { stripe: "bg-system", tag: "border-system/40 text-system" },
  MACRO: { stripe: "bg-ok", tag: "border-ok/40 text-ok" },
  SLEEP: { stripe: "bg-rank", tag: "border-rank/40 text-rank" },
};

export function QuestRow({ quest, onToggle }: QuestRowProps) {
  return (
    <div
      className={`relative flex items-center gap-3 overflow-hidden rounded-[3px] border px-3 py-2.5 pl-4 transition-colors duration-150 sm:gap-4 sm:px-4 sm:pl-5 ${
        quest.done
          ? "border-ok/25 bg-ok/[0.05]"
          : "border-hairline bg-panel-2 hover:bg-active"
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${TYPE_STYLE[quest.type].stripe}`} aria-hidden />

      <button
        type="button"
        role="checkbox"
        aria-checked={quest.done}
        aria-label={`Tandai quest ${quest.label}`}
        onClick={onToggle}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150 ${
          quest.done
            ? "border-ok bg-ok text-canvas"
            : "border-hairline-strong bg-canvas/40 text-transparent hover:border-system hover:text-system/50"
        }`}
      >
        <Check size={14} strokeWidth={3} aria-hidden />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`inline-flex h-[18px] items-center rounded-[2px] border px-1.5 font-display text-[10px] font-semibold tracking-[0.12em] ${TYPE_STYLE[quest.type].tag}`}
          >
            {quest.type}
          </span>
          <span
            className={`truncate font-display text-[15px] font-semibold uppercase tracking-[0.04em] ${
              quest.done ? "text-ok" : "text-fg"
            }`}
          >
            {quest.label}
          </span>
          {quest.manual && (
            <span className="rounded-[2px] border border-hairline px-1 text-[9px] uppercase tracking-wider text-faint">
              manual
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-muted">
          {quest.detail}
        </div>
      </div>

      <span
        className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
          quest.done
            ? "border-ok/40 bg-ok/10 text-ok"
            : "border-hairline text-muted"
        }`}
      >
        +{quest.xp} XP
      </span>
    </div>
  );
}

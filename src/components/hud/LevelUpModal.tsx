"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { Rank } from "@/lib/types";
import { RankBadge } from "./RankBadge";

interface LevelUpModalProps {
  open: boolean;
  rank: Rank;
  title: string;
  previousRank: Rank | null;
  xp: number;
  onClose: () => void;
}

export function LevelUpModal({ open, rank, title, previousRank, xp, onClose }: LevelUpModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rankup-title"
      onClick={onClose}
    >
      <div
        className="slash-in w-full max-w-md"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="chamfer-all p-px bg-rank/70">
          <div className="chamfer-all relative overflow-hidden bg-[#0f1422] p-6 sm:p-8">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(420px 220px at 50% 0%, rgba(129,140,248,0.35), transparent 70%)",
              }}
              aria-hidden
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi rank"
              className="absolute right-4 top-4 text-muted transition-colors hover:text-fg"
            >
              <X size={18} />
            </button>

            <div className="relative">
              <div className="hud-label text-rank">SYSTEM NOTICE // RANK UP</div>
              <div className="mt-4 flex flex-col items-center text-center">
                <RankBadge rank={rank} size="lg" />
                <h2
                  id="rankup-title"
                  className="mt-5 font-display text-3xl font-bold uppercase tracking-[0.08em] text-fg sm:text-4xl"
                >
                  Rank {rank} — {title}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  {previousRank
                    ? `Hunter Rank naik dari ${previousRank} ke ${rank}. Konsistensi quest dan sesi latihanmu membuka akses ini.`
                    : `Hunter Rank ${rank} tercapai. Terus jaga konsistensi, bukan intensitas sesaat.`}
                </p>
                <div className="mt-4 rounded-[3px] border border-hairline bg-canvas/50 px-3 py-1.5 font-mono text-xs tabular-nums text-muted">
                  TOTAL XP <span className="text-rank">{xp.toLocaleString("id-ID")}</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 inline-flex h-10 items-center rounded-md bg-rank px-6 font-display text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition-colors duration-150 hover:bg-indigo-300"
                >
                  Klaim Status
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

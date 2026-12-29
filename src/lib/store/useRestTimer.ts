"use client";

import { create } from "zustand";

interface RestTimerState {
  endsAt: number | null;
  totalSec: number;
  label: string;
  now: number;
  start: (seconds: number, label?: string) => void;
  stop: () => void;
  tick: () => void;
}

export const useRestTimer = create<RestTimerState>()((set) => ({
  endsAt: null,
  totalSec: 0,
  label: "ISTIRAHAT",
  now: 0,
  start: (seconds, label = "ISTIRAHAT") =>
    set({ endsAt: Date.now() + seconds * 1000, totalSec: seconds, label, now: Date.now() }),
  stop: () => set({ endsAt: null, totalSec: 0 }),
  tick: () => set({ now: Date.now() }),
}));

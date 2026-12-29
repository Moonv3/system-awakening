import type { Rank } from "../types";
import { clamp } from "../date";

export interface RankTier {
  rank: Rank;
  min: number;
  title: string;
}

export const RANK_TIERS: RankTier[] = [
  { rank: "E", min: 0, title: "Awakened" },
  { rank: "D", min: 1000, title: "Initiate" },
  { rank: "C", min: 2500, title: "Operator" },
  { rank: "B", min: 4500, title: "Vanguard" },
  { rank: "A", min: 7000, title: "Elite" },
  { rank: "S", min: 10000, title: "Sovereign" },
];

export function rankForXp(xp: number): RankTier {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (xp >= tier.min) current = tier;
  }
  return current;
}

export interface RankProgress {
  current: RankTier;
  next: RankTier | null;
  xpIntoRank: number;
  xpForNext: number;
  progress: number;
  totalXp: number;
}

export function rankProgress(xp: number): RankProgress {
  const current = rankForXp(xp);
  const index = RANK_TIERS.findIndex((tier) => tier.rank === current.rank);
  const next = RANK_TIERS[index + 1] ?? null;
  const xpIntoRank = xp - current.min;
  const xpForNext = next ? next.min - current.min : 0;
  const progress = next ? clamp(xpIntoRank / xpForNext, 0, 1) : 1;
  return { current, next, xpIntoRank, xpForNext, progress, totalXp: xp };
}

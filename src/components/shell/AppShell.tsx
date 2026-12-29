"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  Moon,
  Settings,
  Swords,
  UtensilsCrossed,
} from "lucide-react";
import { todayISO } from "@/lib/date";
import { rankForXp, rankProgress } from "@/lib/engine/rank";
import { totalXp } from "@/lib/engine/xp";
import { ENVIRONMENT_LABEL, MODE_LABEL } from "@/lib/exercise-library";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { Rank } from "@/lib/types";
import { LevelUpModal } from "@/components/hud/LevelUpModal";
import { RankBadge } from "@/components/hud/RankBadge";
import { Onboarding } from "./Onboarding";

const NAV = [
  { href: "/status", label: "Status", hint: "System Status", icon: LayoutDashboard },
  { href: "/gym", label: "Gym", hint: "Gym Logger", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrisi", hint: "Nutrition Tracker", icon: UtensilsCrossed },
  { href: "/recovery", label: "Recovery", hint: "Sleep & Recovery", icon: Moon },
  { href: "/settings", label: "Pengaturan", hint: "Pengaturan", icon: Settings },
] as const;

const RANK_ORDER: Rank[] = ["E", "D", "C", "B", "A", "S"];

function BootScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center chamfer-all border border-system/40 bg-system/10">
        <Activity size={20} className="text-system" aria-hidden />
      </div>
      <div>
        <div className="hud-title text-lg text-fg">SYSTEM AWAKENING</div>
        <div className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-system ticker">
          Memuat Status Window…
        </div>
      </div>
    </div>
  );
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="chamfer-sm flex h-8 w-8 shrink-0 items-center justify-center bg-system/15 p-px">
        <div className="chamfer-sm flex h-full w-full items-center justify-center bg-[#0e1726]">
          <Swords size={15} className="text-system" aria-hidden />
        </div>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[15px] font-bold uppercase tracking-[0.16em] text-fg">
            System
          </div>
          <div className="mt-0.5 font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-system">
            Awakening
          </div>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useSystemStore((state) => state.hydrated);
  const setHydrated = useSystemStore((state) => state.setHydrated);
  const onboarded = useSystemStore((state) => state.profile.onboarded);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(useSystemStore.persist.rehydrate()).finally(() => {
      if (!cancelled) setHydrated();
    });
    return () => {
      cancelled = true;
    };
  }, [setHydrated]);

  if (!hydrated) return <BootScreen />;
  if (!onboarded) return <Onboarding />;

  return <Shell>{children}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const data = useSystemData();
  const profile = data.profile;
  const today = todayISO();
  const xp = useMemo(() => totalXp(data, today), [data, today]);
  const rank = useMemo(() => rankProgress(xp), [xp]);
  const nextTier = rank.next;
  const tier = rankForXp(xp);

  const lastSeenRank = useSystemStore((state) => state.lastSeenRank);
  const acknowledgeRank = useSystemStore((state) => state.acknowledgeRank);

  const rankUpVisible =
    lastSeenRank !== null &&
    RANK_ORDER.indexOf(tier.rank) > RANK_ORDER.indexOf(lastSeenRank);

  useEffect(() => {
    // First run after hydration (or after a reset/demo load) syncs silently.
    // Genuine promotions keep the stale rank so the modal stays open until claimed.
    if (
      lastSeenRank === null ||
      RANK_ORDER.indexOf(tier.rank) < RANK_ORDER.indexOf(lastSeenRank)
    ) {
      acknowledgeRank(tier.rank);
    }
  }, [tier.rank, lastSeenRank, acknowledgeRank]);

  const activeNav = NAV.find((item) => pathname.startsWith(item.href)) ?? NAV[0];

  return (
    <div className="min-h-dvh">
      <LevelUpModal
        open={rankUpVisible}
        rank={tier.rank}
        title={tier.title}
        previousRank={lastSeenRank}
        xp={xp}
        onClose={() => acknowledgeRank(tier.rank)}
      />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-hairline bg-panel/70 backdrop-blur-md lg:flex">
        <div className="border-b border-hairline px-5 py-5">
          <Link href="/status" aria-label="Ke System Status">
            <BrandMark />
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Navigasi utama">
          <div className="hud-label px-2 pb-2 text-faint">Menu</div>
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center gap-3 rounded-[3px] px-3 py-2.5 text-sm transition-colors duration-150 ${
                  active
                    ? "bg-active text-fg"
                    : "text-muted hover:bg-active/60 hover:text-fg"
                }`}
              >
                {active && (
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-system" aria-hidden />
                )}
                <Icon size={16} className={active ? "text-system" : "text-faint group-hover:text-muted"} aria-hidden />
                <span className="font-display text-[13px] font-semibold uppercase tracking-[0.1em]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-hairline px-5 py-4">
          <div className="flex items-center gap-3">
            <RankBadge rank={tier.rank} size="md" />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-semibold uppercase tracking-[0.08em] text-fg">
                {profile.name}
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                {tier.title} · {profile.bodyweightKg} kg
              </div>
            </div>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-[1px] bg-active">
            <div
              className="h-full bg-system transition-[width] duration-200"
              style={{ width: `${Math.round(rank.progress * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-faint">
            <span>{xp.toLocaleString("id-ID")} XP</span>
            {nextTier && <span>→ {nextTier.rank}</span>}
          </div>
        </div>
      </aside>

      <div className="lg:pl-56">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-hairline bg-canvas/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="lg:hidden">
                <BrandMark compact />
              </div>
              <div className="min-w-0">
                <div className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-faint sm:block">
                  SYSTEM // {activeNav.hint}
                </div>
                <div className="truncate font-display text-base font-bold uppercase tracking-[0.1em] text-fg">
                  {activeNav.label}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-1.5 rounded-[3px] border border-hairline px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted md:inline-flex">
                {MODE_LABEL[profile.mode]}
                <span className="text-faint">·</span>
                {ENVIRONMENT_LABEL[profile.environment]}
              </span>
              <span className="hidden items-center gap-1.5 rounded-[3px] border border-hairline px-2 py-1 font-mono text-[10px] tabular-nums text-muted sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-ok ticker" aria-hidden />
                {xp.toLocaleString("id-ID")} XP
              </span>
              <RankBadge rank={tier.rank} size="sm" />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1240px] px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label="Navigasi bawah"
      >
        <div className="grid grid-cols-5">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                  active ? "text-system" : "text-faint hover:text-muted"
                }`}
              >
                {active && (
                  <span className="absolute inset-x-4 top-0 h-[2px] bg-system" aria-hidden />
                )}
                <Icon size={18} aria-hidden />
                <span className="font-display">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

"use client";

import { useMemo } from "react";
import { Droplets, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { formatDateID, lastNDates, todayISO } from "@/lib/date";
import { macroTotals } from "@/lib/nutrition";
import { MEAL_PRESETS } from "@/lib/presets";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { DietPhase } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Ring } from "@/components/ui/Ring";
import { NutritionTrend } from "@/components/nutrition/NutritionTrend";

const PHASES: { id: DietPhase; label: string; blurb: string }[] = [
  { id: "CUT", label: "Cut", blurb: "Defisit terkendali — protein tinggi menjaga massa otot saat kalori turun." },
  { id: "MAINTAIN", label: "Maintain", blurb: "Kalori seimbang — fondasi performa, tidur, dan konsistensi jangka panjang." },
  { id: "BULK", label: "Bulk", blurb: "Surplus bersih — bahan bakar progres beban dan volume latihan." },
  { id: "REFED", label: "Refeed", blurb: "Isi ulang glikogen terencana — bukan cheat day, bukan rasa bersalah." },
];

function fmt(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

export default function NutritionPage() {
  const data = useSystemData();
  const today = todayISO();
  const targets = data.profile.targets;
  const phase = data.profile.dietPhase;

  const addMeal = useSystemStore((state) => state.addMeal);
  const removeMeal = useSystemStore((state) => state.removeMeal);
  const addWater = useSystemStore((state) => state.addWater);
  const setDietPhase = useSystemStore((state) => state.setDietPhase);

  const todayLog = data.nutrition.find((log) => log.date === today);
  const totals = useMemo(() => macroTotals(todayLog), [todayLog]);
  const water = todayLog?.waterMl ?? 0;

  const remainingKcal = targets.kcal - totals.kcal;
  const waterPct = targets.waterMl > 0 ? Math.min(100, (water / targets.waterMl) * 100) : 0;

  const trendDays = useMemo(
    () =>
      lastNDates(today, 7).map((date) => {
        const log = data.nutrition.find((item) => item.date === date);
        const sums = macroTotals(log);
        return { date, kcal: sums.kcal, protein: sums.protein };
      }),
    [data.nutrition, today],
  );
  const loggedDays = trendDays.filter((day) => day.kcal > 0);
  const avgKcal = loggedDays.length
    ? Math.round(loggedDays.reduce((sum, day) => sum + day.kcal, 0) / loggedDays.length)
    : 0;
  const avgProtein = loggedDays.length
    ? Math.round(loggedDays.reduce((sum, day) => sum + day.protein, 0) / loggedDays.length)
    : 0;

  const activePhase = PHASES.find((item) => item.id === phase) ?? PHASES[1];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="hud-label text-ok">NUTRITION TRACKER</div>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
            Bahan Bakar Hari Ini
          </h1>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-faint">
          {formatDateID(today)}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="space-y-4 lg:col-span-7 lg:space-y-5">
          {/* ── Rings ─────────────────────────────────────────────────── */}
          <Panel kicker="RINGKASAN HARIAN" title="Kalori & Makro" accent="ok">
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
              <Ring
                value={totals.kcal}
                max={targets.kcal}
                size={152}
                stroke={10}
                color={totals.kcal > targets.kcal ? "#F59E0B" : "#38BDF8"}
                ariaLabel={`Kalori ${fmt(totals.kcal)} dari ${fmt(targets.kcal)} kkal`}
              >
                <span className="font-mono text-[26px] font-semibold leading-none tabular-nums text-fg">
                  {fmt(totals.kcal)}
                </span>
                <span className="mt-1 font-mono text-[10px] tabular-nums text-faint">
                  / {fmt(targets.kcal)} kkal
                </span>
                <span className="mt-1 font-display text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Kalori
                </span>
              </Ring>

              <div className="w-full flex-1">
                <div className="grid grid-cols-3 gap-2">
                  <div className="flex flex-col items-center">
                    <Ring value={totals.protein} max={targets.protein} size={86} stroke={7} color="#10B981" ariaLabel={`Protein ${fmt(totals.protein)} dari ${targets.protein} gram`}>
                      <span className="font-mono text-sm font-semibold tabular-nums text-fg">{fmt(totals.protein)}</span>
                      <span className="font-mono text-[9px] tabular-nums text-faint">/{targets.protein}g</span>
                    </Ring>
                    <span className="mt-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-ok">
                      Protein
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Ring value={totals.carbs} max={targets.carbs} size={86} stroke={7} color="#818CF8" ariaLabel={`Karbo ${fmt(totals.carbs)} dari ${targets.carbs} gram`}>
                      <span className="font-mono text-sm font-semibold tabular-nums text-fg">{fmt(totals.carbs)}</span>
                      <span className="font-mono text-[9px] tabular-nums text-faint">/{targets.carbs}g</span>
                    </Ring>
                    <span className="mt-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-rank">
                      Karbo
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Ring value={totals.fat} max={targets.fat} size={86} stroke={7} color="#F59E0B" ariaLabel={`Lemak ${fmt(totals.fat)} dari ${targets.fat} gram`}>
                      <span className="font-mono text-sm font-semibold tabular-nums text-fg">{fmt(totals.fat)}</span>
                      <span className="font-mono text-[9px] tabular-nums text-faint">/{targets.fat}g</span>
                    </Ring>
                    <span className="mt-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-warn">
                      Lemak
                    </span>
                  </div>
                </div>
                <div className="mt-4 rounded-[3px] border border-hairline bg-panel-2 px-3 py-2 text-[11px] leading-relaxed">
                  {totals.kcal === 0 ? (
                    <span className="text-muted">Belum ada makanan tercatat hari ini. Mulai dari preset cepat di bawah.</span>
                  ) : remainingKcal >= 0 ? (
                    <span className="text-muted">
                      Sisa <span className="font-mono font-semibold tabular-nums text-fg">{fmt(remainingKcal)} kkal</span>{" "}
                      · protein {totals.protein >= targets.protein ? "tercapai" : `kurang ${fmt(targets.protein - totals.protein)} g`}.
                    </span>
                  ) : (
                    <span className="text-amber-200/90">
                      Melebihi target <span className="font-mono font-semibold tabular-nums">{fmt(-remainingKcal)} kkal</span> — tidak masalah, lanjutkan besok seperti biasa.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Hydration */}
            <div className="mt-5 border-t border-hairline pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Droplets size={15} className="text-system" aria-hidden />
                  <span className="hud-label text-muted">Hidrasi</span>
                  <span className="font-mono text-xs tabular-nums text-fg">
                    {fmt(water)} <span className="text-faint">/ {fmt(targets.waterMl)} ml</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => addWater(-250)} aria-label="Kurangi 250 ml air">
                    −250
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => addWater(250)}>
                    <Plus size={12} aria-hidden /> 250 ml
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => addWater(500)}>
                    <Plus size={12} aria-hidden /> 500 ml
                  </Button>
                </div>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-active">
                <div
                  className="h-full bg-system transition-[width] duration-200"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <div className="mt-1 font-mono text-[10px] tabular-nums text-faint">
                {Math.round(waterPct)}% target · elektrolit saat sesi &gt; 60 menit atau cuaca panas
              </div>
            </div>
          </Panel>

          {/* ── Presets ───────────────────────────────────────────────── */}
          <Panel kicker="QUICK LOG" title="Preset Makanan" accent="system">
            <div className="grid gap-2 sm:grid-cols-2">
              {MEAL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => addMeal(preset.id)}
                  className="group flex items-center justify-between gap-3 rounded-[4px] border border-hairline bg-panel-2 px-3 py-2.5 text-left transition-colors duration-150 hover:border-system/50 hover:bg-active"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-fg">{preset.name}</div>
                    <div className="mt-0.5 font-mono text-[10px] tabular-nums text-faint">
                      {preset.kcal} kkal · P {preset.protein} · K {preset.carbs} · L {preset.fat}
                    </div>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-hairline text-muted transition-colors group-hover:border-system/50 group-hover:text-system">
                    <Plus size={14} aria-hidden />
                  </span>
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-5 lg:space-y-5">
          {/* ── Diet phase ────────────────────────────────────────────── */}
          <Panel kicker="FASE DIET" title="Konteks Kalori" accent="rank">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Fase diet">
              {PHASES.map((item) => {
                const active = item.id === phase;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDietPhase(item.id)}
                    aria-pressed={active}
                    className={`h-10 rounded-md border font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors duration-150 ${
                      active
                        ? "border-rank/60 bg-rank/15 text-rank"
                        : "border-hairline bg-panel-2 text-muted hover:border-hairline-strong hover:text-fg"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              <span className="hud-label mr-2 text-rank">{activePhase.label}</span>
              {activePhase.blurb}
            </p>
          </Panel>

          {/* ── Today's meals ─────────────────────────────────────────── */}
          <Panel
            kicker="LOG MAKAN"
            title="Hari Ini"
            accent="ok"
            right={
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-muted">
                <UtensilsCrossed size={12} aria-hidden />
                {todayLog?.meals.length ?? 0} entri
              </span>
            }
          >
            {!todayLog || todayLog.meals.length === 0 ? (
              <p className="text-xs leading-relaxed text-muted">
                Belum ada makanan tercatat. Klik preset untuk menambah dengan sekali tekan — atau
                ulangi menu kemarin dari riwayat.
              </p>
            ) : (
              <ul className="divide-y divide-hairline">
                {todayLog.meals.map((meal) => (
                  <li key={meal.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-fg">{meal.name}</div>
                      <div className="mt-0.5 font-mono text-[10px] tabular-nums text-faint">
                        P {meal.protein} · K {meal.carbs} · L {meal.fat}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-system">{meal.kcal} kkal</span>
                      <button
                        type="button"
                        onClick={() => removeMeal(meal.id)}
                        aria-label={`Hapus ${meal.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={13} aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {todayLog && todayLog.meals.length > 0 && (
              <div className="mt-3 flex items-center justify-between border-t border-hairline pt-3 font-mono text-[11px] tabular-nums">
                <span className="uppercase tracking-wider text-faint">Total</span>
                <span className="text-fg">
                  {fmt(totals.kcal)} kkal · P {fmt(totals.protein)} g
                </span>
              </div>
            )}
          </Panel>
        </div>

        {/* ── 7 day trend ─────────────────────────────────────────────── */}
        <div className="lg:col-span-12">
          <Panel
            kicker="TREN 7 HARI"
            title="Rata-rata, Bukan Fluktuasi Harian"
            accent="system"
            right={
              <div className="hidden gap-3 font-mono text-[10px] tabular-nums text-muted sm:flex">
                <span>
                  Avg <span className="text-system">{fmt(avgKcal)}</span> kkal
                </span>
                <span>
                  Avg <span className="text-ok">{fmt(avgProtein)}</span> g protein
                </span>
              </div>
            }
          >
            <NutritionTrend
              days={trendDays}
              kcalTarget={targets.kcal}
              proteinTarget={targets.protein}
            />
            <p className="mt-3 text-[11px] leading-relaxed text-faint">
              Berat air dan kalori bisa naik-turun tiap hari. Yang dinilai System adalah rata-rata
              dan adherence mingguan — bukan satu angka di timbangan.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

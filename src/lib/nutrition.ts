import type { NutritionLog } from "./types";

export interface MacroTotals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function macroTotals(log?: NutritionLog): MacroTotals {
  if (!log) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  return log.meals.reduce<MacroTotals>(
    (totals, meal) => ({
      kcal: totals.kcal + meal.kcal,
      protein: totals.protein + meal.protein,
      carbs: totals.carbs + meal.carbs,
      fat: totals.fat + meal.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

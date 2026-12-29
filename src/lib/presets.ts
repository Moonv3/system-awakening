export interface MealPreset {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  tag: string;
}

export const MEAL_PRESETS: MealPreset[] = [
  { id: "oat-whey-egg", name: "Oat + Whey + 2 Telur", kcal: 520, protein: 38, carbs: 58, fat: 14, tag: "Sarapan" },
  { id: "nasi-ayam", name: "Nasi + Ayam Bakar + Lalapan", kcal: 640, protein: 45, carbs: 62, fat: 18, tag: "Makan Siang" },
  { id: "nasi-ikan", name: "Nasi + Ikan Kembung + Sayur", kcal: 560, protein: 34, carbs: 60, fat: 16, tag: "Makan Siang" },
  { id: "dada-nasmer", name: "Dada Ayam + Nasi Merah + Brokoli", kcal: 610, protein: 46, carbs: 68, fat: 14, tag: "Makan Malam" },
  { id: "whey-pisang", name: "Whey Shake + Pisang", kcal: 280, protein: 24, carbs: 32, fat: 4, tag: "Snack" },
  { id: "tempe-telur", name: "Tempe Orek + Telur + Nasi", kcal: 590, protein: 34, carbs: 64, fat: 20, tag: "Makan Malam" },
  { id: "yogurt-granola", name: "Greek Yogurt + Granola", kcal: 340, protein: 18, carbs: 42, fat: 9, tag: "Snack" },
  { id: "sate-lontong", name: "Sate Ayam + Lontong", kcal: 620, protein: 44, carbs: 64, fat: 20, tag: "Makan Malam" },
  { id: "nasi-telur-dadar", name: "Nasi + Telur Dadar + Sayur", kcal: 480, protein: 28, carbs: 52, fat: 18, tag: "Sarapan" },
];

export const PRESET_MAP: Record<string, MealPreset> = Object.fromEntries(
  MEAL_PRESETS.map((preset) => [preset.id, preset]),
);

export function mealFromPreset(id: string): MealPreset | null {
  return PRESET_MAP[id] ?? null;
}

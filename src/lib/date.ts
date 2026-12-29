/** Local-timezone date helpers. Never use toISOString: it shifts the day. */

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function diffDays(a: string, b: string): number {
  const ms = parseISO(a).getTime() - parseISO(b).getTime();
  return Math.round(ms / 86_400_000);
}

export function weekdayShort(iso: string): string {
  return ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"][parseISO(iso).getDay()];
}

export function formatDateID(iso: string): string {
  return parseISO(iso).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function minutesToLabel(total: number): string {
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  if (h === 0) return `${m}m`;
  return `${h}j ${String(m).padStart(2, "0")}m`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Bedtime in "minutes since previous noon" so 23:30 and 00:30 are close. */
export function bedtimeToNormalizedMinutes(time: string): number {
  const minutes = timeToMinutes(time);
  return minutes < 12 * 60 ? minutes + 24 * 60 : minutes;
}

export function durationBetween(bedtime: string, wake: string): number {
  const bed = bedtimeToNormalizedMinutes(bedtime);
  let wakeMinutes = timeToMinutes(wake);
  if (wakeMinutes < 12 * 60) wakeMinutes += 24 * 60;
  const duration = wakeMinutes - bed;
  return duration > 0 ? duration : duration + 24 * 60;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function lastNDates(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, index) => addDays(today, index - (n - 1)));
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

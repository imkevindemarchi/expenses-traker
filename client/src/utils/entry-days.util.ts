import type { Entry } from "../types/index.ts";

/** Consecutive movements of the same day (the server sorts them by date). */
export function groupByDay(entries: Entry[]): { date: string; items: Entry[] }[] {
  const days: { date: string; items: Entry[] }[] = [];
  for (const entry of entries) {
    const last = days.at(-1);
    if (last?.date === entry.date) last.items.push(entry);
    else days.push({ date: entry.date, items: [entry] });
  }
  return days;
}

export function previousDay(date: string): string {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

/** Days left in the month of a date, that day included. */
export function daysLeftInMonth(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate() - day + 1;
}

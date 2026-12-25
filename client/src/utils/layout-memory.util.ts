/**
 * The shape of each page the last time it was shown, so its skeleton takes the
 * same room next time: how many rows and cards, how tall the hero. Only counts
 * and heights are kept on the device, never names or amounts.
 */
export type TPageLayout = {
  /** Rows of each day of the movements. */
  days?: number[];
  /** Categories with expenses. */
  spending?: number;
  /** Category cards. */
  cards?: number;
  /** Height of the hero, valid only at the same screen width. */
  hero?: { width: number; height: number };
};
export type TLayoutKey = "home" | "home-budget" | "annual" | "entries" | "categories" | "settings";

const STORAGE_KEY = "expenses-layouts";
let memory: Partial<Record<TLayoutKey, TPageLayout>> | undefined;

const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 0;

/** Stored data can be old or edited: anything unexpected falls back to the default shape. */
export function parseLayouts(raw: string | null): Partial<Record<TLayoutKey, TPageLayout>> {
  try {
    const data: unknown = JSON.parse(raw ?? "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, TPageLayout | null>).map(([key, value]) => [
        key,
        {
          days:
            Array.isArray(value?.days) && value.days.length && value.days.every(isCount)
              ? value.days
              : undefined,
          spending: isCount(value?.spending) ? value.spending : undefined,
          cards: isCount(value?.cards) ? value.cards : undefined,
          hero: isCount(value?.hero?.width) && isCount(value.hero.height) ? value.hero : undefined,
        },
      ]),
    );
  } catch {
    return {};
  }
}

const readStorage = () => {
  try {
    return parseLayouts(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Without storage the shapes last until the page is closed.
    return {};
  }
};
const layouts = () => (memory ??= readStorage());

export const recallLayout = (key: TLayoutKey): TPageLayout => layouts()[key] ?? {};

export function rememberLayout(key: TLayoutKey, layout: TPageLayout): void {
  if (JSON.stringify(layouts()[key]) === JSON.stringify(layout)) return;
  // Read again: another tab may have written the shape of its page.
  memory = { ...memory, ...readStorage(), [key]: layout };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Kept in memory only.
  }
}

/** The first `max` rows of the remembered days. */
export function limitDays(days: number[], max: number): number[] {
  const kept: number[] = [];
  let left = max;
  for (const rows of days) {
    if (left <= 0) break;
    kept.push(Math.min(rows, left));
    left -= rows;
  }
  return kept;
}

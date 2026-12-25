import { useEffect } from "react";
import { groupByDay } from "../utils/entry-days.util";
import { rememberLayout, type TLayoutKey } from "../utils/layout-memory.util";
import type { Entry } from "../types";

/** Remembers the shape of a page once its data is shown, for its next skeleton. */
export default function useLayoutMemory(
  key: TLayoutKey,
  /** False while the page is still on its skeleton. */
  ready: boolean,
  { entries, spending, cards }: { entries?: Entry[]; spending?: number; cards?: number } = {},
): void {
  useEffect(() => {
    if (!ready) return;
    const hero = document.querySelector<HTMLElement>("main .fs-hero:not(.fs-hero--compact)");
    rememberLayout(key, {
      days: entries?.length ? groupByDay(entries).map((day) => day.items.length) : undefined,
      spending: spending || undefined,
      cards: cards || undefined,
      hero: hero ? { width: window.innerWidth, height: hero.offsetHeight } : undefined,
    });
  }, [key, ready, entries, spending, cards]);
}

import { useEffect, useState } from "react";

/** Below the pinned capsule: 72px from the top, plus the notch if there is one. */
const BAR_GAP = 18;
const BAR_BOTTOM = 72;
const MOBILE_MEDIA_QUERY = "(max-width: 639px)";

/** Where the bar ends once it is pinned, whatever the scroll position is now. */
const pinnedBarLine = (): number => {
  const bar = document.querySelector<HTMLElement>(".fs-period");
  const top = bar ? parseFloat(getComputedStyle(bar).top) : NaN;
  return bar && Number.isFinite(top) ? top + bar.offsetHeight + BAR_GAP : BAR_BOTTOM;
};

/**
 * Phones: true once the element has scrolled under the bar floating at the top.
 * An IntersectionObserver, so nothing is measured while the page scrolls.
 */
export default function useScrolledPast(): [(node: Element | null) => void, boolean] {
  const [node, setNode] = useState<Element | null>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!node) return;
    const phone = window.matchMedia(MOBILE_MEDIA_QUERY);
    let observer: IntersectionObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      if (!phone.matches) return setPast(false);
      const line = pinnedBarLine();
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1);
          // Out of view above the line, not below the screen.
          if (entry) setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= line);
        },
        { rootMargin: `${-Math.round(line)}px 0px 0px 0px` },
      );
      observer.observe(node);
    };
    observe();
    // Rotation: the notch moves, and the line with it.
    window.addEventListener("resize", observe);
    return () => {
      window.removeEventListener("resize", observe);
      observer?.disconnect();
      setPast(false);
    };
  }, [node]);
  return [setNode, past];
}

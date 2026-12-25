/**
 * Where the snackbar rests, identical in Alice & Kevin, Expenses Traker and
 * Gym Traker: in the row of the navigation bar, inside the free space between
 * its buttons, so "back" and the floating actions stay visible and tappable.
 * When that space is too small it goes right below the row. The buttons are
 * measured on the page, so new ones need no extra CSS.
 */

/** Air between the capsule and the buttons. */
const GAP = 12;
/** The navigation row: controls whose centre is this close to the top. */
const ROW_REACH = 76;
/** Height of the glass capsule that holds the actions. */
const ROW_HEIGHT = 52;
/** Below this width a message would be cut too much. */
const MIN_WIDTH = 168;
const MAX_WIDTH = 440;
/** Taller than this (long errors) it reads better on the full width. */
const MAX_ROW_TOAST_HEIGHT = 74;
const SCROLL_SETTLE_MS = 120;
const CONTROLS = "button, a[href], input, select, textarea, [role='button']";

/** Stays put while the page scrolls. */
const isPinned = (control: Element): boolean => {
  for (
    let element: Element | null = control;
    element && element !== document.body;
    element = element.parentElement
  ) {
    const { position, overflowY } = getComputedStyle(element);
    if (position === "fixed" || position === "sticky") return true;
    const isScrolling = element.scrollHeight > element.clientHeight + 1;
    if (isScrolling && (overflowY === "auto" || overflowY === "scroll")) return false;
  }
  return false;
};

/** Neither hidden nor covered by a sheet or another screen. */
const isReachable = (control: Element, rect: DOMRect, shell: Element): boolean => {
  if (control.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false)
    return false;
  const hit = document
    .elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    .find((element) => !shell.contains(element));
  return Boolean(hit && (control.contains(hit) || hit.contains(control)));
};

const getRowControls = (shell: Element, rowTop: number): DOMRect[] => {
  const rects: DOMRect[] = [];
  document.querySelectorAll(CONTROLS).forEach((control) => {
    if (shell.contains(control)) return;
    const rect = control.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;
    if (!rect.width || !rect.height || middle < 0 || middle > rowTop + ROW_REACH) return;
    if (isPinned(control) && isReachable(control, rect, shell)) rects.push(rect);
  });
  return rects;
};

/** The widest free stretch of the row. */
const getWidestSpace = (area: DOMRect, controls: DOMRect[]): { left: number; right: number } => {
  let best = { left: area.left, right: area.left };
  let left = area.left + GAP;
  const consider = (right: number): void => {
    if (right - left > best.right - best.left) best = { left, right };
  };
  [...controls]
    .sort((a, b) => a.left - b.left)
    .forEach((rect) => {
      consider(rect.left - GAP);
      left = Math.max(left, rect.right + GAP);
    });
  consider(area.right - GAP);
  return best;
};

const placeToast = (shell: HTMLElement, toast: HTMLElement): void => {
  const area = shell.getBoundingClientRect();
  const rowTop = area.top + (parseFloat(getComputedStyle(shell).paddingTop) || 0);
  const controls = getRowControls(shell, rowTop);
  const setMaxWidth = (width: number): void =>
    shell.style.setProperty("--toast-max", `${Math.floor(Math.min(width, MAX_WIDTH))}px`);

  const space = getWidestSpace(area, controls);
  const spaceWidth = space.right - space.left;
  let isInRow = spaceWidth >= MIN_WIDTH;
  if (isInRow) {
    setMaxWidth(spaceWidth);
    isInRow = toast.offsetHeight <= MAX_ROW_TOAST_HEIGHT;
  }

  let top: number;
  let left: number;
  const center = area.left + area.width / 2;
  if (isInRow) {
    const first = controls.reduce<DOMRect | null>(
      (lowest, rect) => (!lowest || rect.top < lowest.top ? rect : lowest),
      null,
    );
    const rowCenter = first ? first.top + first.height / 2 : rowTop + ROW_HEIGHT / 2;
    top = Math.max(rowTop, rowCenter - Math.min(toast.offsetHeight, ROW_HEIGHT) / 2);
    // Centred on the screen when it fits, otherwise as close as the space allows.
    left = Math.min(
      Math.max(center - toast.offsetWidth / 2, space.left),
      space.right - toast.offsetWidth,
    );
  } else {
    setMaxWidth(area.width - GAP * 2);
    top = Math.max(rowTop, ...controls.map((rect) => rect.bottom + GAP));
    left = center - toast.offsetWidth / 2;
  }
  shell.style.setProperty("--toast-top", `${Math.round(top - area.top)}px`);
  shell.style.setProperty("--toast-left", `${Math.round(left - area.left)}px`);
};

/** Places the capsule and keeps it clear while the page changes under it. */
export const followToastPosition = (shell: HTMLElement, toast: HTMLElement): (() => void) => {
  let frame = 0;
  let scrollTimer: number | undefined;
  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      placeToast(shell, toast);
    });
  };
  // The bar changes while scrolling (compact title, actions that step aside).
  const scheduleAfterScroll = (): void => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(schedule, SCROLL_SETTLE_MS);
  };

  placeToast(shell, toast);
  // From here on it glides to a new place instead of jumping.
  const settled = requestAnimationFrame(() => shell.setAttribute("data-placed", ""));

  // Screens and sheets that open or close.
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("transitionend", schedule);
  document.addEventListener("animationend", schedule);
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", scheduleAfterScroll, { passive: true, capture: true });

  return (): void => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(settled);
    window.clearTimeout(scrollTimer);
    observer.disconnect();
    document.removeEventListener("transitionend", schedule);
    document.removeEventListener("animationend", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", scheduleAfterScroll, { capture: true });
  };
};

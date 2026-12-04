/** Window event any desktop control can send to open the ⌘K palette. */
export const COMMAND_PALETTE_EVENT = "desktop:command-palette";

export const openCommandPalette = (): void => {
  window.dispatchEvent(new Event(COMMAND_PALETTE_EVENT));
};

/** macOS / iPadOS show ⌘, other systems Ctrl. */
export const isApplePlatform = (): boolean =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

/** Window event any desktop control can send to open the ⌘K palette. */
export const COMMAND_PALETTE_EVENT = "desktop:command-palette";

export const openCommandPalette = (): void => {
  window.dispatchEvent(new Event(COMMAND_PALETTE_EVENT));
};

/** What a palette result asks the app to do (the app owns the state it changes). */
export type TPaletteAction =
  | { type: "new-entry" }
  | { type: "entries"; category?: string; subcategory?: string; search?: string };

/** Window event the palette sends to App, which applies the action. */
export const PALETTE_ACTION_EVENT = "desktop:palette-action";

export const requestPaletteAction = (action: TPaletteAction): void => {
  window.dispatchEvent(new CustomEvent<TPaletteAction>(PALETTE_ACTION_EVENT, { detail: action }));
};

/** macOS / iPadOS show ⌘, other systems Ctrl. */
export const isApplePlatform = (): boolean =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

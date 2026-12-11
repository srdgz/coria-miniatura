import { fonts } from "../../theme/tokens.ts";

export const DISPLAY_FAMILY = fonts.display;

let ready: Promise<unknown> | null = null;

export function displayFontsReady(): Promise<unknown> {
  ready ??= Promise.all([
    document.fonts.load(`48px ${DISPLAY_FAMILY}`),
    document.fonts.load(`italic 48px ${DISPLAY_FAMILY}`),
  ]);
  return ready;
}

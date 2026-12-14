import { fonts } from "../../theme/tokens.ts";

export const DISPLAY_FAMILY = fonts.display;
export const MONO_FAMILY = fonts.mono;

let ready: Promise<unknown> | null = null;

export function displayFontsReady(): Promise<unknown> {
  ready ??= Promise.all([
    document.fonts.load(`48px ${DISPLAY_FAMILY}`),
    document.fonts.load(`italic 48px ${DISPLAY_FAMILY}`),
    document.fonts.load(`500 48px ${MONO_FAMILY}`),
  ]);
  return ready;
}

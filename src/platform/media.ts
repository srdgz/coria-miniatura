export const NARROW_SCREEN = "(max-width: 40rem)";

export function isNarrowScreen(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(NARROW_SCREEN).matches;
}

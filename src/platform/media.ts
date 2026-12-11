export const NARROW_SCREEN = "(max-width: 40rem)";

export function isNarrowScreen(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(NARROW_SCREEN).matches;
}

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION).matches;
}

export const DARK_SCHEME = "(prefers-color-scheme: dark)";

export function prefersDarkScheme(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_SCHEME).matches;
}

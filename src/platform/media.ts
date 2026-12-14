export const STACKED_PAGE = "(max-width: 52rem) and (orientation: portrait)";

export function isPageStacked(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(STACKED_PAGE).matches;
}

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION).matches;
}

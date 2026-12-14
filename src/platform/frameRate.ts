export function wantsFrameRate(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).has("fps");
}

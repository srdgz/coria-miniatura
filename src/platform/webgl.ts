export function hasWebGL(): boolean {
  if (typeof document === "undefined") return false;
  if (new URLSearchParams(window.location.search).has("sinwebgl")) return false;
  try {
    const canvas = document.createElement("canvas");
    return canvas.getContext("webgl2") !== null || canvas.getContext("webgl") !== null;
  } catch {
    return false;
  }
}

import WakeGraphics from "./wakeGraphics.worker.ts?worker&inline";

const PATIENCE_MS = 2000;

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

function afterPainting(next: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(next);
  });
}

export function graphicsAwake(): Promise<void> {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    const worker = new WakeGraphics();
    const finish = () => {
      clearTimeout(patience);
      worker.terminate();
      resolve();
    };
    const patience = setTimeout(finish, PATIENCE_MS);
    worker.addEventListener("message", () => {
      afterPainting(finish);
    });
    worker.addEventListener("error", finish);
  });
}

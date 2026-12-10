export type RenderStats = { calls: number; triangles: number; points: number; lines: number };

export type TestHooks = {
  renderStats?: () => RenderStats;
};

declare global {
  interface Window {
    __coria?: TestHooks;
  }
}

export function isTestMode(): boolean {
  if (import.meta.env.MODE === "production") return false;
  return new URLSearchParams(window.location.search).has("prueba");
}

export function exposeTestHook<K extends keyof TestHooks>(key: K, value: NonNullable<TestHooks[K]>): void {
  if (import.meta.env.MODE === "production") return;
  if (!isTestMode()) return;
  window.__coria = { ...window.__coria, [key]: value };
}

export function markSceneReady(ready: boolean): void {
  if (ready) document.body.dataset.sceneReady = "true";
  else delete document.body.dataset.sceneReady;
}

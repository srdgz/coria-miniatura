import { isTestMode } from "./test-hooks.ts";

export const TEST_TIME = Date.parse("2026-06-21T10:00:00Z");

export function now(): number {
  if (!isTestMode()) return Date.now();
  const asked = Date.parse(new URLSearchParams(window.location.search).get("hora") ?? "");
  return Number.isFinite(asked) ? asked : TEST_TIME;
}

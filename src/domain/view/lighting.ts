import type { LatLon } from "../geo/projection.ts";
import { nextSunChange, sunIsUp } from "../sky/sun.ts";

export const LIGHTINGS = ["day", "night"] as const;

export type Lighting = (typeof LIGHTINGS)[number];

export type LightingChoice = { readonly lighting: Lighting; readonly until: number };

export function parseLighting(value: unknown): Lighting | null {
  return LIGHTINGS.find((lighting) => lighting === value) ?? null;
}

export function sunLighting(time: number, place: LatLon): Lighting {
  return sunIsUp(time, place) ? "day" : "night";
}

export function chooseLighting(lighting: Lighting, time: number, place: LatLon): LightingChoice {
  return { lighting, until: nextSunChange(time, place) };
}

export function currentLighting(time: number, place: LatLon, choice: LightingChoice | null): Lighting {
  return choice !== null && time < choice.until ? choice.lighting : sunLighting(time, place);
}

export function parseChoice(text: string | null): LightingChoice | null {
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) return null;
    const { lighting, until } = value as Record<string, unknown>;
    const parsed = parseLighting(lighting);
    return parsed !== null && typeof until === "number" && Number.isFinite(until)
      ? { lighting: parsed, until }
      : null;
  } catch {
    return null;
  }
}

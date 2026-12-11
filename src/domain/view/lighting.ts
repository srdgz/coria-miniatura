export const LIGHTINGS = ["day", "night"] as const;

export type Lighting = (typeof LIGHTINGS)[number];

export function parseLighting(value: string | null | undefined): Lighting | null {
  return LIGHTINGS.find((lighting) => lighting === value) ?? null;
}

export function initialLighting(stored: string | null, prefersDark: boolean): Lighting {
  return parseLighting(stored) ?? (prefersDark ? "night" : "day");
}

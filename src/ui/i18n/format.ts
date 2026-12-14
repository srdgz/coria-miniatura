export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

export const CORIA_TIME_ZONE = "Europe/Madrid";

export function coriaTime(time: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: CORIA_TIME_ZONE,
  }).format(time);
}

const KILOMETRE = 1000;
const METRE_STEP = 10;

export function formatDistance(metres: number, locale: string): string {
  if (metres < KILOMETRE) {
    return new Intl.NumberFormat(locale, { style: "unit", unit: "meter", maximumFractionDigits: 0 }).format(
      Math.round(metres / METRE_STEP) * METRE_STEP,
    );
  }
  return new Intl.NumberFormat(locale, { style: "unit", unit: "kilometer", maximumFractionDigits: 1 }).format(
    metres / KILOMETRE,
  );
}

export function formatSpeed(metresPerSecond: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilometer-per-hour",
    maximumFractionDigits: 1,
  }).format(metresPerSecond * 3.6);
}

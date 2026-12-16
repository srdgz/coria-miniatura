import { CORIA_TIME_ZONE } from "../model/area.ts";

const HOUR_S = 3600;

export const FIESTA = {
  month: 6,
  firstDay: 23,
  lastDay: 29,
  shownDay: 24,
  firstRunDay: 24,
  lastRunDay: 28,
  runs: [3.5 * HOUR_S, 13.5 * HOUR_S],
  runS: 90,
  loose: [
    { from: 4.5 * HOUR_S, until: 6 * HOUR_S },
    { from: 13.5 * HOUR_S + 90, until: 14.5 * HOUR_S },
  ],
  capazo: { day: 23, at: 22 * HOUR_S, burnS: 1800 },
} as const;

export type CoriaDay = {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly seconds: number;
};

export type FiestaMoment = { readonly day: number; readonly seconds: number };

export type FiestaEvents = {
  readonly run: number | null;
  readonly loose: number | null;
  readonly capazo: number | null;
};

export type FiestaChoice = { readonly on: boolean; readonly until: number };

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: CORIA_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
});

export function coriaDay(time: number): CoriaDay {
  const parts = Object.fromEntries(
    dayFormat.formatToParts(time).map(({ type, value }) => [type, Number(value)]),
  ) as Record<string, number>;
  const fraction = (((time % 1000) + 1000) % 1000) / 1000;
  return {
    year: parts.year as number,
    month: parts.month as number,
    day: parts.day as number,
    seconds:
      (parts.hour as number) * HOUR_S + (parts.minute as number) * 60 + (parts.second as number) + fraction,
  };
}

export function coriaMidnight(year: number, month: number, day: number): number {
  const guess = Date.UTC(year, month - 1, day);
  const local = coriaDay(guess);
  const wall = Date.UTC(local.year, local.month - 1, local.day) + local.seconds * 1000;
  return guess - (wall - guess);
}

export function isFiestaDay({ month, day }: Pick<CoriaDay, "month" | "day">): boolean {
  return month === FIESTA.month && day >= FIESTA.firstDay && day <= FIESTA.lastDay;
}

export function isFiesta(time: number): boolean {
  return isFiestaDay(coriaDay(time));
}

export function nextFiestaChange(time: number): number {
  const { year } = coriaDay(time);
  const start = coriaMidnight(year, FIESTA.month, FIESTA.firstDay);
  if (time < start) return start;
  const end = coriaMidnight(year, FIESTA.month, FIESTA.lastDay + 1);
  if (time < end) return end;
  return coriaMidnight(year + 1, FIESTA.month, FIESTA.firstDay);
}

export function chooseFiesta(on: boolean, time: number): FiestaChoice {
  return { on, until: nextFiestaChange(time) };
}

export function currentFiesta(time: number, choice: FiestaChoice | null): boolean {
  return choice !== null && time < choice.until ? choice.on : isFiesta(time);
}

export function parseFiestaChoice(text: string | null): FiestaChoice | null {
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) return null;
    const { on, until } = value as Record<string, unknown>;
    return typeof on === "boolean" && typeof until === "number" && Number.isFinite(until)
      ? { on, until }
      : null;
  } catch {
    return null;
  }
}

export function fiestaMoment(time: number): FiestaMoment {
  const today = coriaDay(time);
  return { day: isFiestaDay(today) ? today.day : FIESTA.shownDay, seconds: today.seconds };
}

function since(seconds: number, from: number, length: number): number | null {
  const elapsed = seconds - from;
  return elapsed >= 0 && elapsed < length ? elapsed : null;
}

export function eventsAt({ day, seconds }: FiestaMoment): FiestaEvents {
  const runDay = day >= FIESTA.firstRunDay && day <= FIESTA.lastRunDay;
  const run = runDay
    ? (FIESTA.runs.map((start) => since(seconds, start, FIESTA.runS)).find((e) => e !== null) ?? null)
    : null;
  const loose = runDay
    ? (FIESTA.loose.map(({ from, until }) => since(seconds, from, until - from)).find((e) => e !== null) ??
      null)
    : null;
  const { capazo: fire } = FIESTA;
  const capazo = day === fire.day ? since(seconds, fire.at, fire.burnS) : null;
  return { run, loose, capazo };
}

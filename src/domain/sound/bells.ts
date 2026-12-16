import { CORIA_TIME_ZONE } from "../model/area.ts";

export type Chime = { readonly at: number; readonly kind: "strike" | "peal" };

export const BELLS = { firstHour: 8, lastHour: 22, pealHour: 12, strikeGapS: 2.8, pealDelayS: 2 } as const;

const HOUR_MS = 3_600_000;

const hourFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: CORIA_TIME_ZONE,
});

export function coriaHour(time: number): number {
  return Number(hourFormat.format(time));
}

export function strikesFor(hour: number): number {
  return hour % 12 === 0 ? 12 : hour % 12;
}

export function chimesOfHour(start: number): Chime[] {
  const hour = coriaHour(start);
  if (hour < BELLS.firstHour || hour > BELLS.lastHour) return [];
  const count = strikesFor(hour);
  const strikes = Array.from({ length: count }, (_, index): Chime => ({
    at: start + index * BELLS.strikeGapS * 1000,
    kind: "strike",
  }));
  if (hour !== BELLS.pealHour) return strikes;
  return [...strikes, { at: start + (count * BELLS.strikeGapS + BELLS.pealDelayS) * 1000, kind: "peal" }];
}

export function chimesBetween(from: number, to: number): Chime[] {
  const chimes: Chime[] = [];
  for (let start = Math.floor(from / HOUR_MS) * HOUR_MS; start <= to; start += HOUR_MS) {
    for (const chime of chimesOfHour(start)) if (chime.at > from && chime.at <= to) chimes.push(chime);
  }
  return chimes;
}

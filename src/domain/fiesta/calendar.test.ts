import { describe, expect, it } from "vitest";
import {
  FIESTA,
  chooseFiesta,
  coriaDay,
  coriaMidnight,
  currentFiesta,
  eventsAt,
  fiestaMoment,
  isFiesta,
  nextFiestaChange,
  parseFiestaChoice,
} from "./calendar.ts";

const at = (iso: string) => Date.parse(iso);

describe("coriaDay", () => {
  it("reads the date and the seconds since midnight on Coria's clock", () => {
    expect(coriaDay(at("2026-06-23T20:00:00.500Z"))).toEqual({
      year: 2026,
      month: 6,
      day: 23,
      seconds: 79_200.5,
    });
    expect(coriaDay(at("2026-12-31T23:30:00Z"))).toEqual({ year: 2027, month: 1, day: 1, seconds: 1800 });
  });

  it("keeps the fraction of a second before 1970", () => {
    expect(coriaDay(-500).seconds % 1).toBeCloseTo(0.5);
  });
});

describe("coriaMidnight", () => {
  it("finds midnight in Coria in summer and in winter", () => {
    expect(coriaMidnight(2026, 6, 23)).toBe(at("2026-06-22T22:00:00Z"));
    expect(coriaMidnight(2026, 12, 16)).toBe(at("2026-12-15T23:00:00Z"));
  });
});

describe("isFiesta", () => {
  it("is on from the 23rd to the 29th of June in Coria", () => {
    expect(isFiesta(at("2026-06-22T21:59:59Z"))).toBe(false);
    expect(isFiesta(at("2026-06-22T22:00:00Z"))).toBe(true);
    expect(isFiesta(at("2026-06-29T21:59:59Z"))).toBe(true);
    expect(isFiesta(at("2026-06-29T22:00:00Z"))).toBe(false);
    expect(isFiesta(at("2026-07-25T10:00:00Z"))).toBe(false);
  });
});

describe("nextFiestaChange", () => {
  it("points to the start, the end or next year's start", () => {
    expect(nextFiestaChange(at("2026-03-01T10:00:00Z"))).toBe(at("2026-06-22T22:00:00Z"));
    expect(nextFiestaChange(at("2026-06-25T10:00:00Z"))).toBe(at("2026-06-29T22:00:00Z"));
    expect(nextFiestaChange(at("2026-12-16T10:00:00Z"))).toBe(at("2027-06-22T22:00:00Z"));
  });
});

describe("fiesta choice", () => {
  const winter = at("2026-12-16T10:00:00Z");

  it("follows the dates until someone chooses", () => {
    expect(currentFiesta(winter, null)).toBe(false);
    expect(currentFiesta(at("2026-06-24T10:00:00Z"), null)).toBe(true);
  });

  it("keeps a choice until the next change of dates", () => {
    const choice = chooseFiesta(true, winter);
    expect(choice.until).toBe(at("2027-06-22T22:00:00Z"));
    expect(currentFiesta(winter, choice)).toBe(true);
    expect(currentFiesta(at("2027-06-30T10:00:00Z"), choice)).toBe(false);
  });

  it("reads a stored choice and refuses anything else", () => {
    expect(parseFiestaChoice(JSON.stringify({ on: true, until: 5 }))).toEqual({ on: true, until: 5 });
    expect(parseFiestaChoice(null)).toBeNull();
    expect(parseFiestaChoice("{")).toBeNull();
    expect(parseFiestaChoice("3")).toBeNull();
    expect(parseFiestaChoice("null")).toBeNull();
    expect(parseFiestaChoice(JSON.stringify({ on: "yes", until: 5 }))).toBeNull();
    expect(parseFiestaChoice(JSON.stringify({ on: true, until: "soon" }))).toBeNull();
    expect(parseFiestaChoice(JSON.stringify({ on: true, until: null }))).toBeNull();
  });
});

describe("fiestaMoment", () => {
  it("keeps the real day during the fiesta and shows the 24th the rest of the year", () => {
    expect(fiestaMoment(at("2026-06-26T11:30:00Z"))).toEqual({ day: 26, seconds: 48_600 });
    expect(fiestaMoment(at("2026-12-16T12:30:00Z"))).toEqual({ day: FIESTA.shownDay, seconds: 48_600 });
  });
});

describe("eventsAt", () => {
  const hour = (day: number, h: number) => eventsAt({ day, seconds: h * 3600 });

  it("runs the bull at 3:30 and 13:30 from the 24th to the 28th, for a minute and a half", () => {
    expect(eventsAt({ day: 24, seconds: 3.5 * 3600 + 30 }).run).toBe(30);
    expect(eventsAt({ day: 28, seconds: 13.5 * 3600 + 89 }).run).toBe(89);
    expect(eventsAt({ day: 28, seconds: 13.5 * 3600 + 90 }).run).toBeNull();
    expect(hour(23, 13.5).run).toBeNull();
    expect(hour(29, 3.5).run).toBeNull();
    expect(hour(25, 12).run).toBeNull();
  });

  it("lets the bull loose from 4:30 to 6:00 and from the end of the midday run to 14:30", () => {
    expect(hour(25, 4.5).loose).toBe(0);
    expect(hour(25, 5.99).loose).toBeCloseTo(5364);
    expect(hour(25, 6).loose).toBeNull();
    expect(eventsAt({ day: 25, seconds: 13.5 * 3600 + 100 }).loose).toBe(10);
    expect(hour(25, 14.5).loose).toBeNull();
    expect(hour(23, 5).loose).toBeNull();
  });

  it("burns the Capazo on the 23rd at 22:00 for half an hour", () => {
    expect(hour(23, 22.25).capazo).toBe(900);
    expect(hour(23, 22.5).capazo).toBeNull();
    expect(hour(23, 21.9).capazo).toBeNull();
    expect(hour(24, 22.25).capazo).toBeNull();
  });
});

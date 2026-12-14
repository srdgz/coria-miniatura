import { describe, expect, it } from "vitest";
import type { Traveller } from "./inhabitants.ts";
import { residentAfter, sameResident, storkResidents, travellerResidents } from "./residents.ts";
import { settleStorks } from "./storks.ts";

const traveller: Traveller = {
  path: {
    points: [
      [0, 0, 0],
      [10, 0, 0],
    ],
    distances: [0, 10],
    length: 10,
    streets: [1],
  },
  speed: 1.25,
  offset: 0,
  seed: 42,
  destination: "cathedral",
};

describe("residents", () => {
  it("describe travellers with their pace, destination and distance so far", () => {
    const [walker] = travellerResidents("walker", [traveller]);
    expect(walker).toMatchObject({ kind: "walker", index: 0, seed: 42, place: "cathedral", speed: 1.25 });
    expect(walker?.distance(8)).toBeCloseTo(10);
  });

  it("describe storks by the landmark they nest on", () => {
    const storks = settleStorks([
      [0, 300, 0],
      [10, 290, 0],
    ]);
    const residents = storkResidents(storks, ["cathedral", "castle"]);
    expect(residents.map((resident) => resident.place).slice(0, 2)).toEqual(["cathedral", "castle"]);
    expect(residents[0]?.distance(0)).toBe(0);
    expect(residents[0]?.speed).toBeGreaterThan(5);
  });

  it("pick someone other than the current resident", () => {
    const residents = travellerResidents("walker", [traveller, traveller, traveller]);
    expect(residentAfter([], null, 0.5)).toBeNull();
    expect(residentAfter(residents, null, 0)?.index).toBe(0);
    expect(residentAfter(residents, { kind: "walker", index: 0 }, 0)?.index).toBe(1);
    expect(residentAfter(residents, { kind: "walker", index: 0 }, 0.999)?.index).toBe(2);
    expect(residentAfter(residents.slice(0, 1), { kind: "walker", index: 0 }, 0.5)?.index).toBe(0);
  });

  it("compare references", () => {
    expect(sameResident({ kind: "walker", index: 1 }, { kind: "walker", index: 1 })).toBe(true);
    expect(sameResident({ kind: "walker", index: 1 }, { kind: "driver", index: 1 })).toBe(false);
    expect(sameResident(null, { kind: "walker", index: 1 })).toBe(false);
  });
});

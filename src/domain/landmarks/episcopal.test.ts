import { describe, expect, it } from "vitest";
import type { Ring, Vec2 } from "../geo/polygon.ts";
import {
  EPISCOPAL_JAIL,
  SEMINARY,
  episcopalJailModel,
  seminaryCloister,
  seminaryModel,
} from "./episcopal.ts";
import type { Site } from "./shapes.ts";

const square = (center: Vec2, half: number): Ring => [
  [center[0] - half, center[1] - half],
  [center[0] + half, center[1] - half],
  [center[0] + half, center[1] + half],
  [center[0] - half, center[1] + half],
];

const site = (footprint: Ring): Site => ({ ground: () => 200, footprint: () => footprint, line: () => [] });

describe("seminaryModel", () => {
  const model = seminaryModel(site(square([70, 97], 25)));

  it("raises a whitewashed college round a cloister, with a taller chapel on its front", () => {
    const [college, chapel] = model.solids;
    expect(college?.wall).toBe("plaster");
    expect(college?.windows).toBe(true);
    expect(college?.holes).toHaveLength(1);
    expect(college?.eave).toBe(200 + SEMINARY.eave);
    expect(chapel?.eave).toBe(200 + SEMINARY.chapel.eave);
  });

  it("crowns the chapel with a bell gable of three arches between two pinnacles, and a nest on top", () => {
    const gable = model.profiles[0];
    expect(gable?.holes).toHaveLength(3);
    expect(Math.max(...(gable?.outline ?? []).map(([, y]) => y))).toBe(
      200 + SEMINARY.chapel.eave + SEMINARY.belfry.rise,
    );
    expect(model.solids.slice(2)).toHaveLength(2);
    expect(model.nests).toHaveLength(1);
  });

  it("puts a granite doorway, its door and the bishop's arms on the street", () => {
    expect(model.profiles.slice(1).map((profile) => profile.tone)).toEqual(["ashlar", "opening", "ashlar"]);
  });

  it("leaves the cloister out when it would not fit inside the footprint", () => {
    expect(seminaryCloister(square([0, 0], 5))).toEqual([]);
  });
});

describe("episcopalJailModel", () => {
  const model = episcopalJailModel(site(square([76, 51], 14)));

  it("is a whitewashed house with an arched granite doorway and the arms of 1760 above it", () => {
    expect(model.solids).toHaveLength(1);
    expect(model.solids[0]?.eave).toBe(200 + EPISCOPAL_JAIL.eave);
    const [portal, door, arms] = model.profiles;
    expect(portal?.holes).toHaveLength(1);
    expect(door?.tone).toBe("opening");
    expect(Math.min(...(arms?.outline ?? []).map(([, y]) => y))).toBe(200 + EPISCOPAL_JAIL.arms.from);
  });
});

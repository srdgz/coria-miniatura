import { describe, expect, it } from "vitest";
import { measurePath } from "../../domain/life/route.ts";
import type { Vehicle } from "../../domain/life/traffic.ts";
import { createMotion } from "./motion.ts";

const car: Vehicle = {
  path: measurePath(
    [
      [0, 0, 0],
      [100, 0, 0],
    ],
    [1],
  ),
  speed: 5,
  offset: 10,
  seed: 1,
  length: 4,
  lights: [],
  zebras: [],
};

describe("createMotion", () => {
  it("prepares the traffic in short turns and leaves it where it would be anyway", () => {
    const prepared = createMotion([], [car], [], []);
    let turns = 1;
    while (!prepared.prepare(30)) turns += 1;
    expect(turns).toBeGreaterThan(1);
    expect(prepared.prepare(30)).toBe(true);
    expect(prepared.vehiclesAt(30)).toEqual(createMotion([], [car], [], []).vehiclesAt(30));
  });
});

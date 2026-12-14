import { describe, expect, it } from "vitest";
import { RESOLUTION_STEPS, framesPerSecond, lowerResolution } from "./quality.ts";

describe("lowerResolution", () => {
  it("steps down from 2 to 1.5 to 1, and then has nothing lower", () => {
    expect(lowerResolution(2)).toBe(1.5);
    expect(lowerResolution(1.5)).toBe(1);
    expect(lowerResolution(1)).toBeNull();
  });

  it("starts from the first step below a device ratio that is not on the ladder", () => {
    expect(lowerResolution(1.75)).toBe(1.5);
    expect(lowerResolution(1.25)).toBe(1);
    expect(lowerResolution(0.75)).toBeNull();
  });

  it("goes from sharpest to softest", () => {
    expect([...RESOLUTION_STEPS].sort((a, b) => b - a)).toEqual([...RESOLUTION_STEPS]);
  });
});

describe("framesPerSecond", () => {
  it("counts frames over the time they took", () => {
    expect(framesPerSecond(30, 500)).toBe(60);
    expect(framesPerSecond(7, 250)).toBe(28);
  });

  it("gives zero when no time has passed", () => {
    expect(framesPerSecond(3, 0)).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { approach } from "./approach.ts";

describe("approach", () => {
  it("moves towards the target at a steady pace without overshooting", () => {
    expect(approach(0, 1, 0.25, 1)).toBeCloseTo(0.25, 6);
    expect(approach(0.9, 1, 0.25, 1)).toBe(1);
    expect(approach(1, 0, 0.5, 1)).toBeCloseTo(0.5, 6);
    expect(approach(0.1, 0, 0.5, 1)).toBe(0);
  });

  it("jumps straight to the target when there is no time to fade", () => {
    expect(approach(0, 1, 0.01, 0)).toBe(1);
  });
});

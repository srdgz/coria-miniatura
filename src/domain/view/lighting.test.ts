import { describe, expect, it } from "vitest";
import { initialLighting, parseLighting } from "./lighting.ts";

describe("parseLighting", () => {
  it("accepts day and night only", () => {
    expect(parseLighting("day")).toBe("day");
    expect(parseLighting("night")).toBe("night");
    expect(parseLighting("dusk")).toBeNull();
    expect(parseLighting(null)).toBeNull();
    expect(parseLighting(undefined)).toBeNull();
  });
});

describe("initialLighting", () => {
  it("keeps the visitor's last choice", () => {
    expect(initialLighting("night", false)).toBe("night");
    expect(initialLighting("day", true)).toBe("day");
  });

  it("otherwise follows the system colour scheme", () => {
    expect(initialLighting(null, true)).toBe("night");
    expect(initialLighting("noon", false)).toBe("day");
  });
});

import { describe, expect, it } from "vitest";
import { coriaTime, fill, formatDistance, formatSpeed } from "./format.ts";

describe("format", () => {
  it("fills named gaps and leaves unknown ones", () => {
    expect(fill("{a} y {b}", { a: 1 })).toBe("1 y {b}");
  });

  it("tells the time in Coria whatever the visitor's zone", () => {
    expect(coriaTime(Date.parse("2026-06-21T10:00:00Z"), "es")).toBe("12:00");
    expect(coriaTime(Date.parse("2026-12-21T22:05:00Z"), "en")).toBe("23:05");
  });

  it("rounds short walks to ten metres and long ones to tenths of a kilometre", () => {
    expect(formatDistance(234, "es")).toBe("230 m");
    expect(formatDistance(3456, "en")).toBe("3.5 km");
    expect(formatSpeed(1.25, "pt")).toBe("4,5 km/h");
  });
});

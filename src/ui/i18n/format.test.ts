import { describe, expect, it } from "vitest";
import { coriaTime, fill } from "./format.ts";

describe("format", () => {
  it("fills named gaps and leaves unknown ones", () => {
    expect(fill("{a} y {b}", { a: 1 })).toBe("1 y {b}");
  });

  it("tells the time in Coria whatever the visitor's zone", () => {
    expect(coriaTime(Date.parse("2026-06-21T10:00:00Z"), "es")).toBe("12:00");
    expect(coriaTime(Date.parse("2026-12-21T22:05:00Z"), "en")).toBe("23:05");
  });
});

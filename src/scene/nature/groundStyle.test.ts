import { describe, expect, it } from "vitest";
import type { Street } from "../../domain/city/schema.ts";
import { groundStreets } from "./groundStyle.ts";

const line = [
  [0, 0],
  [10, 0],
] as const;

describe("groundStreets", () => {
  it("paints roads and paths on the ground and leaves bridges to the model", () => {
    const streets: Street[] = [
      { id: 1, name: "Calle de las Monjas", kind: "residential", line, width: 6 },
      { id: 2, kind: "footway", line, width: 2 },
      { id: 3, name: "Puente Medieval", kind: "pedestrian", line, width: 5, bridge: true },
    ];
    expect(groundStreets(streets)).toEqual([
      { line, width: 6, path: false },
      { line, width: 2, path: true },
    ]);
  });
});

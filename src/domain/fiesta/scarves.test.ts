import { describe, expect, it } from "vitest";
import type { Building, Street } from "../city/schema.ts";
import type { Ring } from "../geo/polygon.ts";
import { SCARVES, balconies, scarfStrings, scarvesOn } from "./scarves.ts";

const walled: Ring = [
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
];
const street = (id: number, line: Street["line"], kind: Street["kind"] = "living"): Street => ({
  id,
  kind,
  line,
  width: 4,
});
const inside = street(1, [
  [10, 50],
  [30, 50],
  [30, 70],
]);
const outside = street(2, [
  [150, 50],
  [190, 50],
]);
const avenue = street(SCARVES.extraStreets[0] as number, [
  [150, 10],
  [160, 10],
]);
const road = street(
  3,
  [
    [20, 20],
    [60, 20],
  ],
  "primary",
);

describe("scarfStrings", () => {
  it("ties a string across every street inside the walls, every few metres", () => {
    const strings = scarfStrings([inside], walled);
    expect(strings.map(({ at }) => at)).toEqual([
      [14.5, 50],
      [23.5, 50],
      [30, 52.5],
      [30, 61.5],
    ]);
    expect(strings[0]?.across).toEqual([-0, 1]);
    expect(strings[0]?.span).toBe(4 + SCARVES.reachM * 2);
  });

  it("also dresses the avenida Sierra de Gata, but no other street outside the walls or main road", () => {
    expect(scarfStrings([outside, road], walled)).toEqual([]);
    expect(scarfStrings([avenue], walled)).toHaveLength(1);
  });
});

describe("scarvesOn", () => {
  it("hangs the scarves evenly along the string, centred on the street", () => {
    expect(scarvesOn({ at: [0, 0], across: [1, 0], span: 3.3 }, 1.1)).toEqual([
      [-1.1, 0],
      [0, 0],
      [1.1, 0],
    ]);
    expect(scarvesOn({ at: [5, 5], across: [0, 1], span: 0.4 }, 1.1)).toEqual([[5, 5]]);
  });
});

describe("balconies", () => {
  const house = (id: number, zone: Building["zone"], footprint: Building["footprint"]): Building => ({
    id,
    footprint,
    holes: [],
    base: 0,
    height: 8,
    roof: "gabled",
    zone,
  });
  const square: Building["footprint"] = [
    [10, 53],
    [30, 53],
    [30, 60],
    [10, 60],
  ];

  it("hangs a scarf from some walls that face a dressed street", () => {
    const hung = balconies([house(4, "intramuros", square)], [inside], walled);
    expect(hung).toEqual([{ at: [20, 53 - SCARVES.balcony.outM], heading: Math.PI }]);
  });

  it("works whichever way round the walls were drawn", () => {
    const hung = balconies([house(2, "intramuros", [...square].reverse())], [inside], walled);
    expect(hung[0]?.at).toEqual([20, 53 - SCARVES.balcony.outM]);
    expect(Math.abs(hung[0]?.heading ?? 0)).toBeCloseTo(Math.PI);
  });

  it("skips houses outside the walls, short walls and walls with no street in front", () => {
    expect(balconies([house(4, "extramuros", square)], [inside], walled)).toEqual([]);
    const tiny = house(4, "intramuros", [
      [10, 53],
      [12, 53],
      [12, 55],
      [10, 55],
    ]);
    expect(balconies([tiny], [inside], walled)).toEqual([]);
    expect(balconies([house(4, "intramuros", square)], [], walled)).toEqual([]);
  });
});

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
  const block = (id: number, x0: number, z0: number, x1: number, z1: number): Building => ({
    id,
    footprint: [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    holes: [],
    base: 0,
    height: 8,
    roof: "gabled",
    zone: "intramuros",
  });
  const lane = street(1, [
    [10, 50],
    [40, 50],
  ]);
  const north = block(10, 0, 44, 60, 47);
  const south = block(11, 0, 52, 30, 56);

  it("ties a string from facade to facade, every few metres, only where there are houses on both sides", () => {
    const strings = scarfStrings([lane], [north, south], [], walled);
    expect(strings.map(({ at }) => at)).toEqual([
      [16, 49.5],
      [28, 49.5],
    ]);
    expect(strings[0]?.across).toEqual([-0, 1]);
    expect(strings[0]?.span).toBeCloseTo(5);
  });

  it("leaves bare the squares and the open ground, and walls too far apart", () => {
    const plaza = {
      id: 7,
      name: "Plaza",
      ring: [
        [20, 40],
        [40, 40],
        [40, 60],
        [20, 60],
      ] as Ring,
    };
    expect(scarfStrings([lane], [north, south], [plaza], walled).map(({ at }) => at)).toEqual([[16, 49.5]]);
    expect(scarfStrings([lane], [north], [], walled)).toEqual([]);
    const wide = block(12, 0, 58, 60, 60);
    expect(scarfStrings([lane], [north, wide], [], walled)).toEqual([]);
    const far = block(13, 200, 200, 210, 210);
    expect(scarfStrings([lane], [north, far], [], walled)).toEqual([]);
  });

  it("ignores a wall the string would start inside", () => {
    const hugging = block(14, 0, 49.8, 60, 52);
    expect(scarfStrings([lane], [north, hugging], [], walled)).toEqual([]);
  });

  it("also dresses the avenida Sierra de Gata, but no other street outside the walls or main road", () => {
    const houses = [block(15, 100, 0, 220, 7), block(16, 100, 13, 220, 20), block(17, 0, 14, 80, 17)];
    expect(scarfStrings([outside, road], houses, [], walled)).toEqual([]);
    expect(scarfStrings([avenue], houses, [], walled)).toHaveLength(1);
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

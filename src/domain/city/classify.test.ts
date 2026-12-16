import { describe, expect, it } from "vitest";
import {
  LEVEL_HEIGHT_M,
  ROOF_ALLOWANCE_M,
  WALL_HEIGHT_M,
  allowsVehicles,
  buildingHeight,
  greenKind,
  isCityWall,
  isRiver,
  isSquare,
  isWorship,
  isWater,
  roofShape,
  streetKind,
  streetWidth,
  wallHeight,
} from "./classify.ts";

describe("streets", () => {
  it("groups OSM highways into the kinds the model draws", () => {
    expect(streetKind({ highway: "living_street" })).toBe("living");
    expect(streetKind({ highway: "tertiary" })).toBe("secondary");
    expect(streetKind({ highway: "steps" })).toBe("steps");
  });

  it("ignores areas, unknown highways and other features", () => {
    expect(streetKind({ highway: "pedestrian", area: "yes" })).toBeNull();
    expect(streetKind({ highway: "construction" })).toBeNull();
    expect(streetKind({ building: "yes" })).toBeNull();
  });

  it("uses the tagged width when there is one", () => {
    expect(streetWidth("residential")).toBe(6);
    expect(streetWidth("residential", { width: "4.5" })).toBe(4.5);
    expect(streetWidth("residential", { width: "ancho" })).toBe(6);
  });

  it("keeps cars out of pedestrian streets", () => {
    expect(allowsVehicles("primary")).toBe(true);
    expect(allowsVehicles("pedestrian")).toBe(false);
    expect(allowsVehicles("living")).toBe(false);
  });
});

describe("buildingHeight", () => {
  const base = { tags: {}, area: 80, zone: "intramuros" as const, id: 123456 };

  it("respects height and building:levels from OSM", () => {
    expect(buildingHeight({ ...base, tags: { height: "21,5" } })).toBe(21.5);
    expect(buildingHeight({ ...base, tags: { "building:levels": "2" } })).toBe(
      2 * LEVEL_HEIGHT_M + ROOF_ALLOWANCE_M,
    );
  });

  it("raises the cathedral, churches and chapels above the houses when OSM gives no height", () => {
    expect(buildingHeight({ ...base, tags: { building: "cathedral" } })).toBe(20);
    expect(buildingHeight({ ...base, tags: { building: "church" } })).toBe(14);
    expect(buildingHeight({ ...base, tags: { building: "chapel" } })).toBe(8);
    expect(buildingHeight({ ...base, tags: { building: "cathedral", height: "30" } })).toBe(30);
  });

  it("is deterministic for the same building", () => {
    expect(buildingHeight(base)).toBe(buildingHeight(base));
  });

  it("stays within two to three floors inside the walls and one to four outside", () => {
    const floors = (height: number) => Math.round((height - ROOF_ALLOWANCE_M) / LEVEL_HEIGHT_M);
    for (let id = 1; id < 400; id += 7) {
      for (const size of [20, 80, 300]) {
        const inside = floors(buildingHeight({ tags: {}, area: size, zone: "intramuros", id }));
        const outside = floors(buildingHeight({ tags: {}, area: size, zone: "extramuros", id }));
        expect(inside).toBeGreaterThanOrEqual(2);
        expect(inside).toBeLessThanOrEqual(3);
        expect(outside).toBeGreaterThanOrEqual(1);
        expect(outside).toBeLessThanOrEqual(4);
      }
    }
  });

  it("gives bigger footprints more floors on average", () => {
    const average = (size: number) => {
      let total = 0;
      for (let id = 1; id <= 200; id += 1)
        total += buildingHeight({ tags: {}, area: size, zone: "extramuros", id });
      return total / 200;
    };
    expect(average(300)).toBeGreaterThan(average(20));
  });
});

describe("roofShape", () => {
  const long = [
    [0, 0],
    [20, 0],
    [20, 6],
    [0, 6],
  ] as const;
  const square = [
    [0, 0],
    [8, 0],
    [8, 8],
    [0, 8],
  ] as const;

  it("follows roof:shape from OSM", () => {
    expect(roofShape({ "roof:shape": "flat" }, long, 1)).toBe("flat");
    expect(roofShape({ "roof:shape": "side_hipped" }, square, 1)).toBe("side-hipped");
    expect(roofShape({ "roof:shape": "dome" }, long, 1)).not.toBe("flat");
  });

  it("uses a hipped roof on square plans", () => {
    expect(roofShape({}, square, 1)).toBe("hipped");
  });

  it("spreads long plans among two, three and four slopes, the same way every time", () => {
    const shapes = Array.from({ length: 200 }, (_, id) => roofShape({}, long, id));
    const count = (shape: string) => shapes.filter((item) => item === shape).length;
    expect(count("gabled")).toBeGreaterThan(60);
    expect(count("side-hipped")).toBeGreaterThan(30);
    expect(count("hipped")).toBeGreaterThan(30);
    expect(shapes).toEqual(Array.from({ length: 200 }, (_, id) => roofShape({}, long, id)));
  });

  it("falls back to a flat roof for a degenerate plan", () => {
    expect(
      roofShape(
        {},
        [
          [0, 0],
          [5, 0],
          [10, 0],
        ],
        1,
      ),
    ).toBe("flat");
  });
});

describe("isSquare", () => {
  it("recognises named pedestrian squares drawn as areas", () => {
    expect(isSquare({ highway: "pedestrian", area: "yes", name: "Plaza de España" })).toBe(true);
    expect(isSquare({ highway: "pedestrian", area: "yes" })).toBe(false);
    expect(isSquare({ highway: "pedestrian", name: "Rúa" })).toBe(false);
    expect(isSquare({ highway: "living_street", area: "yes", name: "Patio" })).toBe(false);
  });
});

describe("isWorship", () => {
  it("recognises places of worship by their use or by their building", () => {
    expect(isWorship({ amenity: "place_of_worship" })).toBe(true);
    expect(isWorship({ building: "chapel" })).toBe(true);
    expect(isWorship({ building: "house" })).toBe(false);
    expect(isWorship({})).toBe(false);
  });
});

describe("nature and walls", () => {
  it("classifies green areas from landuse and natural", () => {
    expect(greenKind({ landuse: "grass" })).toBe("grass");
    expect(greenKind({ natural: "scrub" })).toBe("scrub");
    expect(greenKind({ landuse: "residential" })).toBeNull();
  });

  it("recognises water, the river and the city wall", () => {
    expect(isWater({ natural: "water" })).toBe(true);
    expect(isWater({ natural: "wood" })).toBe(false);
    expect(isRiver({ waterway: "river" })).toBe(true);
    expect(isRiver({ waterway: "stream" })).toBe(false);
    expect(isCityWall({ barrier: "city_wall" })).toBe(true);
    expect(isCityWall({ barrier: "fence" })).toBe(false);
  });

  it("uses the tagged wall height or the default one", () => {
    expect(wallHeight({ height: "12" })).toBe(12);
    expect(wallHeight({})).toBe(WALL_HEIGHT_M);
  });
});

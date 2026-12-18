import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cropCity } from "../city/crop.ts";
import { cityDataSchema } from "../city/schema.ts";
import { MODEL_DISC } from "../model/area.ts";
import { WALKERS, populate, travellerAt } from "./inhabitants.ts";
import { buildNetwork, type Walkway } from "./network.ts";
import { sampleAt } from "./route.ts";
import {
  SIGNAL_CYCLE,
  WALK_PHASE_S,
  entryStops,
  lightAt,
  placeOn,
  placeSignals,
  travelledAt,
  waitAt,
} from "./signals.ts";
import { DRIVING_PART_M, driveways } from "./ways.ts";

const flat = () => 0;
const { period, green, amber } = SIGNAL_CYCLE;

describe("lightAt and waitAt", () => {
  it("turn green, amber and red in turn, and say how long until green", () => {
    expect(lightAt(0, 0)).toBe("green");
    expect(lightAt(0, green + 1)).toBe("amber");
    expect(lightAt(0, green + amber + 1)).toBe("red");
    expect(lightAt(0, period + 1)).toBe("green");
    expect(lightAt(period / 2, amber)).toBe("red");
    expect(lightAt(0, -1)).toBe("red");
    expect(waitAt(0, 5)).toBe(0);
    expect(waitAt(0, green + amber + 1)).toBeCloseTo(period - green - amber - 1);
    expect(waitAt(0, green)).toBeCloseTo(period - green);
  });
});

const crossing: Walkway[] = [
  {
    id: 1,
    kind: "primary",
    line: [
      [0, -40],
      [0, 0],
      [0, 40],
    ],
  },
  {
    id: 2,
    kind: "residential",
    line: [
      [-40, 0],
      [0, 0],
      [40, 0],
    ],
  },
];

describe("placeSignals", () => {
  const network = buildNetwork(crossing, flat);

  it("puts each light on the nearest street and gives crossing streets opposite phases", () => {
    const [northSouth, eastWest] = placeSignals(network, [
      [1, -10],
      [-10, 1],
    ]);
    expect(network.links[northSouth?.link ?? -1]?.street).toBe(1);
    expect(network.links[eastWest?.link ?? -1]?.street).toBe(2);
    expect(Math.abs((northSouth?.offset ?? 0) - (eastWest?.offset ?? 0))).toBe(period / 2);
    expect(northSouth?.position).toEqual([0, 0, -12]);
  });

  it("ignores lights far from every street", () => {
    expect(placeSignals(network, [[30, 30]])).toEqual([]);
  });

  it("finds the real lights of the Avenida de Extremadura junction on the driving streets", () => {
    const data = cityDataSchema.parse(city);
    const { streets } = cropCity(data, MODEL_DISC);
    const drive = buildNetwork(driveways(streets, data.walledArea), flat, DRIVING_PART_M);
    expect(placeSignals(drive, data.signals).length).toBeGreaterThanOrEqual(4);
  });
});

describe("placeOn", () => {
  const network = buildNetwork(crossing, flat);

  it("finds the nearest point of a street and how far along it lies", () => {
    const place = placeOn(network, [1, -20]);
    expect(network.links[place?.link ?? -1]?.street).toBe(1);
    expect(place?.position).toEqual([0, 0, -20]);
    expect(place?.heading).toBeCloseTo(0);
  });

  it("finds nothing far from every street", () => {
    expect(placeOn(network, [30, 30])).toBeUndefined();
  });
});

describe("entryStops", () => {
  const network = buildNetwork(crossing, flat);

  it("waits at the start of each street that has a light", () => {
    const steps = [
      { link: 1, forward: false },
      { link: 2, forward: false },
      { link: 3, forward: true },
    ];
    expect(entryStops(network, steps, new Map([[2, 5]]))).toEqual([
      { at: 40, offset: 5 },
      { at: 80, offset: 5 },
    ]);
    expect(entryStops(network, steps, new Map())).toEqual([]);
  });
});

describe("travelledAt", () => {
  const start = { time: 0, travelled: 0 };

  it("drives straight on without lights", () => {
    expect(travelledAt([], 100, 5, start, 4).travelled).toBe(20);
    expect(travelledAt([{ at: 10, offset: 0 }], 0, 5, start, 4).travelled).toBe(20);
  });

  it("goes through on green", () => {
    expect(travelledAt([{ at: 10, offset: 0 }], 100, 5, start, 4).travelled).toBe(20);
  });

  it("waits at red until green, then goes on, lap after lap", () => {
    const red = period / 2;
    const stops = [{ at: 10, offset: red }];
    expect(travelledAt(stops, 100, 5, start, 1).travelled).toBe(5);
    expect(travelledAt(stops, 100, 5, start, 10).travelled).toBe(10);
    expect(travelledAt(stops, 100, 5, start, period / 2 + 2).travelled).toBeCloseTo(20);
    const later = travelledAt(stops, 100, 5, start, period * 3);
    expect(later.travelled).toBeGreaterThan(100);
    expect(travelledAt(stops, 100, 5, later.settled, period * 3).travelled).toBeCloseTo(later.travelled);
  });
});

describe("walkers at a crossing with lights", () => {
  const network = buildNetwork(crossing, flat);
  const offsets = new Map([[1, WALK_PHASE_S]]);
  const walkers = populate(network, { ...WALKERS, count: 6 }, (steps) => entryStops(network, steps, offsets));

  it("some wait for the light on their circuit", () => {
    expect(walkers.some((walker) => walker.stops.length > 0)).toBe(true);
  });

  it("are where they were for the same moment, asked in any order", () => {
    const stopping = walkers.find((walker) => walker.stops.length > 0);
    if (stopping === undefined) throw new Error("No walker meets a light");
    const late = travellerAt(stopping, 500);
    const early = travellerAt(stopping, 20);
    expect(travellerAt(stopping, 500)).toEqual(late);
    expect(travellerAt(stopping, 20)).toEqual(early);
    expect(travellerAt(stopping, 0)).toEqual(sampleAt(stopping.path, stopping.offset));
  });
});

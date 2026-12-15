import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cropCity } from "../city/crop.ts";
import { cityDataSchema } from "../city/schema.ts";
import { MODEL_DISC } from "../model/area.ts";
import { DRIVERS, populate, travellerAt } from "./inhabitants.ts";
import { buildNetwork, type Walkway } from "./network.ts";
import { sampleAt } from "./route.ts";
import { SIGNAL_CYCLE, STOP_GAP_M, lightAt, placeSignals, stopsOn, travelledAt, waitAt } from "./signals.ts";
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

describe("stopsOn", () => {
  const network = buildNetwork(crossing, flat);
  const [signal] = placeSignals(network, [[0, -10]]);
  const link = signal?.link ?? -1;
  const length = network.links[link]?.length ?? 0;

  it("stops a little before the light, whichever way the car comes", () => {
    const along = signal?.along ?? 0;
    expect(stopsOn(network, [{ link, forward: true }], signal === undefined ? [] : [signal])).toEqual([
      { at: along - STOP_GAP_M, offset: signal?.offset },
    ]);
    const back = stopsOn(network, [{ link, forward: false }], signal === undefined ? [] : [signal]);
    expect(back[0]?.at).toBeCloseTo(length - along - STOP_GAP_M);
  });

  it("never stops before the start of the street", () => {
    const near = {
      ...(signal ?? { link, along: 0, position: [0, 0, 0] as const, heading: 0, offset: 0 }),
      along: 1,
    };
    expect(stopsOn(network, [{ link, forward: true }], [near])[0]?.at).toBe(0);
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

describe("drivers at the lights", () => {
  const data = cityDataSchema.parse(city);
  const { streets } = cropCity(data, MODEL_DISC);
  const network = buildNetwork(driveways(streets, data.walledArea), flat, DRIVING_PART_M);
  const signals = placeSignals(network, data.signals);
  const drivers = populate(network, DRIVERS, signals);

  it("some meet a light on their circuit", () => {
    expect(drivers.some((driver) => driver.stops.length > 0)).toBe(true);
  });

  it("are where they were for the same moment, asked in any order", () => {
    const stopping = drivers.find((driver) => driver.stops.length > 0);
    if (stopping === undefined) throw new Error("No driver meets a light");
    const late = travellerAt(stopping, 500);
    const early = travellerAt(stopping, 20);
    expect(travellerAt(stopping, 500)).toEqual(late);
    expect(travellerAt(stopping, 20)).toEqual(early);
    expect(travellerAt(stopping, 0)).toEqual(sampleAt(stopping.path, stopping.offset));
  });
});

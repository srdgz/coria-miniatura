import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cityDataSchema } from "../city/schema.ts";
import { distance, pointInRing } from "../geo/polygon.ts";
import { BRIDGE_STREET } from "./bridge.ts";
import { CASTLE_BUILDING } from "./castle.ts";
import { CATHEDRAL_BUILDING } from "./cathedral.ts";
import { CONVENT, CONVENT_BUILDING, cloisterHole } from "./churches.ts";
import { LANDMARKS, createSite, replacedBuildings, replacedStreets } from "./catalogue.ts";

const data = cityDataSchema.parse(city);
const site = createSite(data, () => 250);

describe("LANDMARKS", () => {
  it("lists the eight places of the spec once each, in their tour order", () => {
    expect(LANDMARKS.map(({ id }) => id)).toEqual([
      "cathedral",
      "castle",
      "walls",
      "medieval-bridge",
      "royal-jail",
      "san-pedro-square",
      "madre-de-dios-convent",
      "santiago-church",
    ]);
  });

  it("builds every place from the city data, close to its marker", () => {
    for (const landmark of LANDMARKS) {
      const model = landmark.model(site);
      const points = [
        ...model.solids.flatMap((solid) => solid.outer),
        ...model.pavings.flatMap((paving) => paving.outer),
        ...model.profiles.map((profile) => profile.origin),
      ];
      expect(points.length).toBeGreaterThan(0);
      const nearest = Math.min(...points.map((point) => distance(point, landmark.anchor)));
      expect(nearest, landmark.id).toBeLessThan(25);
    }
  });

  it("leaves out the buildings and streets that the places redraw", () => {
    expect([...replacedBuildings()]).toEqual(expect.arrayContaining([CATHEDRAL_BUILDING, CASTLE_BUILDING]));
    expect([...replacedStreets()]).toEqual([BRIDGE_STREET]);
  });

  it("finds the cloister of the convent inside its footprint", () => {
    const footprint = site.footprint(CONVENT_BUILDING);
    expect(pointInRing(CONVENT.cloister.center, footprint)).toBe(true);
    expect(cloisterHole(footprint)).toHaveLength(1);
  });
});

describe("createSite", () => {
  it("looks up footprints and street lines and refuses unknown ids", () => {
    expect(site.ground(0, 0)).toBe(250);
    expect(site.line(BRIDGE_STREET).length).toBeGreaterThan(1);
    expect(() => site.footprint(-1)).toThrow("building -1");
    expect(() => site.line(-1)).toThrow("street -1");
  });
});

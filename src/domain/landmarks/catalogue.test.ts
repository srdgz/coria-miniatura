import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cityDataSchema } from "../city/schema.ts";
import { distance, pointInRing } from "../geo/polygon.ts";
import { BRIDGE_STREET } from "./bridge.ts";
import { CASTLE_BUILDING } from "./castle.ts";
import { CATHEDRAL_BUILDING } from "./cathedral.ts";
import { CONVENT, CONVENT_BUILDING, cloisterHole } from "./churches.ts";
import {
  CATEGORIES,
  LANDMARKS,
  coordinatesOf,
  createSite,
  distanceBetween,
  directionsUrl,
  inCategory,
  isDimmed,
  landmarkById,
  landmarkNumber,
  neighbours,
  othersByDistance,
  replacedBuildings,
  replacedStreets,
} from "./catalogue.ts";
import { modelBox, modelTop } from "./shapes.ts";

const data = cityDataSchema.parse(city);
const site = createSite(data, () => 250);

describe("LANDMARKS", () => {
  it("lists the ten places of the spec once each, in their tour order", () => {
    expect(LANDMARKS.map(({ id }) => id)).toEqual([
      "cathedral",
      "castle",
      "walls",
      "medieval-bridge",
      "royal-jail",
      "san-pedro-square",
      "madre-de-dios-convent",
      "santiago-church",
      "conciliar-seminary",
      "episcopal-jail",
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

describe("tour", () => {
  it("numbers the places and walks round them in both directions", () => {
    expect(landmarkNumber("cathedral")).toBe(1);
    expect(landmarkNumber("episcopal-jail")).toBe(10);
    expect(neighbours("cathedral")).toEqual({ previous: "episcopal-jail", next: "castle" });
    expect(neighbours("episcopal-jail")).toEqual({ previous: "conciliar-seminary", next: "cathedral" });
    expect(landmarkById("walls").category).toBe("defensive");
  });

  it("files every place under a category of the legend, and dims the others when one is chosen", () => {
    for (const landmark of LANDMARKS) expect(CATEGORIES).toContain(landmark.category);
    expect(CATEGORIES.map((category) => inCategory(category).length)).toEqual([4, 2, 1, 2, 1]);
    const cathedral = landmarkById("cathedral");
    expect(isDimmed(cathedral, null)).toBe(false);
    expect(isDimmed(cathedral, "religious")).toBe(false);
    expect(isDimmed(cathedral, "civil")).toBe(true);
  });

  it("dims every place but the open one, whatever the legend says", () => {
    const cathedral = landmarkById("cathedral");
    expect(isDimmed(cathedral, "civil", "cathedral")).toBe(false);
    expect(isDimmed(cathedral, "religious", "castle")).toBe(true);
  });

  it("points the way to each place on OpenStreetMap", () => {
    expect(directionsUrl(landmarkById("cathedral"))).toMatch(
      /^https:\/\/www\.openstreetmap\.org\/\?mlat=39\.98\d{4}&mlon=-6\.53\d{4}#map=18\/39\.98\d{4}\/-6\.53\d{4}$/,
    );
  });

  it("boxes each place round its anchor, from its footing to its top", () => {
    const ground = () => 250;
    for (const landmark of LANDMARKS) {
      const box = modelBox(landmark.model(site), ground);
      const [x, z] = landmark.anchor;
      expect(box.minX).toBeLessThan(x);
      expect(box.maxX).toBeGreaterThan(x);
      expect(box.minZ).toBeLessThan(z);
      expect(box.maxZ).toBeGreaterThan(z);
      expect(box.top).toBeGreaterThanOrEqual(box.bottom);
    }
    const cathedral = modelBox(landmarkById("cathedral").model(site), ground);
    expect(cathedral.top).toBeCloseTo(290, 0);
    expect(Math.hypot(cathedral.maxX - cathedral.minX, cathedral.maxZ - cathedral.minZ)).toBeGreaterThan(58);
    const square = modelBox(landmarkById("san-pedro-square").model(site), ground);
    expect(square.bottom).toBeCloseTo(250.3, 5);
    expect(square.top).toBeCloseTo(250.3, 5);
  });

  it("reaches the top of each place, its bell tower or its paving", () => {
    expect(modelTop(landmarkById("cathedral").model(site))).toBeCloseTo(250 + 40, 0);
    expect(modelTop(landmarkById("san-pedro-square").model(site))).toBe(-Infinity);
    expect(modelTop(landmarkById("medieval-bridge").model(site))).toBeGreaterThan(250);
  });
});

describe("distances between places", () => {
  it("measures the straight line between two places, rounded to ten metres", () => {
    expect(distanceBetween("cathedral", "cathedral")).toBe(0);
    expect(distanceBetween("cathedral", "castle")).toBe(distanceBetween("castle", "cathedral"));
    expect(distanceBetween("cathedral", "castle") % 10).toBe(0);
    expect(distanceBetween("cathedral", "castle")).toBeGreaterThan(250);
    expect(distanceBetween("cathedral", "castle")).toBeLessThan(300);
  });

  it("lists the other seven places from the nearest to the farthest", () => {
    const others = othersByDistance("cathedral");
    expect(others).toHaveLength(LANDMARKS.length - 1);
    expect(others.map(({ id }) => id)).not.toContain("cathedral");
    const metres = others.map((other) => other.metres);
    expect(metres).toEqual([...metres].sort((a, b) => a - b));
  });

  it("gives each place its latitude and longitude, inside Coria", () => {
    const { lat, lon } = coordinatesOf("cathedral");
    expect(lat).toBeGreaterThan(39.97);
    expect(lat).toBeLessThan(39.99);
    expect(lon).toBeGreaterThan(-6.55);
    expect(lon).toBeLessThan(-6.52);
  });
});

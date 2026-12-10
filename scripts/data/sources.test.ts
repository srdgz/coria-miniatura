import { describe, expect, it } from "vitest";
import { MODEL_BBOX } from "../../src/domain/model/area.ts";
import { OSM_FEATURES, elevationCoverageUrl, overpassQuery } from "./sources.ts";

describe("overpassQuery", () => {
  const query = overpassQuery(MODEL_BBOX);

  it("asks for JSON with inline geometry and relation members", () => {
    expect(query.startsWith("[out:json][timeout:90];")).toBe(true);
    expect(query.endsWith(");out geom;")).toBe(true);
  });

  it("limits every feature to the model area in south, west, north, east order", () => {
    expect(query).toContain('way["barrier"="city_wall"](39.9755,-6.541,39.9855,-6.532);');
    expect(query.match(/\(39\.9755,-6\.541,39\.9855,-6\.532\);/g)).toHaveLength(OSM_FEATURES.length);
  });

  it("accepts a custom timeout", () => {
    expect(overpassQuery(MODEL_BBOX, 30)).toContain("[timeout:30];");
  });
});

describe("elevationCoverageUrl", () => {
  const url = new URL(elevationCoverageUrl(MODEL_BBOX));

  it("requests the 5 m terrain model as GeoTIFF from the IGN service", () => {
    expect(url.origin + url.pathname).toBe("https://servicios.idee.es/wcs-inspire/mdt");
    expect(url.searchParams.get("COVERAGEID")).toBe("Elevacion4258_5");
    expect(url.searchParams.get("FORMAT")).toBe("image/tiff");
  });

  it("subsets latitude and longitude to the model area", () => {
    expect(url.searchParams.getAll("SUBSET")).toEqual(["Lat(39.9755,39.9855)", "Long(-6.541,-6.532)"]);
  });
});

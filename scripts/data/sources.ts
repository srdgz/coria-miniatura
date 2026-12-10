import type { Bbox } from "../../src/domain/geo/projection.ts";

export const OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";
export const IGN_WCS_ENDPOINT = "https://servicios.idee.es/wcs-inspire/mdt";
export const IGN_COVERAGE = "Elevacion4258_5";

const OSM_FEATURES = [
  'way["building"]',
  'relation["building"]',
  'way["barrier"="city_wall"]',
  'way["highway"]',
  'way["waterway"]',
  'way["natural"="water"]',
  'way["landuse"]',
  'way["natural"~"tree_row|wood|scrub|grassland"]',
  'node["natural"="tree"]',
  'nwr["historic"]',
  'nwr["amenity"="place_of_worship"]',
  'nwr["tourism"]',
] as const;

function overpassBbox(bbox: Bbox): string {
  return [bbox.south, bbox.west, bbox.north, bbox.east].join(",");
}

export function overpassQuery(bbox: Bbox, timeoutSeconds = 90): string {
  const area = overpassBbox(bbox);
  const features = OSM_FEATURES.map((feature) => `${feature}(${area});`).join("");
  return `[out:json][timeout:${String(timeoutSeconds)}];(${features});out tags geom;`;
}

export function elevationCoverageUrl(bbox: Bbox): string {
  const params = new URLSearchParams({
    SERVICE: "WCS",
    REQUEST: "GetCoverage",
    VERSION: "2.0.1",
    COVERAGEID: IGN_COVERAGE,
    FORMAT: "image/tiff",
  });
  params.append("SUBSET", `Lat(${String(bbox.south)},${String(bbox.north)})`);
  params.append("SUBSET", `Long(${String(bbox.west)},${String(bbox.east)})`);
  return `${IGN_WCS_ENDPOINT}?${params.toString()}`;
}

export type LatLon = { readonly lat: number; readonly lon: number };

export type Point = { readonly x: number; readonly z: number };

export type Bbox = {
  readonly south: number;
  readonly west: number;
  readonly north: number;
  readonly east: number;
};

export type Projection = {
  readonly origin: LatLon;
  toLocal(position: LatLon): Point;
  toGeo(point: Point): LatLon;
};

const EARTH_RADIUS_M = 6_371_008.8;
const DEG_TO_RAD = Math.PI / 180;

export function createProjection(origin: LatLon): Projection {
  const metresPerDegreeLat = EARTH_RADIUS_M * DEG_TO_RAD;
  const metresPerDegreeLon = metresPerDegreeLat * Math.cos(origin.lat * DEG_TO_RAD);

  return {
    origin,
    toLocal: ({ lat, lon }) => ({
      x: (lon - origin.lon) * metresPerDegreeLon,
      z: -(lat - origin.lat) * metresPerDegreeLat,
    }),
    toGeo: ({ x, z }) => ({
      lat: origin.lat - z / metresPerDegreeLat,
      lon: origin.lon + x / metresPerDegreeLon,
    }),
  };
}

export function bboxCenter(bbox: Bbox): LatLon {
  return { lat: (bbox.south + bbox.north) / 2, lon: (bbox.west + bbox.east) / 2 };
}

export type Rect = {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
};

export function projectBbox(bbox: Bbox, projection: Projection): Rect {
  const northWest = projection.toLocal({ lat: bbox.north, lon: bbox.west });
  const southEast = projection.toLocal({ lat: bbox.south, lon: bbox.east });
  return { minX: northWest.x, maxX: southEast.x, minZ: northWest.z, maxZ: southEast.z };
}

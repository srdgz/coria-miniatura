export type Vec3 = readonly [x: number, y: number, z: number];

export type Framing = {
  readonly position: Vec3;
  readonly target: Vec3;
};

export type OverviewInput = {
  readonly width: number;
  readonly depth: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly centerY?: number;
  readonly bottom?: number;
  readonly top?: number;
  readonly fovDeg: number;
  readonly aspect: number;
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
  readonly margin: number;
};

type View = {
  readonly back: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly tanH: number;
  readonly tanV: number;
};

const DEG_TO_RAD = Math.PI / 180;

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a: Vec3, b: Vec3, scale: number): Vec3 => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];

function viewOf(input: OverviewInput): View {
  const elevation = input.elevationDeg * DEG_TO_RAD;
  const azimuth = input.azimuthDeg * DEG_TO_RAD;
  const tanV = Math.tan((input.fovDeg / 2) * DEG_TO_RAD);
  const back: Vec3 = [
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth),
  ];
  const right: Vec3 = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  const up: Vec3 = [
    -Math.sin(elevation) * Math.sin(azimuth),
    Math.cos(elevation),
    -Math.sin(elevation) * Math.cos(azimuth),
  ];
  return { back, right, up, tanV, tanH: tanV * input.aspect };
}

export function boxCorners(input: OverviewInput): Vec3[] {
  const halfWidth = input.width / 2;
  const halfDepth = input.depth / 2;
  const centerY = input.centerY ?? 0;
  const corners: Vec3[] = [];
  for (const x of [input.centerX - halfWidth, input.centerX + halfWidth]) {
    for (const z of [input.centerZ - halfDepth, input.centerZ + halfDepth]) {
      for (const y of [input.bottom ?? centerY, input.top ?? centerY]) corners.push([x, y, z]);
    }
  }
  return corners;
}

function fitDistance(corners: readonly Vec3[], target: Vec3, view: View): number {
  let distance = 0;
  for (const corner of corners) {
    const offset = minus(corner, target);
    const depth = dot(offset, view.back);
    distance = Math.max(
      distance,
      Math.abs(dot(offset, view.right)) / view.tanH + depth,
      Math.abs(dot(offset, view.up)) / view.tanV + depth,
    );
  }
  return distance;
}

export function screenSpread(corners: readonly Vec3[], framing: Framing, input: OverviewInput) {
  const view = viewOf(input);
  const distance = Math.hypot(...minus(framing.position, framing.target));
  const xs: number[] = [];
  const ys: number[] = [];
  for (const corner of corners) {
    const offset = minus(corner, framing.target);
    const depth = distance - dot(offset, view.back);
    xs.push(dot(offset, view.right) / depth / view.tanH);
    ys.push(dot(offset, view.up) / depth / view.tanV);
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function overviewFraming(input: OverviewInput): Framing {
  const view = viewOf(input);
  const corners = boxCorners(input);
  let target: Vec3 = [input.centerX, input.centerY ?? 0, input.centerZ];
  const first = fitDistance(corners, target, view);
  const spread = screenSpread(corners, { target, position: along(target, view.back, first) }, input);
  target = along(
    along(target, view.right, ((spread.minX + spread.maxX) / 2) * view.tanH * first),
    view.up,
    ((spread.minY + spread.maxY) / 2) * view.tanV * first,
  );
  const distance = fitDistance(corners, target, view) * input.margin;
  return { target, position: along(target, view.back, distance) };
}

export type PlaceInput = {
  readonly box: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly bottom: number;
    readonly top: number;
  };
  readonly fovDeg: number;
  readonly aspect: number;
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
  readonly margin: number;
  readonly minDistance: number;
  readonly covered: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
};

export type PlaceFraming = Framing & { readonly focal: readonly [x: number, y: number] };

const MAX_COVERED = 0.6;
const MAX_COVERED_HEIGHT = 0.7;

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

export function placeFraming(input: PlaceInput): PlaceFraming {
  const right = clamp(input.covered.right, MAX_COVERED);
  const left = clamp(input.covered.left, MAX_COVERED - right);
  const bottom = clamp(input.covered.bottom, MAX_COVERED);
  const top = clamp(input.covered.top, MAX_COVERED_HEIGHT - bottom);
  const tanV = Math.tan((input.fovDeg / 2) * DEG_TO_RAD);
  const visibleTanV = tanV * (1 - top - bottom);
  const { box } = input;
  const fitted = overviewFraming({
    width: box.maxX - box.minX,
    depth: box.maxZ - box.minZ,
    centerX: (box.minX + box.maxX) / 2,
    centerZ: (box.minZ + box.maxZ) / 2,
    bottom: box.bottom,
    top: box.top,
    fovDeg: (2 * Math.atan(visibleTanV)) / DEG_TO_RAD,
    aspect: (input.aspect * (1 - left - right)) / (1 - top - bottom),
    elevationDeg: input.elevationDeg,
    azimuthDeg: input.azimuthDeg,
    margin: input.margin,
  });
  const offset = minus(fitted.position, fitted.target);
  const fittedDistance = Math.hypot(...offset);
  const distance = Math.max(fittedDistance, input.minDistance);
  const position = along(fitted.target, offset, distance / fittedDistance);
  return {
    target: fitted.target,
    position,
    focal: [(right - left) * tanV * input.aspect * distance, (top - bottom) * tanV * distance],
  };
}

export const FLAT_PLACE_M = 3;

export function placeElevationDeg(box: PlaceInput["box"], standing: number, flat: number): number {
  return box.top - box.bottom < FLAT_PLACE_M ? flat : standing;
}

export type ChapterSwing = { readonly turnDeg: number; readonly swayDeg: number };

export function chapterAngles(
  angles: { readonly azimuthDeg: number; readonly elevationDeg: number },
  chapter: number,
  swing: ChapterSwing,
): { azimuthDeg: number; elevationDeg: number } {
  return {
    azimuthDeg: angles.azimuthDeg + swing.turnDeg * chapter,
    elevationDeg: angles.elevationDeg + (chapter % 2 === 1 ? swing.swayDeg : 0),
  };
}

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
  readonly fovDeg: number;
  readonly aspect: number;
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
  readonly margin: number;
};

const DEG_TO_RAD = Math.PI / 180;

export function overviewFraming(input: OverviewInput): Framing {
  const radius = (Math.hypot(input.width, input.depth) / 2) * input.margin;
  const verticalHalf = (input.fovDeg / 2) * DEG_TO_RAD;
  const horizontalHalf = Math.atan(Math.tan(verticalHalf) * input.aspect);
  const limitingHalf = Math.min(verticalHalf, horizontalHalf);
  const distance = radius / Math.sin(limitingHalf);

  const elevation = input.elevationDeg * DEG_TO_RAD;
  const azimuth = input.azimuthDeg * DEG_TO_RAD;
  const horizontal = distance * Math.cos(elevation);
  const centerY = input.centerY ?? 0;

  return {
    target: [input.centerX, centerY, input.centerZ],
    position: [
      input.centerX + horizontal * Math.sin(azimuth),
      centerY + distance * Math.sin(elevation),
      input.centerZ + horizontal * Math.cos(azimuth),
    ],
  };
}

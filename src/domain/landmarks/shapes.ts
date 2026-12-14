import { merlons } from "../city/battlements.ts";
import { roofPlanes, type Plane } from "../city/roof.ts";
import { evaluate } from "../geo/clip.ts";
import { centroid, distance, type Line, type Ring, type Vec2 } from "../geo/polygon.ts";

export type Tone = "ashlar" | "stone" | "plaster" | "tile" | "opening" | "paving";

export type Solid = {
  readonly outer: Ring;
  readonly holes: readonly Ring[];
  readonly bottom: number;
  readonly eave: number;
  readonly roof: readonly Plane[];
  readonly wall: Tone;
  readonly top: Tone;
  readonly windows: boolean;
};

export type Profile = {
  readonly outline: Ring;
  readonly holes: readonly Ring[];
  readonly origin: Vec2;
  readonly direction: Vec2;
  readonly depth: number;
  readonly tone: Tone;
};

export type Paving = { readonly outer: Ring; readonly lift: number; readonly tone: Tone };

export type Spot = readonly [x: number, y: number, z: number];

export type LandmarkModel = {
  readonly solids: readonly Solid[];
  readonly profiles: readonly Profile[];
  readonly pavings: readonly Paving[];
  readonly nests: readonly Spot[];
  readonly flags: readonly Spot[];
};

export function spot([x, z]: Vec2, y: number): Spot {
  return [x, y, z];
}

export type Ground = (x: number, z: number) => number;

export type Site = {
  readonly ground: Ground;
  footprint(id: number): Ring;
  line(id: number): Line;
};

export const FOOTING_M = 1.5;

export type RoofSpec =
  | { readonly kind: "flat" }
  | { readonly kind: "gabled" | "hipped"; readonly pitch: number; readonly maxRise: number }
  | { readonly kind: "spire"; readonly rise: number };

export type BlockSpec = {
  readonly from?: number;
  readonly to: number;
  readonly roof?: RoofSpec;
  readonly wall: Tone;
  readonly top?: Tone;
  readonly holes?: readonly Ring[];
  readonly windows?: boolean;
};

export type Frame = { readonly origin: Vec2; readonly angle: number };

export function place({ origin, angle }: Frame, [u, v]: Vec2): Vec2 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [origin[0] + u * cos - v * sin, origin[1] + u * sin + v * cos];
}

export function axis({ angle }: Frame, across = false): Vec2 {
  return across ? [-Math.sin(angle), Math.cos(angle)] : [Math.cos(angle), Math.sin(angle)];
}

export function frameAlong(from: Vec2, to: Vec2): Frame {
  return { origin: from, angle: Math.atan2(to[1] - from[1], to[0] - from[0]) };
}

export function box(frame: Frame, u0: number, u1: number, v0: number, v1: number): Ring {
  return [place(frame, [u0, v0]), place(frame, [u1, v0]), place(frame, [u1, v1]), place(frame, [u0, v1])];
}

export function regular(center: Vec2, radius: number, sides: number, phase = 0): Ring {
  return Array.from({ length: sides }, (_, index): Vec2 => {
    const angle = phase + (index / sides) * 2 * Math.PI;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
}

export function spirePlanes(ring: Ring, eave: number, rise: number): Plane[] {
  const center = centroid(ring);
  return ring.map((start, index) => {
    const end = ring[(index + 1) % ring.length] as Vec2;
    const length = distance(start, end);
    const nx = (end[1] - start[1]) / length;
    const nz = -(end[0] - start[0]) / length;
    const reach = nx * (start[0] - center[0]) + nz * (start[1] - center[1]);
    return {
      a: (-rise * nx) / reach,
      b: (-rise * nz) / reach,
      c: eave + (rise * (nx * start[0] + nz * start[1])) / reach,
    };
  });
}

function roofOf(outer: Ring, roof: RoofSpec, eave: number): Plane[] {
  if (roof.kind === "flat") return [];
  if (roof.kind === "spire") return spirePlanes(outer, eave, roof.rise);
  return roofPlanes(outer, roof.kind, eave, roof.pitch, roof.maxRise);
}

export function lowest(ground: Ground, ring: Ring): number {
  return Math.min(...ring.map(([x, z]) => ground(x, z)));
}

export function block(ground: Ground, reference: number, outer: Ring, spec: BlockSpec): Solid {
  const eave = reference + spec.to;
  return {
    outer,
    holes: spec.holes ?? [],
    bottom: spec.from === undefined ? lowest(ground, outer) - FOOTING_M : reference + spec.from,
    eave,
    roof: roofOf(outer, spec.roof ?? { kind: "flat" }, eave),
    wall: spec.wall,
    top: spec.top ?? spec.wall,
    windows: spec.windows ?? false,
  };
}

export const MERLON_RISE_M = 1.1;
export const MERLON_SINK_M = 0.2;

export function battlements(ground: Ground, reference: number, ring: Ring, at: number, wall: Tone): Solid[] {
  return merlons(ring).map((merlon) =>
    block(ground, reference, merlon, { from: at - MERLON_SINK_M, to: at + MERLON_RISE_M, wall }),
  );
}

export function archOpening(
  center: number,
  bottom: number,
  spring: number,
  half: number,
  segments = 8,
): Ring {
  const crown = Array.from({ length: segments + 1 }, (_, index): Vec2 => {
    const angle = (index / segments) * Math.PI;
    return [center + half * Math.cos(angle), spring + half * Math.sin(angle)];
  });
  return [[center - half, bottom], [center + half, bottom], ...crown];
}

export type Belfry = {
  readonly frame: Frame;
  readonly reference: number;
  readonly half: number;
  readonly from: number;
  readonly to: number;
  readonly openings: number;
  readonly thickness: number;
  readonly tone: Tone;
};

export function belfry({ frame, reference, half, from, to, openings, thickness, tone }: Belfry): Profile[] {
  const bottom = reference + from;
  const top = reference + to;
  const inner = half - thickness;
  const sides: { readonly center: Vec2; readonly across: boolean; readonly span: number }[] = [
    { center: [0, -half + thickness / 2], across: false, span: half },
    { center: [0, half - thickness / 2], across: false, span: half },
    { center: [-half + thickness / 2, 0], across: true, span: inner },
    { center: [half - thickness / 2, 0], across: true, span: inner },
  ];
  return sides.map(({ center, across, span }) => {
    const step = (2 * span) / openings;
    const width = step * 0.55;
    const spring = top - width / 2 - (top - bottom) * 0.15;
    const holes = Array.from({ length: openings }, (_, index) =>
      archOpening(-span + step * (index + 0.5), bottom + (top - bottom) * 0.2, spring, width / 2),
    );
    return {
      outline: [
        [-span, bottom],
        [span, bottom],
        [span, top],
        [-span, top],
      ],
      holes,
      origin: place(frame, center),
      direction: axis(frame, across),
      depth: thickness,
      tone,
    };
  });
}

export function pointAlong(line: Line, target: number): { point: Vec2; direction: Vec2 } {
  let walked = 0;
  for (let index = 1; index < line.length; index += 1) {
    const from = line[index - 1] as Vec2;
    const to = line[index] as Vec2;
    const length = distance(from, to);
    if (walked + length >= target || index === line.length - 1) {
      const t = (target - walked) / length;
      return {
        point: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
        direction: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
      };
    }
    walked += length;
  }
  return { point: line[0] as Vec2, direction: [1, 0] };
}

export function combine(...models: readonly Partial<LandmarkModel>[]): LandmarkModel {
  return {
    solids: models.flatMap((model) => model.solids ?? []),
    profiles: models.flatMap((model) => model.profiles ?? []),
    pavings: models.flatMap((model) => model.pavings ?? []),
    nests: models.flatMap((model) => model.nests ?? []),
    flags: models.flatMap((model) => model.flags ?? []),
  };
}

export function solidTop(solid: Solid): number {
  if (solid.roof.length === 0) return solid.eave;
  const points = [...solid.outer, centroid(solid.outer)];
  return Math.max(...points.map((point) => Math.min(...solid.roof.map((plane) => evaluate(plane, point)))));
}

export function modelTop(model: LandmarkModel): number {
  return Math.max(
    -Infinity,
    ...model.solids.map(solidTop),
    ...model.profiles.flatMap((profile) => profile.outline.map(([, y]) => y)),
  );
}

export type Box = {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly bottom: number;
  readonly top: number;
};

function profileFootprint({ outline, origin, direction: [dx, dz], depth }: Profile): Vec2[] {
  return outline.flatMap(([along]) =>
    [-depth, depth].map((across): Vec2 => [
      origin[0] + dx * along - dz * across,
      origin[1] + dz * along + dx * across,
    ]),
  );
}

export function modelBox(model: LandmarkModel, ground: Ground): Box {
  const points = [
    ...model.solids.flatMap((solid) => solid.outer),
    ...model.pavings.flatMap((paving) => paving.outer),
    ...model.profiles.flatMap(profileFootprint),
  ];
  const paved = model.pavings.flatMap((paving) => paving.outer.map(([x, z]) => ground(x, z) + paving.lift));
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
    bottom: Math.min(
      ...model.solids.map((solid) => solid.bottom),
      ...model.profiles.flatMap((profile) => profile.outline.map(([, y]) => y)),
      ...paved,
    ),
    top: Math.max(modelTop(model), ...paved),
  };
}

import type { StreetKind } from "../city/classify.ts";
import type { Building, Square, Street } from "../city/schema.ts";
import { distance, distanceToSegment, pointInRing, type Ring, type Vec2 } from "../geo/polygon.ts";

export const SCARVES = {
  stepM: 12,
  facadeM: 7,
  nearestM: 0.5,
  heightM: 5,
  sizeM: 0.8,
  spacingM: 1.1,
  extraStreets: [438438336] as readonly number[],
  skipKinds: ["path", "primary", "secondary"] as readonly StreetKind[],
  balcony: { every: 4, minEdgeM: 4, liftM: 3.4, nearM: 2.5, outM: 0.12 },
} as const;

export type ScarfString = { readonly at: Vec2; readonly across: Vec2; readonly span: number };

export type Balcony = { readonly at: Vec2; readonly heading: number };

function dressed(street: Street, walled: Ring, plan: typeof SCARVES): boolean {
  if (plan.skipKinds.includes(street.kind)) return false;
  return plan.extraStreets.includes(street.id) || street.line.every((point) => pointInRing(point, walled));
}

function rayHit(origin: Vec2, direction: Vec2, a: Vec2, b: Vec2): number | null {
  const ex = b[0] - a[0];
  const ez = b[1] - a[1];
  const denominator = direction[0] * ez - direction[1] * ex;
  if (Math.abs(denominator) < 1e-12) return null;
  const ox = a[0] - origin[0];
  const oz = a[1] - origin[1];
  const along = (ox * ez - oz * ex) / denominator;
  const on = (ox * direction[1] - oz * direction[0]) / denominator;
  return along > 0 && on >= 0 && on <= 1 ? along : null;
}

function facadeAt(
  origin: Vec2,
  direction: Vec2,
  rings: readonly Ring[],
  plan: typeof SCARVES,
): number | null {
  let nearest = Infinity;
  for (const ring of rings)
    ring.forEach((corner, index) => {
      const hit = rayHit(origin, direction, corner, ring[(index + 1) % ring.length] as Vec2);
      if (hit !== null && hit < nearest) nearest = hit;
    });
  return nearest >= plan.nearestM && nearest <= plan.facadeM ? nearest : null;
}

function nearLine(line: readonly Vec2[], reach: number): (ring: Ring) => boolean {
  const xs = line.map(([x]) => x);
  const zs = line.map(([, z]) => z);
  const [minX, maxX] = [Math.min(...xs) - reach, Math.max(...xs) + reach];
  const [minZ, maxZ] = [Math.min(...zs) - reach, Math.max(...zs) + reach];
  return (ring) => {
    const rx = ring.map(([x]) => x);
    const rz = ring.map(([, z]) => z);
    return (
      Math.max(...rx) >= minX && Math.min(...rx) <= maxX && Math.max(...rz) >= minZ && Math.min(...rz) <= maxZ
    );
  };
}

export function scarfStrings(
  streets: readonly Street[],
  buildings: readonly Building[],
  squares: readonly Square[],
  walled: Ring,
  plan = SCARVES,
): ScarfString[] {
  return streets.flatMap((street) => {
    if (!dressed(street, walled, plan)) return [];
    const rings = buildings.map(({ footprint }) => footprint).filter(nearLine(street.line, plan.facadeM * 2));
    const strings: ScarfString[] = [];
    let start = 0;
    let next = plan.stepM / 2;
    for (let index = 1; index < street.line.length; index += 1) {
      const a = street.line[index - 1] as Vec2;
      const b = street.line[index] as Vec2;
      const length = distance(a, b);
      const across: Vec2 = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
      while (next <= start + length) {
        const t = (next - start) / length;
        const point: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const left = facadeAt(point, across, rings, plan);
        const right = facadeAt(point, [-across[0], -across[1]], rings, plan);
        const open = squares.some(({ ring }) => pointInRing(point, ring));
        if (left !== null && right !== null && !open) {
          const shift = (left - right) / 2;
          strings.push({
            at: [point[0] + across[0] * shift, point[1] + across[1] * shift],
            across,
            span: left + right,
          });
        }
        next += plan.stepM;
      }
      start += length;
    }
    return strings;
  });
}

export function scarvesOn({ at, across, span }: ScarfString, spacing = SCARVES.spacingM): Vec2[] {
  const count = Math.max(1, Math.floor(span / spacing + 1e-9));
  return Array.from({ length: count }, (_, index) => {
    const offset = (index - (count - 1) / 2) * spacing;
    return [at[0] + across[0] * offset, at[1] + across[1] * offset];
  });
}

export function balconies(
  buildings: readonly Building[],
  streets: readonly Street[],
  walled: Ring,
  plan = SCARVES,
): Balcony[] {
  const { every, minEdgeM, nearM, outM } = plan.balcony;
  const near = streets.filter((street) => dressed(street, walled, plan));
  const facesStreet = (point: Vec2) =>
    near.some((street) =>
      street.line.some(
        (corner, index) =>
          index > 0 &&
          distanceToSegment(point, street.line[index - 1] as Vec2, corner) < street.width / 2 + nearM,
      ),
    );
  return buildings.flatMap((building) => {
    if (building.zone !== "intramuros") return [];
    const ring = building.footprint;
    return ring.flatMap((a, index): Balcony[] => {
      if ((building.id + index) % every !== 0) return [];
      const b = ring[(index + 1) % ring.length] as Vec2;
      const length = distance(a, b);
      if (length < minEdgeM) return [];
      const middle: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let normal: Vec2 = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
      if (pointInRing([middle[0] + normal[0] * 0.3, middle[1] + normal[1] * 0.3], ring))
        normal = [-normal[0], -normal[1]];
      if (!facesStreet([middle[0] + normal[0] * 2, middle[1] + normal[1] * 2])) return [];
      return [
        {
          at: [middle[0] + normal[0] * outM, middle[1] + normal[1] * outM],
          heading: Math.atan2(normal[0], normal[1]),
        },
      ];
    });
  });
}

import type { StreetKind } from "../city/classify.ts";
import type { Building, Street } from "../city/schema.ts";
import { distance, distanceToSegment, pointInRing, type Ring, type Vec2 } from "../geo/polygon.ts";

export const SCARVES = {
  stepM: 9,
  heightM: 5,
  sizeM: 0.8,
  spacingM: 1.1,
  reachM: 1.2,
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

export function scarfStrings(streets: readonly Street[], walled: Ring, plan = SCARVES): ScarfString[] {
  return streets.flatMap((street) => {
    if (!dressed(street, walled, plan)) return [];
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
        strings.push({
          at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          across,
          span: street.width + plan.reachM * 2,
        });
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

import type { Street } from "../../domain/city/schema.ts";
import type { StreetKind } from "../../domain/city/classify.ts";
import { inkStyle, palette, streetStyle, washStyle } from "../../theme/tokens.ts";
import type { GroundStreet, GroundStyle } from "./groundTexture.ts";

export const GROUND_STYLE: GroundStyle = {
  paper: palette.paper,
  ink: inkStyle.color,
  green: palette.washGreen,
  greenEdge: washStyle.greenEdge,
  water: palette.washRiver,
  waterEdge: washStyle.riverEdge,
  washOpacity: washStyle.fillOpacity,
  washEdgeOpacity: washStyle.edgeOpacity,
  washEdgePx: washStyle.edgeWidthPx,
  washBlurPx: washStyle.edgeBlurPx,
  casingPx: streetStyle.casingPx,
  casingOpacity: streetStyle.casingOpacity,
  pathWidthPx: streetStyle.pathWidthPx,
  pathDashPx: streetStyle.pathDashPx,
};

const PATH_KINDS: ReadonlySet<StreetKind> = new Set(["footway", "path"]);

export function groundStreets(streets: readonly Street[]): GroundStreet[] {
  return streets
    .filter((street) => street.bridge !== true)
    .map((street) => ({
      line: street.line,
      width: street.width,
      path: PATH_KINDS.has(street.kind),
    }));
}

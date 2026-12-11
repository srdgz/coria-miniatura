import { useEffect, useMemo } from "react";
import type { BufferGeometry } from "three";
import { inkStyle } from "../../theme/tokens.ts";
import { inkEdges } from "./inked.ts";

type InkEdgesProps = {
  readonly geometry: BufferGeometry;
  readonly name: string;
  readonly thresholdDeg?: number;
  readonly color?: string;
  readonly opacity?: number;
};

export function InkEdges({
  geometry,
  name,
  thresholdDeg = inkStyle.edgeThresholdDeg,
  color = inkStyle.color,
  opacity = inkStyle.edgeOpacity,
}: InkEdgesProps) {
  const edges = useMemo(() => inkEdges(geometry, thresholdDeg), [geometry, thresholdDeg]);
  useEffect(
    () => () => {
      edges.dispose();
    },
    [edges],
  );

  return (
    <lineSegments name={name} geometry={edges}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
}

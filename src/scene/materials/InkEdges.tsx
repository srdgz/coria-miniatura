import { useEffect, useMemo } from "react";
import type { BufferGeometry } from "three";
import { inkStyle } from "../../theme/tokens.ts";
import { inkEdges } from "./inked.ts";

type InkEdgesProps = { readonly geometry: BufferGeometry; readonly name: string };

export function InkEdges({ geometry, name }: InkEdgesProps) {
  const edges = useMemo(() => inkEdges(geometry), [geometry]);
  useEffect(
    () => () => {
      edges.dispose();
    },
    [edges],
  );

  return (
    <lineSegments name={name} geometry={edges}>
      <lineBasicMaterial color={inkStyle.color} transparent opacity={inkStyle.edgeOpacity} />
    </lineSegments>
  );
}

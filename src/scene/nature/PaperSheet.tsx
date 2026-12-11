import { useEffect, useMemo } from "react";
import type { Bounds } from "../../domain/geo/polygon.ts";
import { sheetOutline } from "../../domain/model/sheet.ts";
import { inkStyle, palette, sheetStyle } from "../../theme/tokens.ts";
import { edgeGeometry, sheetGeometry } from "./sheetGeometry.ts";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type PaperSheetProps = { readonly rect: Bounds; readonly level: number };

export function PaperSheet({ rect, level }: PaperSheetProps) {
  const outline = useMemo(() => sheetOutline(rect), [rect]);
  const geometries = useMemo(
    () => ({
      sheet: sheetGeometry(outline, level),
      shadow: sheetGeometry(outline, level - sheetStyle.shadowDrop, sheetStyle.shadowOffset),
      edge: edgeGeometry(outline, level + 0.05),
    }),
    [outline, level],
  );
  const paper = useInkedMaterial({ color: palette.paper });
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose();
    },
    [geometries],
  );

  return (
    <group name="paper-sheet">
      <mesh name="paper-sheet-shadow" geometry={geometries.shadow} renderOrder={-1}>
        <meshBasicMaterial
          color={sheetStyle.shadow}
          transparent
          opacity={sheetStyle.shadowOpacity}
          depthWrite={false}
        />
      </mesh>
      <mesh name="paper-sheet-paper" geometry={geometries.sheet} material={paper} receiveShadow />
      <lineLoop name="paper-sheet-edge" geometry={geometries.edge}>
        <lineBasicMaterial color={inkStyle.color} transparent opacity={inkStyle.edgeOpacity} />
      </lineLoop>
    </group>
  );
}

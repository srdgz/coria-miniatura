import { use, useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import type { Bounds } from "../../domain/geo/polygon.ts";
import { marginStrip } from "../../domain/model/sheet.ts";
import { cartographyStyle, inkStyle, palette } from "../../theme/tokens.ts";
import { canvas2d, textureOf } from "./canvasTexture.ts";
import { DISPLAY_FAMILY, displayFontsReady } from "./fonts.ts";
import { paintMargin, type MarginTexts } from "./margin.ts";

type MarginFurnitureProps = { readonly rect: Bounds; readonly level: number; readonly texts: MarginTexts };

export function MarginFurniture({ rect, level, texts }: MarginFurnitureProps) {
  use(displayFontsReady());
  const strip = useMemo(() => marginStrip(rect), [rect]);
  const width = strip.maxX - strip.minX;
  const depth = strip.maxZ - strip.minZ;
  const texture = useMemo(() => {
    const scale = cartographyStyle.marginPxPerM;
    const { element, context } = canvas2d(width * scale, depth * scale);
    paintMargin(context, { width: element.width, height: element.height }, texts, {
      ink: inkStyle.color,
      paper: palette.paper,
      family: DISPLAY_FAMILY,
      pxPerM: element.width / width,
      varaM: cartographyStyle.varaM,
      scaleStepM: cartographyStyle.scaleStepM,
      scaleSteps: cartographyStyle.scaleSteps,
      scaleStepVaras: cartographyStyle.scaleStepVaras,
    });
    return textureOf(element);
  }, [width, depth, texts]);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );

  return (
    <mesh
      name="margin-furniture"
      position={[(strip.minX + strip.maxX) / 2, level + 0.08, (strip.minZ + strip.maxZ) / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    >
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} side={DoubleSide} />
    </mesh>
  );
}

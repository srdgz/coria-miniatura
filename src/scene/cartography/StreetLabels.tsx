import { use, useEffect, useMemo } from "react";
import { labelRuns } from "../../domain/city/labels.ts";
import type { Street } from "../../domain/city/schema.ts";
import { cartographyStyle, inkStyle, palette } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { canvas2d, textureOf } from "./canvasTexture.ts";
import { DISPLAY_FAMILY, displayFontsReady } from "./fonts.ts";
import { labelGeometry, layoutAtlas, paintLabels } from "./labels.ts";

type StreetLabelsProps = { readonly streets: readonly Street[]; readonly heightAt: HeightAt };

const ATLAS_WIDTH = 2048;
const LABEL_STEP_M = 1.5;

export function StreetLabels({ streets, heightAt }: StreetLabelsProps) {
  use(displayFontsReady());
  const { geometry, texture } = useMemo(() => {
    const pxPerM = cartographyStyle.labelPxPerM;
    const fontPx = Math.round(cartographyStyle.labelHeightM * pxPerM * 0.7);
    const font = `italic ${String(fontPx)}px ${DISPLAY_FAMILY}`;
    const probe = canvas2d(1, 1).context;
    probe.font = font;
    const runs = labelRuns(streets, (name) => probe.measureText(name).width / pxPerM);
    const widths = runs.map((run) => Math.ceil(probe.measureText(run.name).width));
    const rowHeight = Math.round(cartographyStyle.labelHeightM * pxPerM);
    const layout = layoutAtlas(widths, ATLAS_WIDTH, rowHeight, cartographyStyle.labelHaloPx * 2);
    const { element, context } = canvas2d(ATLAS_WIDTH, layout.height);
    paintLabels(
      context,
      runs.map((run) => run.name),
      layout.rects,
      { font, ink: inkStyle.color, halo: palette.paper, haloPx: cartographyStyle.labelHaloPx },
    );
    return {
      geometry: labelGeometry(
        runs,
        layout.rects.map((rect, index) => ({ ...rect, width: widths[index] ?? rect.width })),
        { width: element.width, height: element.height },
        {
          height: cartographyStyle.labelHeightM,
          lift: cartographyStyle.labelLiftM,
          step: LABEL_STEP_M,
          heightAt,
        },
      ),
      texture: textureOf(element),
    };
  }, [streets, heightAt]);
  useEffect(
    () => () => {
      geometry.dispose();
      texture.dispose();
    },
    [geometry, texture],
  );

  return (
    <mesh name="street-labels" geometry={geometry} renderOrder={1}>
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
      />
    </mesh>
  );
}

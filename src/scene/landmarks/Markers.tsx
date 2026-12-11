import { useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { isDimmed } from "../../domain/landmarks/catalogue.ts";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { camera, inkStyle, markerStyle, palette } from "../../theme/tokens.ts";
import { canvas2d, textureOf } from "../cartography/canvasTexture.ts";
import { DISPLAY_FAMILY, displayFontsReady } from "../cartography/fonts.ts";
import { CLICK_TOLERANCE_PX } from "./Landmarks.tsx";
import { markerScale, paintMarker, type MarkerPlacement } from "./markers.ts";

type MarkersProps = { readonly placements: readonly MarkerPlacement[] };

function useMarkerTexture(number: number, open: boolean) {
  const texture = useMemo(() => {
    const size = markerStyle.texturePx;
    const { element, context } = canvas2d(size, size);
    paintMarker(context, size, String(number), {
      ink: inkStyle.color,
      paper: open ? palette.rubric : palette.paper,
      rubric: open ? palette.paper : palette.rubric,
      family: DISPLAY_FAMILY,
    });
    return textureOf(element);
  }, [number, open]);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );
  return texture;
}

function Marker({ placement, scale }: { readonly placement: MarkerPlacement; readonly scale: number }) {
  const open = useAppStore((state) => state.openLandmark === placement.id);
  const texture = useMarkerTexture(placement.number, open);
  const dimmed = useAppStore((state) => isDimmed(placement, state.categoryFilter, state.openLandmark));
  const pointed = useAppStore((state) => state.pointedLandmark === placement.id);
  const setPointed = useAppStore((state) => state.setPointedLandmark);
  const requestLandmark = useAppStore((state) => state.requestLandmark);
  const size = scale * (pointed || open ? markerStyle.pointedScale : 1);

  return (
    <sprite
      name={`marker-${placement.id}`}
      position={[...placement.position]}
      scale={[size, size, 1]}
      renderOrder={10}
      onPointerOver={(event) => {
        event.stopPropagation();
        setPointed(placement.id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setPointed(null);
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        if (event.delta > CLICK_TOLERANCE_PX) return;
        event.stopPropagation();
        requestLandmark(placement.id);
      }}
    >
      <spriteMaterial
        map={texture}
        sizeAttenuation={false}
        depthTest={false}
        transparent
        opacity={dimmed ? markerStyle.dimmedOpacity : 1}
      />
    </sprite>
  );
}

export function Markers({ placements }: MarkersProps) {
  use(displayFontsReady());
  const height = useThree((state) => state.size.height);
  const scale = markerScale(markerStyle.sizePx, height, camera.fovDeg);
  const scene = useThree((state) => state.scene);
  const view = useThree((state) => state.camera);
  const domElement = useThree((state) => state.gl.domElement);
  useEffect(() => {
    exposeTestHook("markerAt", (id) => {
      const marker = scene.getObjectByName(`marker-${id}`);
      if (marker === undefined) return null;
      const point = marker.getWorldPosition(new Vector3()).project(view);
      const rect = domElement.getBoundingClientRect();
      return {
        x: rect.left + ((point.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - point.y) / 2) * rect.height,
      };
    });
  }, [scene, view, domElement]);
  const leaders = useMemo(() => {
    const geometry = new BufferGeometry();
    const points = placements.flatMap(({ foot, position }) => [...foot, ...position]);
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
    return geometry;
  }, [placements]);
  useEffect(
    () => () => {
      leaders.dispose();
    },
    [leaders],
  );

  return (
    <group name="markers">
      <lineSegments name="marker-leaders" geometry={leaders} renderOrder={9}>
        <lineBasicMaterial color={inkStyle.color} transparent opacity={inkStyle.edgeOpacity} />
      </lineSegments>
      {placements.map((placement) => (
        <Marker key={placement.id} placement={placement} scale={scale} />
      ))}
    </group>
  );
}

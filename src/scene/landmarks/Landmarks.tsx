import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Sprite, type Material } from "three";
import { isDimmed } from "../../domain/landmarks/catalogue.ts";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { inkStyle, palette, sketchStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { landmarkGeometry } from "../geometry/landmarks.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";
import type { LandmarkEntry } from "./markers.ts";

export const CLICK_TOLERANCE_PX = 6;

type LandmarksProps = { readonly entries: readonly LandmarkEntry[]; readonly heightAt: HeightAt };

type LandmarkMeshProps = {
  readonly entry: LandmarkEntry;
  readonly heightAt: HeightAt;
  readonly washed: Material;
  readonly sketched: Material;
};

function LandmarkMesh({ entry: { landmark, model }, heightAt, washed, sketched }: LandmarkMeshProps) {
  const geometry = useMemo(() => landmarkGeometry(model, heightAt), [model, heightAt]);
  const dimmed = useAppStore((state) => isDimmed(landmark, state.categoryFilter, state.openLandmark));
  const pointed = useAppStore(
    (state) => state.pointedLandmark === landmark.id || state.openLandmark === landmark.id,
  );
  const setPointed = useAppStore((state) => state.setPointedLandmark);
  const requestLandmark = useAppStore((state) => state.requestLandmark);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  return (
    <group name={`landmark-${landmark.id}`} userData={{ dimmed, pointed }}>
      <mesh
        name={`landmark-${landmark.id}-body`}
        geometry={geometry}
        material={dimmed ? sketched : washed}
        castShadow
        receiveShadow
        onPointerOver={(event) => {
          event.stopPropagation();
          setPointed(landmark.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setPointed(null);
          document.body.style.cursor = "";
        }}
        onClick={(event) => {
          if (event.delta > CLICK_TOLERANCE_PX) return;
          event.stopPropagation();
          requestLandmark(landmark.id);
        }}
      />
      <InkEdges
        name={`landmark-${landmark.id}-ink`}
        geometry={geometry}
        color={pointed ? palette.rubric : inkStyle.color}
        opacity={dimmed ? sketchStyle.edgeOpacity : inkStyle.edgeOpacity}
      />
    </group>
  );
}

export function Landmarks({ entries, heightAt }: LandmarksProps) {
  const washed = useInkedMaterial({ vertexColors: true });
  const sketched = useInkedMaterial({ color: sketchStyle.color });
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    exposeTestHook("landmarks", () =>
      entries.map(({ landmark: { id } }) => {
        const group = scene.getObjectByName(`landmark-${id}`);
        const marker: unknown = scene.getObjectByName(`marker-${id}`);
        const opacity = marker instanceof Sprite ? marker.material.opacity : Number.NaN;
        return {
          id,
          dimmed: group?.userData.dimmed === true,
          pointed: group?.userData.pointed === true,
          markerOpacity: opacity,
        };
      }),
    );
  }, [entries, scene]);
  return (
    <group name="landmarks">
      {entries.map((entry) => (
        <LandmarkMesh
          key={entry.landmark.id}
          entry={entry}
          heightAt={heightAt}
          washed={washed}
          sketched={sketched}
        />
      ))}
    </group>
  );
}

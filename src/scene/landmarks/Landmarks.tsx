import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Box3, Sprite, type Material, type Mesh } from "three";
import { isDimmed } from "../../domain/landmarks/catalogue.ts";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { inkStyle, nightStyle, palette, sketchStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { landmarkGeometry } from "../geometry/landmarks.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { aimFloodlight, createFloodlight, type Floodlight } from "../materials/hatching.ts";
import { FloodSpots } from "../night/FloodSpots.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";
import type { LandmarkEntry } from "./markers.ts";

export const CLICK_TOLERANCE_PX = 6;

type LandmarksProps = { readonly entries: readonly LandmarkEntry[]; readonly heightAt: HeightAt };

type LandmarkMeshProps = {
  readonly entry: LandmarkEntry;
  readonly heightAt: HeightAt;
  readonly washed: Material;
  readonly sketched: Material;
  readonly flood?: Flood | undefined;
};

type Flood = { readonly light: Floodlight; readonly material: Material; readonly spots: number };

type FloodlitId = keyof typeof nightStyle.floodlit;

function isFloodlit(id: string): id is FloodlitId {
  return Object.hasOwn(nightStyle.floodlit, id);
}

function useFloodlit(id: FloodlitId): Flood {
  const { strength, spots } = nightStyle.floodlit[id];
  const light = useMemo(() => createFloodlight(nightStyle.floodlight, strength), [strength]);
  const material = useInkedMaterial({ vertexColors: true, flood: light });
  return useMemo(() => ({ light, material, spots }), [light, material, spots]);
}

function LandmarkMesh({ entry: { landmark, model }, heightAt, washed, sketched, flood }: LandmarkMeshProps) {
  const geometry = useMemo(() => landmarkGeometry(model, heightAt), [model, heightAt]);
  const body = useRef<Mesh>(null);
  const bounds = useMemo(() => {
    if (flood === undefined) return null;
    geometry.computeBoundingBox();
    const box = geometry.boundingBox ?? new Box3();
    return { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z };
  }, [geometry, flood]);
  useLayoutEffect(() => {
    const mesh = body.current;
    if (flood === undefined || mesh === null) return;
    const box = new Box3().setFromObject(mesh);
    const ground = heightAt((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2);
    const lift = box.min.y - (geometry.boundingBox?.min.y ?? box.min.y);
    aimFloodlight(flood.light, ground + lift, box.max.y);
  }, [flood, geometry, heightAt]);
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
        ref={body}
        name={`landmark-${landmark.id}-body`}
        geometry={geometry}
        material={dimmed ? sketched : (flood?.material ?? washed)}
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
      {bounds !== null && flood !== undefined && (
        <FloodSpots bounds={bounds} heightAt={heightAt} strength={flood.spots} />
      )}
    </group>
  );
}

export function Landmarks({ entries, heightAt }: LandmarksProps) {
  const washed = useInkedMaterial({ vertexColors: true });
  const sketched = useInkedMaterial({ color: sketchStyle.color });
  const cathedral = useFloodlit("cathedral");
  const castle = useFloodlit("castle");
  const floods = useMemo(() => ({ cathedral, castle }), [cathedral, castle]);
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
          flood={isFloodlit(entry.landmark.id) ? floods[entry.landmark.id] : undefined}
        />
      ))}
    </group>
  );
}

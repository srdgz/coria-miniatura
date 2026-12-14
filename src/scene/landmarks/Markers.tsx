import { useFrame, useThree } from "@react-three/fiber";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { BufferAttribute, BufferGeometry, Sprite, Vector3, type Intersection, type Raycaster } from "three";
import { nearestGap, separatingDistance } from "../../domain/camera/separation.ts";
import { isDimmed, type LandmarkId } from "../../domain/landmarks/catalogue.ts";
import { clusterPoints, type Cluster } from "../../domain/landmarks/clusters.ts";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { camera, inkStyle, markerStyle, palette } from "../../theme/tokens.ts";
import { canvas2d, textureOf } from "../cartography/canvasTexture.ts";
import { DISPLAY_FAMILY, MONO_FAMILY, displayFontsReady } from "../cartography/fonts.ts";
import { CLICK_TOLERANCE_PX } from "./Landmarks.tsx";
import { markerScale, paintGroup, paintMarker, type MarkerPlacement } from "./markers.ts";

type MarkersProps = { readonly placements: readonly MarkerPlacement[] };

const SEPARATION_MARGIN = 1.5;
const noRaycast = () => null;
function spriteRaycast(this: Sprite, raycaster: Raycaster, intersects: Intersection[]): void {
  Sprite.prototype.raycast.call(this, raycaster, intersects);
}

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

type MarkerProps = { readonly placement: MarkerPlacement; readonly scale: number; readonly grouped: boolean };

function Marker({ placement, scale, grouped }: MarkerProps) {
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
      visible={!grouped}
      raycast={grouped ? noRaycast : spriteRaycast}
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

function useGroupTexture(count: number) {
  const texture = useMemo(() => {
    const size = markerStyle.texturePx;
    const { element, context } = canvas2d(size, size);
    paintGroup(context, size, String(count), {
      ink: inkStyle.color,
      paper: palette.paper,
      rubric: palette.rubric,
      family: MONO_FAMILY,
    });
    return textureOf(element);
  }, [count]);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );
  return texture;
}

type GroupMarkerProps = {
  readonly members: readonly MarkerPlacement[];
  readonly scale: number;
  readonly viewportPx: number;
};

function GroupMarker({ members, scale, viewportPx }: GroupMarkerProps) {
  const texture = useGroupTexture(members.length);
  const requestFocus = useAppStore((state) => state.requestFocus);
  const [hovered, setHovered] = useState(false);
  const center = useMemo(() => {
    let x = 0;
    let y = 0;
    let z = 0;
    for (const { position } of members) {
      x += position[0];
      y += position[1];
      z += position[2];
    }
    return [x / members.length, y / members.length, z / members.length] as const;
  }, [members]);
  const size = scale * (hovered ? markerStyle.pointedScale : 1);

  return (
    <sprite
      name={`marker-group-${members.map(({ id }) => id).join("+")}`}
      position={[...center]}
      scale={[size, size, 1]}
      renderOrder={11}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        if (event.delta > CLICK_TOLERANCE_PX) return;
        event.stopPropagation();
        const gap = nearestGap(members.map(({ foot }) => [foot[0], foot[2]] as const));
        const distance = separatingDistance({
          gapM: gap,
          viewportPx,
          fovDeg: camera.fovDeg,
          minPx: markerStyle.sizePx * SEPARATION_MARGIN,
        });
        const [x, , z] = center;
        const ground = members.reduce((low, { foot }) => Math.min(low, foot[1]), Number.POSITIVE_INFINITY);
        requestFocus([x, ground, z], distance);
      }}
    >
      <spriteMaterial map={texture} sizeAttenuation={false} depthTest={false} transparent />
    </sprite>
  );
}

function sameGroups(a: readonly Cluster<LandmarkId>[], b: readonly Cluster<LandmarkId>[]): boolean {
  const key = (groups: readonly Cluster<LandmarkId>[]) => groups.map(({ ids }) => ids.join("+")).join("|");
  return key(a) === key(b);
}

export function Markers({ placements }: MarkersProps) {
  use(displayFontsReady());
  const height = useThree((state) => state.size.height);
  const scale = markerScale(markerStyle.sizePx, height, camera.fovDeg);
  const scene = useThree((state) => state.scene);
  const view = useThree((state) => state.camera);
  const domElement = useThree((state) => state.gl.domElement);
  const width = useThree((state) => state.size.width);
  const [groups, setGroups] = useState<readonly Cluster<LandmarkId>[]>([]);
  const screen = useRef<readonly Cluster<LandmarkId>[]>([]);
  const projected = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const { openLandmark, categoryFilter } = useAppStore.getState();
    const points = placements.flatMap((placement) => {
      if (placement.id === openLandmark || isDimmed(placement, categoryFilter, openLandmark)) return [];
      projected.set(...placement.position).project(view);
      if (projected.z > 1) return [];
      return [{ id: placement.id, x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height }];
    });
    const next = clusterPoints(points, markerStyle.sizePx).filter(({ ids }) => ids.length > 1);
    const changed = !sameGroups(screen.current, next);
    screen.current = next;
    if (changed) setGroups(next);
  });

  useEffect(() => {
    exposeTestHook("markerGroups", () => {
      const rect = domElement.getBoundingClientRect();
      return screen.current.flatMap(({ ids }) => {
        const sprite = scene.getObjectByName(`marker-group-${ids.join("+")}`);
        if (sprite === undefined) return [];
        const point = sprite.getWorldPosition(new Vector3()).project(view);
        return [
          {
            ids: [...ids],
            x: rect.left + ((point.x + 1) / 2) * rect.width,
            y: rect.top + ((1 - point.y) / 2) * rect.height,
          },
        ];
      });
    });
  }, [domElement, scene, view]);

  const grouped = useMemo(() => new Set(groups.flatMap(({ ids }) => ids)), [groups]);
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
        <Marker key={placement.id} placement={placement} scale={scale} grouped={grouped.has(placement.id)} />
      ))}
      {groups.map(({ ids }) => (
        <GroupMarker
          key={ids.join("+")}
          members={placements.filter(({ id }) => ids.includes(id))}
          scale={scale}
          viewportPx={height}
        />
      ))}
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshBasicMaterial, TorusGeometry, type Mesh } from "three";
import { useAppStore } from "../../state/store.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { lifeScale } from "./picking.ts";
import { positionOf } from "./positions.ts";

type SelectedMarkerProps = { readonly datum: number };

const HOVER_M = 3.4;
const SPIN = 1.6;

export function SelectedMarker({ datum }: SelectedMarkerProps) {
  const ring = useRef<Mesh>(null);
  const selected = useAppStore((state) => state.selectedLife);
  const geometry = useMemo(() => new TorusGeometry(0.9, 0.16, 6, 20).rotateX(Math.PI / 2), []);
  const material = useMemo(() => new MeshBasicMaterial({ color: lifeStyle.selection, depthTest: false }), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }, delta) => {
    const mesh = ring.current;
    if (mesh === null) return;
    const position = selected === null ? undefined : positionOf(selected);
    mesh.visible = position !== undefined;
    if (position === undefined) return;
    const scale = lifeScale(
      camera.position.distanceTo(position),
      lifeStyle.scaleDistanceM,
      lifeStyle.maxScale,
    );
    mesh.position.set(position.x, position.y + datum + HOVER_M * scale, position.z);
    mesh.scale.setScalar(scale);
    mesh.rotation.y += delta * SPIN;
  });

  return (
    <mesh
      ref={ring}
      geometry={geometry}
      material={material}
      renderOrder={3}
      visible={false}
      raycast={() => null}
    />
  );
}

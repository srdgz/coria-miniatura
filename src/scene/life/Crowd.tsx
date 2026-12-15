import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, Color, MeshBasicMaterial, Object3D, type BufferGeometry, type InstancedMesh } from "three";
import { travellerAt, type Traveller } from "../../domain/life/inhabitants.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { lifeScale } from "./scale.ts";
import { nightTint } from "./tint.ts";

type CrowdProps = {
  readonly name: string;
  readonly travellers: readonly Traveller[];
  readonly geometry: BufferGeometry;
  readonly colors: readonly string[];
  readonly lane: number;
  readonly datum: number;
  readonly accent?: { readonly geometry: BufferGeometry; readonly color: string } | undefined;
  readonly outline?: { readonly scale: number; readonly centre: number } | undefined;
};

const dummy = new Object3D();

const FIGURE_OUTLINE = { scale: lifeStyle.outlineScale, centre: 0 } as const;

export function Crowd({
  name,
  travellers,
  geometry,
  colors,
  lane,
  datum,
  accent,
  outline: hullShape = FIGURE_OUTLINE,
}: CrowdProps) {
  const bodies = useRef<InstancedMesh>(null);
  const accents = useRef<InstancedMesh>(null);
  const outlines = useRef<InstancedMesh>(null);
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const outline = useMemo(() => new MeshBasicMaterial({ color: lifeStyle.outline, side: BackSide }), []);
  const accentMaterial = useMemo(
    () => new MeshBasicMaterial({ color: accent?.color ?? "#FFFFFF" }),
    [accent],
  );
  const accentBase = useMemo(() => new Color(accent?.color ?? "#FFFFFF"), [accent]);
  useEffect(
    () => () => {
      geometry.dispose();
      accent?.geometry.dispose();
      material.dispose();
      outline.dispose();
      accentMaterial.dispose();
    },
    [geometry, material, outline, accent, accentMaterial],
  );
  useLayoutEffect(() => {
    const mesh = bodies.current;
    if (mesh === null) return;
    const color = new Color();
    travellers.forEach((traveller, index) => {
      mesh.setColorAt(index, color.set(colors[traveller.seed % colors.length] as string));
    });
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [travellers, colors]);

  useFrame(({ camera }) => {
    const mesh = bodies.current;
    const hull = outlines.current;
    if (mesh === null || hull === null) return;
    nightTint(material.color);
    nightTint(accentMaterial.color, accentBase);
    const heads = accents.current;
    const time = lifeClock.seconds;
    travellers.forEach((traveller, index) => {
      const { position, heading } = travellerAt(traveller, time);
      const x = position[0] - Math.cos(heading) * lane;
      const z = position[2] + Math.sin(heading) * lane;
      const y = position[1];
      const scale = lifeScale(
        camera.position.distanceTo(dummy.position.set(x, y - datum, z)),
        lifeStyle.scaleDistanceM,
        lifeStyle.maxScale,
      );
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      heads?.setMatrixAt(index, dummy.matrix);
      dummy.position.y = y + hullShape.centre * scale * (1 - hullShape.scale);
      dummy.scale.setScalar(scale * hullShape.scale);
      dummy.updateMatrix();
      hull.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    hull.instanceMatrix.needsUpdate = true;
    if (heads !== null) heads.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });

  return (
    <group name={name}>
      {accent !== undefined && (
        <instancedMesh
          ref={accents}
          args={[accent.geometry, accentMaterial, travellers.length]}
          frustumCulled={false}
          raycast={() => null}
        />
      )}
      <instancedMesh
        ref={outlines}
        args={[geometry, outline, travellers.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={bodies}
        args={[geometry, material, travellers.length]}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );
}

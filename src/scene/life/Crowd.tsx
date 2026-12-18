import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, Color, MeshBasicMaterial, Object3D, type BufferGeometry, type InstancedMesh } from "three";
import { refuge } from "../../domain/fiesta/encierro.ts";
import type { Pose } from "../../domain/life/route.ts";
import { fiestaLive } from "../../state/fiestaLive.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { lifeScale } from "./scale.ts";
import { nightTint } from "./tint.ts";

type CrowdProps = {
  readonly name: string;
  readonly seeds: readonly number[];
  readonly posesAt: (time: number) => readonly Pose[];
  readonly maxScale?: number | undefined;
  readonly shows?: ((point: readonly [number, number]) => boolean) | undefined;
  readonly geometry: BufferGeometry;
  readonly colors: readonly string[];
  readonly datum: number;
  readonly accent?: { readonly geometry: BufferGeometry; readonly color: string } | undefined;
  readonly outline?: { readonly scale: number; readonly centre: number } | undefined;
  readonly trim?: { readonly geometry: BufferGeometry; readonly color: string } | undefined;
  readonly dodges?: boolean | undefined;
};

const REFUGE_SIDE_M = 2.2;
const REFUGE_LIFT_M = 0.9;
const HIDDEN_SCALE = 1e-4;

const dummy = new Object3D();

const FIGURE_OUTLINE = { scale: lifeStyle.outlineScale, centre: 0 } as const;

export function Crowd({
  name,
  seeds,
  posesAt,
  maxScale = lifeStyle.maxScale,
  shows,
  geometry,
  colors,
  datum,
  accent,
  outline: hullShape = FIGURE_OUTLINE,
  trim,
  dodges = false,
}: CrowdProps) {
  const trims = useRef<InstancedMesh>(null);
  const trimMaterial = useMemo(() => new MeshBasicMaterial({ color: trim?.color ?? "#FFFFFF" }), [trim]);
  const trimBase = useMemo(() => new Color(trim?.color ?? "#FFFFFF"), [trim]);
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
      trim?.geometry.dispose();
      trimMaterial.dispose();
      material.dispose();
      outline.dispose();
      accentMaterial.dispose();
    },
    [geometry, material, outline, accent, accentMaterial, trim, trimMaterial],
  );
  useLayoutEffect(() => {
    const mesh = bodies.current;
    if (mesh === null) return;
    const color = new Color();
    seeds.forEach((seed, index) => {
      mesh.setColorAt(index, color.set(colors[seed % colors.length] as string));
    });
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [seeds, colors]);

  useFrame(({ camera }) => {
    const mesh = bodies.current;
    const hull = outlines.current;
    if (mesh === null || hull === null) return;
    nightTint(material.color);
    nightTint(accentMaterial.color, accentBase);
    nightTint(trimMaterial.color, trimBase);
    const heads = accents.current;
    const sashes = trims.current;
    const bull = dodges ? fiestaLive.bull : null;
    const poses = posesAt(lifeClock.seconds);
    poses.forEach(({ position, heading }, index) => {
      const away = bull === null ? 0 : refuge(Math.hypot(position[0] - bull[0], position[2] - bull[2]));
      const side = away * REFUGE_SIDE_M * ((seeds[index] as number) % 2 === 0 ? 1 : -1);
      const x = position[0] - Math.cos(heading) * side;
      const z = position[2] + Math.sin(heading) * side;
      const y = position[1] + away * REFUGE_LIFT_M;
      const grown = lifeScale(
        camera.position.distanceTo(dummy.position.set(x, y - datum, z)),
        lifeStyle.scaleDistanceM,
        maxScale,
      );
      const scale = shows === undefined || shows([x, z]) ? grown : HIDDEN_SCALE;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      heads?.setMatrixAt(index, dummy.matrix);
      sashes?.setMatrixAt(index, dummy.matrix);
      dummy.position.y = y + hullShape.centre * scale * (1 - hullShape.scale);
      dummy.scale.setScalar(scale * hullShape.scale);
      dummy.updateMatrix();
      hull.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    hull.instanceMatrix.needsUpdate = true;
    if (heads !== null) heads.instanceMatrix.needsUpdate = true;
    if (sashes !== null) sashes.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });

  return (
    <group name={name}>
      {accent !== undefined && (
        <instancedMesh
          ref={accents}
          args={[accent.geometry, accentMaterial, seeds.length]}
          frustumCulled={false}
          raycast={() => null}
        />
      )}
      {trim !== undefined && (
        <instancedMesh
          ref={trims}
          args={[trim.geometry, trimMaterial, seeds.length]}
          frustumCulled={false}
          raycast={() => null}
        />
      )}
      <instancedMesh
        ref={outlines}
        args={[geometry, outline, seeds.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={bodies}
        args={[geometry, material, seeds.length]}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );
}

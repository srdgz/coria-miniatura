import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Vector3,
  type InstancedMesh,
} from "three";
import type { Vec3 } from "../../domain/life/network.ts";
import { storkAt, type Stork } from "../../domain/life/storks.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { useAppStore } from "../../state/store.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { nestGeometry, storkGeometry, wingGeometry } from "./figures.ts";
import { lifeScale } from "./scale.ts";
import { nightTint } from "./tint.ts";

type StorksProps = {
  readonly storks: readonly Stork[];
  readonly nests: readonly Vec3[];
  readonly datum: number;
};

const STANDING_M = 0.75;
const SHOULDER = new Vector3(0.22, 0.12, 0.05);
const WING_SWING = 0.75;
const WING_REST = 0.08;
const PARTNER_GAP_M = 0.55;
const dummy = new Object3D();
const body = new Matrix4();
const wing = new Matrix4();
const turn = new Quaternion();
const flapAxis = new Vector3(0, 0, 1);
const foldAxis = new Vector3(0, 1, 0);
const FOLDED = 1.45;
const mirror = new Vector3(-1, 1, 1);
const unit = new Vector3(1, 1, 1);
const shoulder = new Vector3();

export function Storks({ storks, nests, datum }: StorksProps) {
  const bodies = useRef<InstancedMesh>(null);
  const rights = useRef<InstancedMesh>(null);
  const lefts = useRef<InstancedMesh>(null);
  const nestMeshes = useRef<InstancedMesh>(null);
  const geometries = useMemo(
    () => ({
      body: storkGeometry(lifeStyle.storkBody, lifeStyle.storkBeak),
      wing: wingGeometry(lifeStyle.storkBody, lifeStyle.storkWing),
      nest: nestGeometry(),
    }),
    [],
  );
  const materials = useMemo(
    () => ({
      body: new MeshBasicMaterial({ vertexColors: true }),
      wing: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
      nest: new MeshBasicMaterial({ color: lifeStyle.nest }),
    }),
    [],
  );
  const nestColor = useMemo(() => new Color(lifeStyle.nest), []);
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
    [geometries, materials],
  );
  useLayoutEffect(() => {
    const mesh = nestMeshes.current;
    if (mesh === null) return;
    nests.forEach(([x, y, z], index) => {
      dummy.position.set(x, y + 0.2, z);
      dummy.rotation.set(0, index, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [nests]);

  const nightfall = useRef<number | null>(null);

  useFrame(({ camera }) => {
    const mesh = bodies.current;
    const right = rights.current;
    const left = lefts.current;
    if (mesh === null || right === null || left === null) return;
    nightTint(materials.body.color);
    nightTint(materials.wing.color);
    nightTint(materials.nest.color, nestColor);
    const time = lifeClock.seconds;
    const night = useAppStore.getState().lighting === "night";
    if (!night) nightfall.current = null;
    else nightfall.current ??= time;
    storks.forEach((stork, index) => {
      const pose = storkAt(stork, time, nightfall.current);
      const partner = pose.flying ? 0 : Math.floor(index / Math.max(1, nests.length)) * PARTNER_GAP_M;
      const x = pose.position[0] + partner;
      const [, y, z] = pose.position;
      const scale =
        lifeScale(
          camera.position.distanceTo(dummy.position.set(x, y + STANDING_M - datum, z)),
          lifeStyle.scaleDistanceM,
          lifeStyle.maxScale,
        ) * lifeStyle.storkSize;
      const lift = y + STANDING_M * scale;
      dummy.position.set(x, lift, z);
      dummy.rotation.set(0, pose.heading, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      body.copy(dummy.matrix);
      mesh.setMatrixAt(index, body);
      const angle = pose.flap * WING_SWING + WING_REST;
      const axis = pose.flying ? flapAxis : foldAxis;
      const sweep = pose.flying ? angle : FOLDED;
      shoulder.copy(SHOULDER);
      right.setMatrixAt(
        index,
        wing.compose(shoulder, turn.setFromAxisAngle(axis, sweep), unit).premultiply(body),
      );
      shoulder.set(-SHOULDER.x, SHOULDER.y, SHOULDER.z);
      left.setMatrixAt(
        index,
        wing.compose(shoulder, turn.setFromAxisAngle(axis, -sweep), mirror).premultiply(body),
      );
    });
    for (const instanced of [mesh, right, left]) instanced.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="life-stork">
      <instancedMesh
        ref={nestMeshes}
        args={[geometries.nest, materials.nest, nests.length]}
        raycast={() => null}
      />
      <instancedMesh
        ref={bodies}
        args={[geometries.body, materials.body, storks.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={rights}
        args={[geometries.wing, materials.wing, storks.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={lefts}
        args={[geometries.wing, materials.wing, storks.length]}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, Color, MeshBasicMaterial, Object3D, type InstancedMesh } from "three";
import { lightAt, type Signal } from "../../domain/life/signals.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { SIGNAL_LAMPS_M, signalGeometry, signalLampGeometry } from "../life/figures.ts";
import { lifeScale } from "../life/scale.ts";
import { nightTint } from "../life/tint.ts";

type TrafficLightsProps = { readonly signals: readonly Signal[]; readonly datum: number };

const KERB_M = 5;
const dummy = new Object3D();
const lamp = new Color();

function standing(signal: Signal): readonly [number, number, number] {
  const [x, y, z] = signal.position;
  return [x - Math.cos(signal.heading) * KERB_M, y, z + Math.sin(signal.heading) * KERB_M];
}

export function TrafficLights({ signals, datum }: TrafficLightsProps) {
  const posts = useRef<InstancedMesh>(null);
  const hulls = useRef<InstancedMesh>(null);
  const lamps = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => signalGeometry(lifeStyle.outline, lifeStyle.signalBox), []);
  const lampGeometry = useMemo(() => signalLampGeometry(), []);
  const body = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const ink = useMemo(() => new MeshBasicMaterial({ color: lifeStyle.outline, side: BackSide }), []);
  const glow = useMemo(() => new MeshBasicMaterial(), []);
  useEffect(
    () => () => {
      geometry.dispose();
      lampGeometry.dispose();
      body.dispose();
      ink.dispose();
      glow.dispose();
    },
    [geometry, lampGeometry, body, ink, glow],
  );
  useLayoutEffect(() => {
    if (lamps.current === null) return;
    signals.forEach((_, index) => lamps.current?.setColorAt(index, lamp.set(lifeStyle.signalLights.off)));
  }, [signals]);

  useFrame(({ camera }) => {
    const post = posts.current;
    const hull = hulls.current;
    const light = lamps.current;
    if (post === null || hull === null || light === null) return;
    nightTint(body.color);
    const time = lifeClock.seconds;
    signals.forEach((signal, index) => {
      const [x, y, z] = standing(signal);
      const scale = lifeScale(
        camera.position.distanceTo(dummy.position.set(x, y - datum, z)),
        lifeStyle.scaleDistanceM,
        lifeStyle.signalMaxScale,
      );
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, signal.heading, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      post.setMatrixAt(index, dummy.matrix);
      dummy.scale.setScalar(scale * lifeStyle.outlineScale);
      dummy.updateMatrix();
      hull.setMatrixAt(index, dummy.matrix);
      const state = lightAt(signal.offset, time);
      dummy.position.set(x, y + SIGNAL_LAMPS_M[state] * scale, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      light.setMatrixAt(index, dummy.matrix);
      light.setColorAt(index, lamp.set(lifeStyle.signalLights[state]));
    });
    post.instanceMatrix.needsUpdate = true;
    hull.instanceMatrix.needsUpdate = true;
    light.instanceMatrix.needsUpdate = true;
    if (light.instanceColor !== null) light.instanceColor.needsUpdate = true;
  });

  if (signals.length === 0) return null;
  return (
    <group name="traffic-lights">
      <instancedMesh
        ref={hulls}
        args={[geometry, ink, signals.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={posts}
        args={[geometry, body, signals.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={lamps}
        args={[lampGeometry, glow, signals.length]}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  MeshBasicMaterial,
  type Group,
  type Mesh,
  type PointsMaterial,
} from "three";
import { eventsAt, fiestaMoment } from "../../domain/fiesta/calendar.ts";
import { capazoFlame, capazoRing } from "../../domain/fiesta/capazo.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { now } from "../../platform/clock.ts";
import { fiestaStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { nightUniform } from "../materials/hatching.ts";
import { nightTint } from "../life/tint.ts";
import { glowTexture } from "../street/glow.ts";
import { StillFigures, type Layer } from "./Figures.tsx";
import { bonfireGeometry, flameGeometry } from "./shapes.ts";

type CapazoProps = { readonly centre: Vec2; readonly heightAt: HeightAt; readonly dress: readonly Layer[] };

const GLOW_LIFT_M = 3;

export function Capazo({ centre, heightAt, dress }: CapazoProps) {
  const [cx, cz] = centre;
  const ground = heightAt(cx, cz);
  const { count, radiusM, seed } = fiestaStyle.capazoRing;
  const onlookers = useMemo(
    () =>
      capazoRing(centre, count, radiusM, seed).map(({ at: [x, z], heading, seed: own }) => ({
        x,
        y: heightAt(x, z),
        z,
        heading,
        seed: own,
      })),
    [centre, count, radiusM, seed, heightAt],
  );
  const shapes = useMemo(
    () => ({ logs: bonfireGeometry(fiestaStyle.logs), flame: flameGeometry(), core: flameGeometry() }),
    [],
  );
  const wood = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const fire = useMemo(() => new MeshBasicMaterial({ color: fiestaStyle.flame }), []);
  const core = useMemo(() => new MeshBasicMaterial({ color: fiestaStyle.flameCore }), []);
  const glowPoint = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([cx, ground + GLOW_LIFT_M, cz]), 3),
    );
    return geometry;
  }, [cx, cz, ground]);
  const texture = useMemo(() => glowTexture(), []);
  const group = useRef<Group>(null);
  const flame = useRef<Mesh>(null);
  const inner = useRef<Mesh>(null);
  const glow = useRef<PointsMaterial>(null);
  useEffect(
    () => () => {
      shapes.logs.dispose();
      shapes.flame.dispose();
      shapes.core.dispose();
      wood.dispose();
      fire.dispose();
      core.dispose();
      glowPoint.dispose();
      texture.dispose();
    },
    [shapes, wood, fire, core, glowPoint, texture],
  );

  useFrame(({ clock }) => {
    const elapsed = eventsAt(fiestaMoment(now())).capazo;
    const current = group.current;
    if (current === null) return;
    current.visible = elapsed !== null;
    if (elapsed === null) return;
    nightTint(wood.color);
    const strength = capazoFlame(elapsed);
    const flicker = 1 + 0.12 * Math.sin(clock.elapsedTime * 9) + 0.06 * Math.sin(clock.elapsedTime * 23);
    flame.current?.scale.set(strength, strength * flicker, strength);
    inner.current?.scale.set(strength * 0.55, strength * flicker * 0.7, strength * 0.55);
    if (glow.current !== null) glow.current.opacity = strength * Math.max(0.35, nightUniform.value);
  });

  return (
    <group ref={group} name="capazo" visible={false}>
      <mesh geometry={shapes.logs} material={wood} position={[cx, ground, cz]} raycast={() => null} />
      <mesh
        ref={flame}
        geometry={shapes.flame}
        material={fire}
        position={[cx, ground + 0.6, cz]}
        raycast={() => null}
      />
      <mesh
        ref={inner}
        geometry={shapes.core}
        material={core}
        position={[cx, ground + 0.6, cz]}
        raycast={() => null}
      />
      <points geometry={glowPoint} renderOrder={2}>
        <pointsMaterial
          ref={glow}
          color={fiestaStyle.fireGlow}
          map={texture}
          size={fiestaStyle.fireGlowPx}
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
      <StillFigures name="capazo-onlookers" placed={onlookers} layers={dress} colors={fiestaStyle.clothes} />
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  Object3D,
  type InstancedMesh,
  type PointsMaterial,
} from "three";
import { placeLamps, type Lamp } from "../../domain/city/lamps.ts";
import type { Building, Street } from "../../domain/city/schema.ts";
import { nightStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { LANTERN_M, lampBracketGeometry, lampPostGeometry, lanternGeometry } from "../life/figures.ts";
import { nightUniform } from "../materials/hatching.ts";

type StreetLampsProps = {
  readonly streets: readonly Street[];
  readonly buildings: readonly Building[];
  readonly heightAt: HeightAt;
};

const GLOW_PX = 64;
const LIT_KINDS: ReadonlySet<Street["kind"]> = new Set([
  "primary",
  "secondary",
  "residential",
  "living",
  "pedestrian",
]);
const dummy = new Object3D();
const dayGlass = new Color(nightStyle.lanternDay);
const nightGlass = new Color(nightStyle.lamp);

function glowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = GLOW_PX;
  canvas.height = GLOW_PX;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("No 2D canvas");
  const half = GLOW_PX / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.18, "rgba(255, 255, 255, 0.95)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.25)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_PX, GLOW_PX);
  return new CanvasTexture(canvas);
}

function lanternAt(lamp: Lamp, heightAt: HeightAt): readonly [number, number, number] {
  const [x, z] = lamp.position;
  const base = heightAt(x, z);
  if (lamp.kind === "post") return [x, base + LANTERN_M.post, z];
  return [
    x + Math.sin(lamp.facing) * LANTERN_M.wallReach,
    base + LANTERN_M.wall,
    z + Math.cos(lamp.facing) * LANTERN_M.wallReach,
  ];
}

function placeInstances(mesh: InstancedMesh | null, lamps: readonly Lamp[], heightAt: HeightAt) {
  if (mesh === null) return;
  lamps.forEach((lamp, index) => {
    const [x, z] = lamp.position;
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, lamp.facing, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export function StreetLamps({ streets, buildings, heightAt }: StreetLampsProps) {
  const lamps = useMemo(() => {
    const lit = streets.filter((street) => LIT_KINDS.has(street.kind) && street.bridge !== true);
    const facades = buildings.map((building) => building.footprint);
    const square = (street: Street) => (street.name ?? "").startsWith("Plaza");
    return [
      ...placeLamps(lit.filter(square), facades, nightStyle.squareLampSpacingM),
      ...placeLamps(
        lit.filter((street) => !square(street)),
        facades,
        nightStyle.lampSpacingM,
      ),
    ];
  }, [streets, buildings]);
  const posts = useMemo(() => lamps.filter((lamp) => lamp.kind === "post"), [lamps]);
  const brackets = useMemo(() => lamps.filter((lamp) => lamp.kind === "wall"), [lamps]);
  const lanterns = useMemo(() => lamps.map((lamp) => lanternAt(lamp, heightAt)), [lamps, heightAt]);
  const shapes = useMemo(
    () => ({
      post: lampPostGeometry(nightStyle.lampIron),
      bracket: lampBracketGeometry(nightStyle.lampIron),
      lantern: lanternGeometry(),
    }),
    [],
  );
  const iron = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const glass = useMemo(() => new MeshBasicMaterial({ color: dayGlass }), []);
  const glows = useMemo(() => {
    const built = new BufferGeometry();
    built.setAttribute("position", new BufferAttribute(new Float32Array(lanterns.flat()), 3));
    return built;
  }, [lanterns]);
  const texture = useMemo(() => glowTexture(), []);
  const postMesh = useRef<InstancedMesh>(null);
  const bracketMesh = useRef<InstancedMesh>(null);
  const lanternMesh = useRef<InstancedMesh>(null);
  const glow = useRef<PointsMaterial>(null);

  useEffect(
    () => () => {
      shapes.post.dispose();
      shapes.bracket.dispose();
      shapes.lantern.dispose();
      iron.dispose();
      glass.dispose();
      texture.dispose();
    },
    [shapes, iron, glass, texture],
  );
  useEffect(
    () => () => {
      glows.dispose();
    },
    [glows],
  );
  useLayoutEffect(() => {
    placeInstances(postMesh.current, posts, heightAt);
    placeInstances(bracketMesh.current, brackets, heightAt);
    const mesh = lanternMesh.current;
    if (mesh === null) return;
    lanterns.forEach(([x, y, z], index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [posts, brackets, lanterns, heightAt]);

  useFrame(() => {
    const night = nightUniform.value;
    glass.color.lerpColors(dayGlass, nightGlass, night);
    const current = glow.current;
    if (current === null) return;
    current.opacity = night;
    current.visible = night > 0.01;
  });

  return (
    <group name="street-lamps">
      {posts.length > 0 && (
        <instancedMesh ref={postMesh} args={[shapes.post, iron, posts.length]} raycast={() => null} />
      )}
      {brackets.length > 0 && (
        <instancedMesh
          ref={bracketMesh}
          args={[shapes.bracket, iron, brackets.length]}
          raycast={() => null}
        />
      )}
      {lanterns.length > 0 && (
        <instancedMesh
          ref={lanternMesh}
          args={[shapes.lantern, glass, lanterns.length]}
          raycast={() => null}
        />
      )}
      <points name="street-lamp-glow" geometry={glows} renderOrder={2}>
        <pointsMaterial
          ref={glow}
          color={nightStyle.lamp}
          map={texture}
          size={nightStyle.lampSizePx}
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          visible={false}
        />
      </points>
    </group>
  );
}

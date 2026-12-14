import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Mesh,
} from "three";
import type { Disc } from "../../domain/model/area.ts";
import { seeded } from "../../domain/random.ts";
import { cloudAt, formClouds, type Cloud } from "../../domain/sky/clouds.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { cloudUniform, nightUniform } from "../materials/hatching.ts";
import { nightTint } from "./tint.ts";

type CloudsProps = { readonly disc: Disc; readonly level: number; readonly datum: number };

const TEXTURE_PX = 256;
const PUFFS = 7;
const SHADOW_REACH = 0.55;

function cloudTexture(cloud: Cloud): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_PX;
  canvas.height = TEXTURE_PX;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("No 2D canvas");
  const random = seeded(cloud.seed);
  const half = TEXTURE_PX / 2;
  const puffs = Array.from({ length: PUFFS }, (_, index) => {
    const angle = (index / PUFFS) * Math.PI * 2 + random() * 0.5;
    const reach = index === 0 ? 0 : half * (0.28 + random() * 0.22);
    return {
      x: half + Math.cos(angle) * reach,
      y: half + Math.sin(angle) * reach * 0.6,
      radius: half * (index === 0 ? 0.42 : 0.24 + random() * 0.12),
    };
  });
  const trace = () => {
    context.beginPath();
    for (const puff of puffs) {
      context.moveTo(puff.x + puff.radius, puff.y);
      context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
    }
  };
  context.lineWidth = 6;
  context.strokeStyle = lifeStyle.cloudInk;
  trace();
  context.stroke();
  context.fillStyle = lifeStyle.cloud;
  trace();
  context.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function Clouds({ disc, level, datum }: CloudsProps) {
  const clouds = useMemo(() => formClouds(disc), [disc]);
  const meshes = useRef<(Mesh | null)[]>([]);
  const geometry = useMemo(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const materials = useMemo(
    () =>
      clouds.map(
        (cloud) =>
          new MeshBasicMaterial({
            map: cloudTexture(cloud),
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
          }),
      ),
    [clouds],
  );
  const white = useMemo(() => new Color("#FFFFFF"), []);

  useEffect(
    () => () => {
      geometry.dispose();
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      for (const shadow of cloudUniform.value) shadow.w = 0;
    },
    [geometry, materials],
  );

  useFrame(({ camera }) => {
    const time = lifeClock.seconds;
    clouds.forEach((cloud, index) => {
      const mesh = meshes.current[index];
      const material = materials[index];
      if (mesh === undefined || mesh === null || material === undefined) return;
      const pose = cloudAt(cloud, disc, time);
      const y = level + cloud.altitude;
      mesh.position.set(pose.x, y, pose.z);
      mesh.scale.set(cloud.size, 1, cloud.size * 0.75);
      const near = camera.position.distanceTo(mesh.position.clone().setY(y - datum));
      const clear = Math.min(
        1,
        Math.max(0, (near - lifeStyle.cloudNearM) / (lifeStyle.cloudClearM - lifeStyle.cloudNearM)),
      );
      material.opacity = pose.opacity * clear * 0.92;
      mesh.visible = material.opacity > 0.01;
      nightTint(material.color, white);
      cloudUniform.value[index]?.set(
        pose.x,
        pose.z,
        cloud.size * SHADOW_REACH,
        pose.opacity * (1 - nightUniform.value),
      );
    });
  });

  return (
    <group name="clouds">
      {clouds.map((cloud, index) => (
        <mesh
          key={cloud.seed}
          ref={(mesh) => {
            meshes.current[index] = mesh;
          }}
          geometry={geometry}
          material={materials[index] as MeshBasicMaterial}
          renderOrder={2}
          raycast={() => null}
        />
      ))}
    </group>
  );
}

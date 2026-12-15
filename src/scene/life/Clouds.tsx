import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BackSide, MeshBasicMaterial, Vector3, type Group } from "three";
import type { Disc } from "../../domain/model/area.ts";
import { seeded } from "../../domain/random.ts";
import { cloudAt, formClouds } from "../../domain/sky/clouds.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { cloudUniform, nightUniform } from "../materials/hatching.ts";
import { cloudGeometry } from "./figures.ts";
import { nightTint } from "./tint.ts";

type CloudsProps = { readonly disc: Disc; readonly level: number; readonly datum: number };

const SHADOW_REACH = 0.55;
const DEPTH_SCALE = 0.8;
const HEIGHT_SCALE = 0.85;
const seen = new Vector3();

export function Clouds({ disc, level, datum }: CloudsProps) {
  const clouds = useMemo(() => formClouds(disc), [disc]);
  const groups = useRef<(Group | null)[]>([]);
  const shapes = useMemo(
    () => clouds.map((cloud) => cloudGeometry(seeded(cloud.seed), lifeStyle.cloud, lifeStyle.cloudShade)),
    [clouds],
  );
  const body = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const ink = useMemo(() => new MeshBasicMaterial({ color: lifeStyle.cloudInk, side: BackSide }), []);

  useEffect(
    () => () => {
      for (const shape of shapes) {
        shape.body.dispose();
        shape.outline.dispose();
      }
      body.dispose();
      ink.dispose();
      for (const shadow of cloudUniform.value) shadow.w = 0;
    },
    [shapes, body, ink],
  );

  useFrame(({ camera }) => {
    const time = lifeClock.seconds;
    nightTint(body.color);
    clouds.forEach((cloud, index) => {
      const group = groups.current[index];
      if (group === undefined || group === null) return;
      const pose = cloudAt(cloud, disc, time);
      const y = level + cloud.altitude;
      const sizes = camera.position.distanceTo(seen.set(pose.x, y - datum, pose.z)) / cloud.size;
      const clear = Math.min(
        1,
        Math.max(
          0,
          (sizes - lifeStyle.cloudNearSizes) / (lifeStyle.cloudClearSizes - lifeStyle.cloudNearSizes),
        ),
      );
      const presence = pose.opacity * clear;
      const size = cloud.size * presence;
      group.visible = presence > 0.02;
      group.position.set(pose.x, y, pose.z);
      group.scale.set(size, size * HEIGHT_SCALE, size * DEPTH_SCALE);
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
      {clouds.map((cloud, index) => {
        const shape = shapes[index];
        if (shape === undefined) return null;
        return (
          <group
            key={cloud.seed}
            ref={(group) => {
              groups.current[index] = group;
            }}
            rotation={[0, cloud.seed % 7, 0]}
          >
            <mesh geometry={shape.body} material={body} raycast={() => null} />
            <mesh geometry={shape.outline} material={ink} raycast={() => null} />
          </group>
        );
      })}
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CylinderGeometry, DoubleSide, MeshBasicMaterial, PlaneGeometry, Color } from "three";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import { nightTint } from "./tint.ts";

type FlagsProps = { readonly spots: readonly Spot[] };

const POLE_M = 6;
const CLOTH = { width: 2.6, height: 1.6, columns: 12, rows: 4 } as const;
const WAVE = { length: 2.2, speed: 3.2, depth: 0.32 } as const;

export function Flags({ spots }: FlagsProps) {
  const pole = useMemo(() => new CylinderGeometry(0.08, 0.1, POLE_M, 6).translate(0, POLE_M / 2, 0), []);
  const cloths = useMemo(
    () =>
      spots.map(() =>
        new PlaneGeometry(CLOTH.width, CLOTH.height, CLOTH.columns, CLOTH.rows).translate(
          CLOTH.width / 2,
          POLE_M - CLOTH.height / 2 - 0.2,
          0,
        ),
      ),
    [spots],
  );
  const rest = useMemo(
    () => cloths.map((cloth) => Float32Array.from(cloth.getAttribute("position").array)),
    [cloths],
  );
  const materials = useMemo(
    () => ({
      pole: new MeshBasicMaterial({ color: lifeStyle.pole }),
      cloth: new MeshBasicMaterial({ color: lifeStyle.flag, side: DoubleSide }),
    }),
    [],
  );
  const base = useMemo(() => ({ pole: new Color(lifeStyle.pole), cloth: new Color(lifeStyle.flag) }), []);

  useEffect(
    () => () => {
      pole.dispose();
      for (const cloth of cloths) cloth.dispose();
      materials.pole.dispose();
      materials.cloth.dispose();
    },
    [pole, cloths, materials],
  );

  useFrame(() => {
    nightTint(materials.pole.color, base.pole);
    nightTint(materials.cloth.color, base.cloth);
    const time = lifeClock.seconds;
    cloths.forEach((cloth, index) => {
      const position = cloth.getAttribute("position");
      const still = rest[index] as Float32Array;
      for (let vertex = 0; vertex < position.count; vertex += 1) {
        const x = still[vertex * 3] as number;
        const phase = (x / WAVE.length - (time * WAVE.speed) / WAVE.length) * Math.PI * 2;
        position.setZ(vertex, Math.sin(phase + index) * WAVE.depth * (x / CLOTH.width));
      }
      position.needsUpdate = true;
    });
  });

  return (
    <group name="flags">
      {spots.map(([x, y, z], index) => (
        <group key={`${String(x)}:${String(z)}`} position={[x, y, z]} rotation={[0, 0.6, 0]}>
          <mesh geometry={pole} material={materials.pole} raycast={() => null} />
          <mesh geometry={cloths[index] as PlaneGeometry} material={materials.cloth} raycast={() => null} />
        </group>
      ))}
    </group>
  );
}

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, MeshBasicMaterial, Object3D, type BufferGeometry, type InstancedMesh } from "three";
import { useFrame } from "@react-three/fiber";
import { nightTint } from "../life/tint.ts";

export type Placed = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly seed: number;
};

export type Layer = { readonly geometry: BufferGeometry; readonly color?: string | undefined };

type FiguresProps = {
  readonly name: string;
  readonly placed: readonly Placed[];
  readonly layers: readonly Layer[];
  readonly colors?: readonly string[] | undefined;
};

const dummy = new Object3D();

export function StillFigures({ name, placed, layers, colors }: FiguresProps) {
  const meshes = useRef<(InstancedMesh | null)[]>([]);
  const materials = useMemo(
    () =>
      layers.map(({ color }) =>
        color === undefined
          ? new MeshBasicMaterial({ vertexColors: true })
          : new MeshBasicMaterial({ color }),
      ),
    [layers],
  );
  const bases = useMemo(() => layers.map(({ color }) => new Color(color ?? "#FFFFFF")), [layers]);
  useEffect(
    () => () => {
      for (const material of materials) material.dispose();
    },
    [materials],
  );
  useLayoutEffect(() => {
    const tone = new Color();
    meshes.current.forEach((mesh, layer) => {
      if (mesh === null) return;
      placed.forEach(({ x, y, z, heading, seed }, index) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, heading, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        if (layers[layer]?.color === undefined && colors !== undefined)
          mesh.setColorAt(index, tone.set(colors[seed % colors.length] as string));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [placed, layers, colors]);
  useFrame(() => {
    materials.forEach((material, index) => {
      nightTint(material.color, bases[index]);
    });
  });

  return (
    <group name={name}>
      {placed.length > 0 &&
        layers.map(({ geometry }, index) => (
          <instancedMesh
            key={index}
            ref={(mesh) => {
              meshes.current[index] = mesh;
            }}
            args={[geometry, materials[index], placed.length]}
            raycast={() => null}
          />
        ))}
    </group>
  );
}

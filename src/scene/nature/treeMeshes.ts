import {
  BackSide,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Material,
} from "three";
import type { TreeSpot } from "../../domain/city/trees.ts";
import type { HeightAt } from "../geometry/builders.ts";

export type TreeShape = {
  readonly radius: number;
  readonly trunk: number;
  readonly outlineScale: number;
  readonly outline: number;
};

export type TreeMeshes = {
  readonly crowns: InstancedMesh;
  readonly outlines: InstancedMesh;
  readonly trunks: InstancedMesh;
  dispose(): void;
};

export function treeTransforms(spot: TreeSpot, ground: number, shape: TreeShape) {
  const radius = shape.radius * spot.size;
  const trunk = shape.trunk * spot.size;
  const crownY = ground + trunk + radius * 0.85;
  return {
    crown: {
      position: new Vector3(spot.x, crownY, spot.z),
      scale: new Vector3(radius, radius * 0.9, radius),
    },
    outline: {
      position: new Vector3(spot.x, crownY, spot.z),
      scale: new Vector3(
        radius * shape.outlineScale + shape.outline,
        radius * 0.9 * shape.outlineScale + shape.outline,
        radius * shape.outlineScale + shape.outline,
      ),
    },
    trunk: {
      position: new Vector3(spot.x, ground + (trunk + radius * 0.5) / 2, spot.z),
      scale: new Vector3(spot.size, trunk + radius * 0.5, spot.size),
    },
  };
}

export function buildTrees(
  spots: readonly TreeSpot[],
  heightAt: HeightAt,
  shape: TreeShape,
  materials: { readonly crown: Material; readonly ink: string },
): TreeMeshes {
  const sphere = new SphereGeometry(1, 7, 5);
  const cylinder = new CylinderGeometry(0.22, 0.28, 1, 6, 1, true);
  const outlineMaterial = new MeshBasicMaterial({ color: materials.ink, side: BackSide });
  const trunkMaterial = new MeshBasicMaterial({ color: materials.ink });
  const crowns = new InstancedMesh(sphere, materials.crown, spots.length);
  const outlines = new InstancedMesh(sphere, outlineMaterial, spots.length);
  const trunks = new InstancedMesh(cylinder, trunkMaterial, spots.length);
  crowns.name = "tree-crowns";
  outlines.name = "tree-outlines";
  trunks.name = "tree-trunks";
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  spots.forEach((spot, index) => {
    const parts = treeTransforms(spot, heightAt(spot.x, spot.z), shape);
    crowns.setMatrixAt(index, matrix.compose(parts.crown.position, rotation, parts.crown.scale));
    outlines.setMatrixAt(index, matrix.compose(parts.outline.position, rotation, parts.outline.scale));
    trunks.setMatrixAt(index, matrix.compose(parts.trunk.position, rotation, parts.trunk.scale));
  });
  for (const mesh of [crowns, outlines, trunks]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  return {
    crowns,
    outlines,
    trunks,
    dispose() {
      sphere.dispose();
      cylinder.dispose();
      outlineMaterial.dispose();
      trunkMaterial.dispose();
      for (const mesh of [crowns, outlines, trunks]) mesh.dispose();
    },
  };
}

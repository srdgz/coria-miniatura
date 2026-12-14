import { Matrix4, Vector3, type InstancedMesh, type Intersection, type Raycaster } from "three";

const matrix = new Matrix4();
const centre = new Vector3();
const closest = new Vector3();

export function pickBySpheres(radius: number) {
  return function raycast(this: InstancedMesh, raycaster: Raycaster, intersects: Intersection[]): void {
    for (let index = 0; index < this.count; index += 1) {
      this.getMatrixAt(index, matrix);
      centre.setFromMatrixPosition(matrix).applyMatrix4(this.matrixWorld);
      const reach = radius * matrix.getMaxScaleOnAxis();
      if (raycaster.ray.distanceSqToPoint(centre) > reach * reach) continue;
      raycaster.ray.closestPointToPoint(centre, closest);
      const distance = raycaster.ray.origin.distanceTo(closest);
      if (distance < raycaster.near || distance > raycaster.far) continue;
      intersects.push({ distance, point: closest.clone(), object: this, instanceId: index });
    }
  };
}

export function lifeScale(distance: number, scaleDistance: number, maxScale: number): number {
  return Math.min(maxScale, Math.max(1, distance / scaleDistance));
}

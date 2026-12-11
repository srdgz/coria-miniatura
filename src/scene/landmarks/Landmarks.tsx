import { useEffect, useMemo } from "react";
import type { CityData } from "../../domain/city/schema.ts";
import { LANDMARKS, createSite, type Landmark } from "../../domain/landmarks/catalogue.ts";
import type { Site } from "../../domain/landmarks/shapes.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { landmarkGeometry } from "../geometry/landmarks.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type LandmarksProps = {
  readonly city: Pick<CityData, "buildings" | "streets">;
  readonly heightAt: HeightAt;
};

type LandmarkMeshProps = {
  readonly landmark: Landmark;
  readonly site: Site;
  readonly heightAt: HeightAt;
  readonly material: ReturnType<typeof useInkedMaterial>;
};

function LandmarkMesh({ landmark, site, heightAt, material }: LandmarkMeshProps) {
  const geometry = useMemo(
    () => landmarkGeometry(landmark.model(site), heightAt),
    [landmark, site, heightAt],
  );
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  return (
    <group name={`landmark-${landmark.id}`}>
      <mesh
        name={`landmark-${landmark.id}-body`}
        geometry={geometry}
        material={material}
        castShadow
        receiveShadow
      />
      <InkEdges name={`landmark-${landmark.id}-ink`} geometry={geometry} />
    </group>
  );
}

export function Landmarks({ city, heightAt }: LandmarksProps) {
  const site = useMemo(() => createSite(city, heightAt), [city, heightAt]);
  const material = useInkedMaterial({ vertexColors: true });
  return (
    <group name="landmarks">
      {LANDMARKS.map((landmark) => (
        <LandmarkMesh
          key={landmark.id}
          landmark={landmark}
          site={site}
          heightAt={heightAt}
          material={material}
        />
      ))}
    </group>
  );
}

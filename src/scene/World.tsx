import { use, useCallback, useEffect, useMemo } from "react";
import { LANDMARKS, createSite, replacedBuildings, replacedStreets } from "../domain/landmarks/catalogue.ts";
import { modelBox } from "../domain/landmarks/shapes.ts";
import { groundDatum, modelBase } from "../domain/model/area.ts";
import { heightRange, sampleHeight } from "../domain/terrain/heightmap.ts";
import type { ModelData } from "../data/model-data.ts";
import { exposeTestHook } from "../platform/test-hooks.ts";
import { markerStyle } from "../theme/tokens.ts";
import { CameraRig } from "./camera/CameraRig.tsx";
import { Bridges } from "./city/Bridges.tsx";
import { Buildings } from "./city/Buildings.tsx";
import { MarginFurniture } from "./cartography/MarginFurniture.tsx";
import { StreetLabels } from "./cartography/StreetLabels.tsx";
import type { MarginTexts } from "./cartography/margin.ts";
import { CityWalls } from "./city/CityWalls.tsx";
import { Landmarks } from "./landmarks/Landmarks.tsx";
import { Markers } from "./landmarks/Markers.tsx";
import { markerPlacements } from "./landmarks/markers.ts";
import { GROUND_STYLE, groundStreets } from "./nature/groundStyle.ts";
import { useGroundTexture } from "./nature/groundTexture.ts";
import { PaperSheet } from "./nature/PaperSheet.tsx";
import { Terrain } from "./nature/Terrain.tsx";
import { Trees } from "./nature/Trees.tsx";

type WorldProps = { readonly data: Promise<ModelData>; readonly texts: MarginTexts };

export function World({ data, texts }: WorldProps) {
  const { city, terrain } = use(data);
  const base = modelBase();
  const range = useMemo(() => heightRange(terrain.values), [terrain]);
  const datum = groundDatum(range.min);
  const heightAt = useCallback((x: number, z: number) => sampleHeight(terrain, x, z), [terrain]);

  const layers = useMemo(
    () => ({
      green: city.nature.green.map(({ ring }) => ring),
      water: city.nature.water,
      streets: groundStreets(city.streets),
    }),
    [city.nature, city.streets],
  );
  const ground = useGroundTexture(base.rect, layers, GROUND_STYLE);
  const ordinary = useMemo(() => {
    const buildings = replacedBuildings();
    const streets = replacedStreets();
    return {
      buildings: city.buildings.filter((building) => !buildings.has(building.id)),
      streets: city.streets.filter((street) => !streets.has(street.id)),
    };
  }, [city.buildings, city.streets]);
  const entries = useMemo(() => {
    const site = createSite(city, heightAt);
    return LANDMARKS.map((landmark) => ({ landmark, model: landmark.model(site) }));
  }, [city, heightAt]);
  const places = useMemo(
    () =>
      new Map(
        entries.map(({ landmark, model }) => {
          const box = modelBox(model, heightAt);
          return [landmark.id, { ...box, bottom: box.bottom - datum, top: box.top - datum }] as const;
        }),
      ),
    [entries, heightAt, datum],
  );
  const placements = useMemo(
    () => markerPlacements(entries, heightAt, markerStyle.liftM),
    [entries, heightAt],
  );

  useEffect(() => {
    exposeTestHook("groundAt", (x, z) => heightAt(x, z) - datum);
  }, [heightAt, datum]);

  return (
    <>
      <group name="world" position={[0, -datum, 0]}>
        <PaperSheet rect={base.rect} level={datum - base.thickness} />
        <MarginFurniture rect={base.rect} level={datum - base.thickness} texts={texts} />
        <Terrain map={terrain} rect={base.rect} bottom={datum - base.thickness} ground={ground} />
        <Trees nature={city.nature} heightAt={heightAt} />
        <StreetLabels streets={city.streets} heightAt={heightAt} />
        <Buildings buildings={ordinary.buildings} heightAt={heightAt} />
        <CityWalls walls={city.walls} heightAt={heightAt} />
        <Bridges streets={ordinary.streets} heightAt={heightAt} />
        <Landmarks entries={entries} heightAt={heightAt} />
        <Markers placements={placements} />
      </group>
      <CameraRig
        centerY={heightAt(base.centerX, base.centerZ) - datum}
        top={range.max - datum}
        places={places}
      />
    </>
  );
}

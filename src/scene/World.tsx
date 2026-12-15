import { use, useCallback, useEffect, useMemo } from "react";
import { cropCity } from "../domain/city/crop.ts";
import { LANDMARKS, createSite, replacedBuildings, replacedStreets } from "../domain/landmarks/catalogue.ts";
import { modelBox } from "../domain/landmarks/shapes.ts";
import { MODEL_DISC, discBounds, groundDatum, insideDisc, modelBase } from "../domain/model/area.ts";
import { heightRange, sampleHeight } from "../domain/terrain/heightmap.ts";
import type { ModelData } from "../data/model-data.ts";
import { exposeTestHook } from "../platform/test-hooks.ts";
import { markerStyle } from "../theme/tokens.ts";
import { CameraRig } from "./camera/CameraRig.tsx";
import { Bridges } from "./city/Bridges.tsx";
import { Buildings } from "./city/Buildings.tsx";
import { StreetLabels } from "./cartography/StreetLabels.tsx";
import { CityWalls } from "./city/CityWalls.tsx";
import { Landmarks } from "./landmarks/Landmarks.tsx";
import { Markers } from "./landmarks/Markers.tsx";
import { markerPlacements } from "./landmarks/markers.ts";
import { GROUND_STYLE, groundStreets } from "./nature/groundStyle.ts";
import { useGroundTexture } from "./nature/groundTexture.ts";
import { BaseShadow } from "./nature/BaseShadow.tsx";
import { Railings } from "./street/Railings.tsx";
import { StreetLamps } from "./street/StreetLamps.tsx";
import { Terrain } from "./nature/Terrain.tsx";
import { Trees } from "./nature/Trees.tsx";
import { Life } from "./life/Life.tsx";

type WorldProps = { readonly data: Promise<ModelData> };

const TERRAIN_RINGS = 90;
const TERRAIN_SEGMENTS = 384;
const keepTree = (point: readonly [number, number]) => insideDisc(MODEL_DISC, point, 2);

export function World({ data }: WorldProps) {
  const { city, terrain } = use(data);
  const base = modelBase();
  const rect = useMemo(() => discBounds(MODEL_DISC), []);
  const cropped = useMemo(() => cropCity(city, MODEL_DISC), [city]);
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
  const ground = useGroundTexture(rect, layers, GROUND_STYLE);
  const ordinary = useMemo(() => {
    const buildings = replacedBuildings();
    const streets = replacedStreets();
    return {
      buildings: cropped.buildings.filter((building) => !buildings.has(building.id)),
      streets: cropped.streets.filter((street) => !streets.has(street.id)),
    };
  }, [cropped]);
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
  const living = useMemo(
    () => ({
      nests: entries.flatMap(({ model }) => model.nests),
      flags: entries.flatMap(({ model }) => model.flags),
    }),
    [entries],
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
        <BaseShadow disc={MODEL_DISC} level={datum - base.thickness} />
        <Terrain
          map={terrain}
          disc={MODEL_DISC}
          rect={rect}
          bottom={datum - base.thickness}
          rings={TERRAIN_RINGS}
          segments={TERRAIN_SEGMENTS}
          ground={ground}
        />
        <Trees nature={city.nature} heightAt={heightAt} keep={keepTree} />
        <StreetLabels streets={cropped.streets} heightAt={heightAt} />
        <StreetLamps streets={cropped.streets} buildings={cropped.buildings} heightAt={heightAt} />
        <Railings viewpoints={city.viewpoints} walls={cropped.walls} heightAt={heightAt} />
        <Buildings buildings={ordinary.buildings} heightAt={heightAt} />
        <CityWalls walls={cropped.walls} heightAt={heightAt} />
        <Bridges streets={ordinary.streets} heightAt={heightAt} />
        <Landmarks entries={entries} heightAt={heightAt} />
        <Markers placements={placements} />
        <Life
          streets={cropped.streets}
          walled={city.walledArea}
          signals={city.signals}
          heightAt={heightAt}
          nests={living.nests}
          flags={living.flags}
          datum={datum}
          cloudLevel={range.max}
        />
      </group>
      <CameraRig
        centerY={heightAt(base.centerX, base.centerZ) - datum}
        top={range.max - datum}
        places={places}
      />
    </>
  );
}

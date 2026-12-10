import { use, useCallback, useEffect, useMemo } from "react";
import { groundDatum, modelBase } from "../domain/model/area.ts";
import { heightRange, sampleHeight } from "../domain/terrain/heightmap.ts";
import { draft, palette } from "../theme/tokens.ts";
import type { ModelData } from "../data/model-data.ts";
import { exposeTestHook } from "../platform/test-hooks.ts";
import { CameraRig } from "./camera/CameraRig.tsx";
import { Buildings } from "./city/Buildings.tsx";
import { CityWalls } from "./city/CityWalls.tsx";
import { Streets } from "./city/Streets.tsx";
import { useGroundTexture } from "./nature/groundTexture.ts";
import { Terrain } from "./nature/Terrain.tsx";

const GROUND_COLORS = { paper: palette.paper, green: draft.green, water: draft.water };

type WorldProps = { readonly data: Promise<ModelData> };

export function World({ data }: WorldProps) {
  const { city, terrain } = use(data);
  const base = modelBase();
  const range = useMemo(() => heightRange(terrain.values), [terrain]);
  const datum = groundDatum(range.min);
  const heightAt = useCallback((x: number, z: number) => sampleHeight(terrain, x, z), [terrain]);

  const layers = useMemo(
    () => ({ green: city.nature.green.map(({ ring }) => ring), water: city.nature.water }),
    [city.nature],
  );
  const ground = useGroundTexture(base.rect, layers, GROUND_COLORS);

  useEffect(() => {
    exposeTestHook("groundAt", (x, z) => heightAt(x, z) - datum);
  }, [heightAt, datum]);

  return (
    <>
      <group name="world" position={[0, -datum, 0]}>
        <Terrain map={terrain} rect={base.rect} bottom={datum - base.thickness} ground={ground} />
        <Streets streets={city.streets} heightAt={heightAt} />
        <Buildings buildings={city.buildings} heightAt={heightAt} />
        <CityWalls walls={city.walls} heightAt={heightAt} />
      </group>
      <CameraRig centerY={heightAt(base.centerX, base.centerZ) - datum} top={range.max - datum} />
    </>
  );
}

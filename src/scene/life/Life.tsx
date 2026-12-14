import { useEffect, useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import type { Ring } from "../../domain/geo/polygon.ts";
import type { LandmarkId } from "../../domain/landmarks/catalogue.ts";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { DRIVERS, WALKERS, populate } from "../../domain/life/inhabitants.ts";
import { buildNetwork } from "../../domain/life/network.ts";
import { storkResidents, travellerResidents } from "../../domain/life/residents.ts";
import { settleStorks } from "../../domain/life/storks.ts";
import { driveways, walkways } from "../../domain/life/ways.ts";
import { pointInRing } from "../../domain/geo/polygon.ts";
import { MODEL_DISC } from "../../domain/model/area.ts";
import { useAppStore } from "../../state/store.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { Clouds } from "./Clouds.tsx";
import { Crowd } from "./Crowd.tsx";
import { Flags } from "./Flags.tsx";
import { LifeClock } from "./LifeClock.tsx";
import { SelectedMarker } from "./SelectedMarker.tsx";
import { Storks } from "./Storks.tsx";
import { carGeometry, headGeometry, personGeometry } from "./figures.ts";

export type NestSpot = { readonly spot: Spot; readonly home: LandmarkId };

type LifeProps = {
  readonly streets: readonly Street[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
  readonly nests: readonly NestSpot[];
  readonly flags: readonly Spot[];
  readonly datum: number;
  readonly cloudLevel: number;
};

const WALKER_REACH_M = 1.6;
const DRIVER_REACH_M = 2.8;

export function Life({ streets, walled, heightAt, nests, flags, datum, cloudLevel }: LifeProps) {
  const setResidents = useAppStore((state) => state.setResidents);
  const walkers = useMemo(() => {
    const network = buildNetwork(walkways(streets, heightAt), heightAt);
    return populate(network, { ...WALKERS, favour: (point) => pointInRing(point, walled) });
  }, [streets, walled, heightAt]);
  const drivers = useMemo(
    () => populate(buildNetwork(driveways(streets, walled), heightAt), DRIVERS),
    [streets, walled, heightAt],
  );
  const storks = useMemo(() => settleStorks(nests.map((nest) => nest.spot)), [nests]);
  const geometries = useMemo(
    () => ({ person: personGeometry(), head: headGeometry(), car: carGeometry(lifeStyle.outline) }),
    [],
  );
  const accent = useMemo(() => ({ geometry: geometries.head, color: lifeStyle.skin }), [geometries]);

  useEffect(() => {
    setResidents([
      ...travellerResidents("walker", walkers),
      ...travellerResidents("driver", drivers),
      ...storkResidents(
        storks,
        nests.map((nest) => nest.home),
      ),
    ]);
    return () => {
      setResidents([]);
    };
  }, [walkers, drivers, storks, nests, setResidents]);

  return (
    <group name="life">
      <LifeClock />
      <Crowd
        kind="walker"
        travellers={walkers}
        geometry={geometries.person}
        accent={accent}
        colors={lifeStyle.clothes}
        lane={0}
        reach={WALKER_REACH_M}
        datum={datum}
      />
      <Crowd
        kind="driver"
        travellers={drivers}
        geometry={geometries.car}
        colors={lifeStyle.cars}
        lane={lifeStyle.laneOffsetM}
        reach={DRIVER_REACH_M}
        datum={datum}
      />
      <Storks storks={storks} nests={nests.map((nest) => nest.spot)} datum={datum} />
      <Flags spots={flags} />
      <Clouds disc={MODEL_DISC} level={cloudLevel} datum={datum} />
      <SelectedMarker datum={datum} />
    </group>
  );
}

import { useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { pointInRing, type Ring } from "../../domain/geo/polygon.ts";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { CROSSERS, DRIVERS, VANS, WALKERS, populate } from "../../domain/life/inhabitants.ts";
import { buildNetwork } from "../../domain/life/network.ts";
import { placeSignals } from "../../domain/life/signals.ts";
import { settleStorks } from "../../domain/life/storks.ts";
import { DRIVING_PART_M, driveways, walkways } from "../../domain/life/ways.ts";
import { BRIDGE_STREET } from "../../domain/landmarks/bridge.ts";
import { MODEL_DISC } from "../../domain/model/area.ts";
import { useAppStore } from "../../state/store.ts";
import { fiestaStyle, lifeStyle } from "../../theme/tokens.ts";
import { trimGeometry } from "../fiesta/shapes.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { Clouds } from "./Clouds.tsx";
import { Crowd } from "./Crowd.tsx";
import { Flags } from "./Flags.tsx";
import { LifeClock } from "./LifeClock.tsx";
import { Storks } from "./Storks.tsx";
import { TrafficLights } from "../street/TrafficLights.tsx";
import {
  carGeometry,
  carGlassGeometry,
  headGeometry,
  personGeometry,
  vanGeometry,
  vanGlassGeometry,
} from "./figures.ts";

type LifeProps = {
  readonly streets: readonly Street[];
  readonly walled: Ring;
  readonly signals: readonly Vec2[];
  readonly heightAt: HeightAt;
  readonly nests: readonly Spot[];
  readonly flags: readonly Spot[];
  readonly datum: number;
  readonly cloudLevel: number;
};

export function Life({ streets, walled, signals, heightAt, nests, flags, datum, cloudLevel }: LifeProps) {
  const fiesta = useAppStore((state) => state.fiesta);
  const walkers = useMemo(() => {
    const network = buildNetwork(walkways(streets, heightAt), heightAt);
    const count = fiesta ? fiestaStyle.walkers : WALKERS.count;
    return [
      ...populate(network, { ...WALKERS, count, favour: (point) => pointInRing(point, walled) }),
      ...populate(network, { ...CROSSERS, through: BRIDGE_STREET }),
    ];
  }, [streets, walled, heightAt, fiesta]);
  const sash = useMemo(
    () => (fiesta ? { geometry: trimGeometry(), color: fiestaStyle.red } : undefined),
    [fiesta],
  );
  const traffic = useMemo(() => {
    const network = buildNetwork(driveways(streets, walled), heightAt, DRIVING_PART_M);
    const lights = placeSignals(network, signals);
    return {
      lights,
      cars: populate(network, DRIVERS, lights),
      vans: populate(network, VANS, lights),
    };
  }, [streets, walled, signals, heightAt]);
  const storks = useMemo(() => settleStorks(nests), [nests]);
  const geometries = useMemo(
    () => ({
      person: personGeometry(),
      head: headGeometry(),
      car: carGeometry(lifeStyle.outline),
      carGlass: carGlassGeometry(),
      van: vanGeometry(lifeStyle.outline),
      vanGlass: vanGlassGeometry(),
    }),
    [],
  );
  const accent = useMemo(() => ({ geometry: geometries.head, color: lifeStyle.skin }), [geometries]);
  const carGlass = useMemo(() => ({ geometry: geometries.carGlass, color: lifeStyle.glass }), [geometries]);
  const vanGlass = useMemo(() => ({ geometry: geometries.vanGlass, color: lifeStyle.glass }), [geometries]);

  return (
    <group name="life">
      <LifeClock />
      <Crowd
        name="walkers"
        travellers={walkers}
        geometry={geometries.person}
        accent={accent}
        colors={fiesta ? fiestaStyle.clothes : lifeStyle.clothes}
        lane={0}
        datum={datum}
        trim={sash}
        dodges={fiesta}
      />
      <Crowd
        name="drivers"
        travellers={traffic.cars}
        geometry={geometries.car}
        accent={carGlass}
        colors={lifeStyle.cars}
        lane={lifeStyle.laneOffsetM}
        outline={lifeStyle.vehicleOutline}
        datum={datum}
      />
      <Crowd
        name="vans"
        travellers={traffic.vans}
        geometry={geometries.van}
        accent={vanGlass}
        colors={lifeStyle.vans}
        lane={lifeStyle.laneOffsetM}
        outline={lifeStyle.vehicleOutline}
        datum={datum}
      />
      <TrafficLights signals={traffic.lights} datum={datum} />
      <Storks storks={storks} nests={nests} datum={datum} />
      <Flags spots={flags} />
      <Clouds disc={MODEL_DISC} level={cloudLevel} datum={datum} />
    </group>
  );
}

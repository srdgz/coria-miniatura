import { useEffect, useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { pointInRing, type Ring } from "../../domain/geo/polygon.ts";
import { openStreets, runRoute } from "../../domain/fiesta/encierro.ts";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { SAME_CROSSING_M, crossingsWith } from "../../domain/life/crossings.ts";
import { facadeIndex, type Facades } from "../../domain/life/facades.ts";
import { CROSSERS, DRIVERS, WALKERS, populate } from "../../domain/life/inhabitants.ts";
import { buildNetwork, type Link, type Walkway } from "../../domain/life/network.ts";
import { WALKING_PART_M, crossingSpots, crossingStreet, sidewalks } from "../../domain/life/sidewalks.ts";
import {
  SIGNAL_REACH_M,
  WALK_PHASE_S,
  entryStops,
  placeOn,
  placeSignals,
} from "../../domain/life/signals.ts";
import { settleStorks } from "../../domain/life/storks.ts";
import { drive, laneOffset, type Vehicle } from "../../domain/life/traffic.ts";
import { DRIVING_PART_M, driveways } from "../../domain/life/ways.ts";
import { BRIDGE_STREET } from "../../domain/landmarks/bridge.ts";
import { MODEL_DISC, insideDisc } from "../../domain/model/area.ts";
import { lifeClock } from "../../state/lifeClock.ts";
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
import { Zebras } from "../street/Zebras.tsx";
import { createMotion } from "./motion.ts";
import { carGeometry, carGlassGeometry, headGeometry, personGeometry } from "./figures.ts";

type LifeProps = {
  readonly streets: readonly Street[];
  readonly roads: readonly Street[];
  readonly footprints: readonly { readonly footprint: Ring }[];
  readonly walled: Ring;
  readonly signals: readonly Vec2[];
  readonly heightAt: HeightAt;
  readonly nests: readonly Spot[];
  readonly flags: readonly Spot[];
  readonly datum: number;
  readonly cloudLevel: number;
};

const ZEBRA_MARGIN_M = 1;
const EDGE_INSET_M = 3;
const onModel = (point: Vec2) => insideDisc(MODEL_DISC, point, EDGE_INSET_M);

function planRoads(allRoads: readonly Street[], walled: Ring, signals: readonly Vec2[], heightAt: HeightAt) {
  const network = buildNetwork(driveways(allRoads, walled), heightAt, DRIVING_PART_M, true);
  const lights = placeSignals(network, signals);
  const crossings = crossingsWith(signals);
  const zebras = crossings.map(({ point }) => placeOn(network, point));
  const widths = new Map(allRoads.map((street) => [street.id, street.width]));
  const widthAt = (link: number | undefined) =>
    link === undefined ? 0 : (widths.get(network.links[link]?.street ?? 0) ?? 0);
  const zones = crossings.map(({ point }, index) => ({
    point,
    reach: widthAt(zebras[index]?.link) / 2 + ZEBRA_MARGIN_M,
  }));
  const shown = lights.filter(({ position }) => onModel([position[0], position[2]]));
  const sideOf = (link: Link) => laneOffset(widths.get(link.street) ?? 0, link.oneway === true);
  return { network, lights, shown, crossings, zebras, zones, sideOf };
}

type Roads = ReturnType<typeof planRoads>;

export function Life({
  streets,
  roads: allRoads,
  footprints,
  walled,
  signals,
  heightAt,
  nests,
  flags,
  datum,
  cloudLevel,
}: LifeProps) {
  const facades = useMemo(() => facadeIndex(footprints.map(({ footprint }) => footprint)), [footprints]);
  const fiesta = useAppStore((state) => state.fiesta);
  const roads = useMemo(
    () =>
      planRoads(
        fiesta ? openStreets(allRoads, runRoute(allRoads, heightAt)) : allRoads,
        walled,
        signals,
        heightAt,
      ),
    [allRoads, walled, signals, heightAt, fiesta],
  );
  const storks = useMemo(() => settleStorks(nests), [nests]);

  return (
    <group name="life">
      <LifeClock />
      <Driving
        streets={streets}
        walled={walled}
        heightAt={heightAt}
        datum={datum}
        roads={roads}
        facades={facades}
      />
      <TrafficLights signals={roads.shown} datum={datum} />
      <Storks storks={storks} nests={nests} datum={datum} />
      <Flags spots={flags} />
      <Clouds disc={MODEL_DISC} level={cloudLevel} datum={datum} />
    </group>
  );
}

type DrivingProps = Pick<LifeProps, "streets" | "walled" | "heightAt" | "datum"> & {
  readonly roads: Roads;
  readonly facades: Facades;
};

function Driving(props: DrivingProps) {
  const { roads, facades } = props;
  const vehicles = useMemo(
    () =>
      drive(
        roads.network,
        [{ crowd: { ...DRIVERS, favour: onModel }, length: lifeStyle.carLengthM * lifeStyle.maxScale }],
        roads.lights,
        roads.zebras,
        roads.sideOf,
        facades,
      ),
    [roads, facades],
  );

  return <Pavements {...props} vehicles={vehicles} />;
}

type PavementsProps = DrivingProps & { readonly vehicles: readonly Vehicle[] };

function Pavements({ streets, walled, heightAt, datum, roads, facades, vehicles }: PavementsProps) {
  const ways = useMemo(
    () => sidewalks(streets, walled, roads.crossings, heightAt, facades),
    [streets, walled, roads, heightAt, facades],
  );

  return (
    <>
      <Inhabitants
        ways={ways}
        walled={walled}
        heightAt={heightAt}
        datum={datum}
        roads={roads}
        vehicles={vehicles}
      />
      <Crossings streets={streets} walled={walled} heightAt={heightAt} roads={roads} />
    </>
  );
}

type CrossingsProps = Pick<DrivingProps, "streets" | "walled" | "heightAt" | "roads">;

function Crossings({ streets, walled, heightAt, roads }: CrossingsProps) {
  const spots = useMemo(() => crossingSpots(streets, walled, roads.crossings), [streets, walled, roads]);
  return <Zebras spots={spots} heightAt={heightAt} />;
}

type InhabitantsProps = Pick<LifeProps, "walled" | "heightAt" | "datum"> & {
  readonly ways: readonly Walkway[];
  readonly roads: Roads;
  readonly vehicles: readonly Vehicle[];
};

function Inhabitants({ ways, walled, heightAt, datum, roads, vehicles }: InhabitantsProps) {
  const fiesta = useAppStore((state) => state.fiesta);
  const walkers = useMemo(() => {
    const network = buildNetwork(ways, heightAt, WALKING_PART_M);
    const offsets = new Map(
      roads.crossings.flatMap(({ point, signal }, index): [number, number][] => {
        if (!signal) return [];
        const light = roads.lights.find(
          ({ position }) =>
            Math.hypot(position[0] - point[0], position[2] - point[1]) <= SAME_CROSSING_M + SIGNAL_REACH_M,
        );
        return light === undefined ? [] : [[crossingStreet(index), light.offset + WALK_PHASE_S]];
      }),
    );
    const stopsFor = (steps: Parameters<typeof entryStops>[1]) => entryStops(network, steps, offsets);
    const count = fiesta ? fiestaStyle.walkers : WALKERS.count;
    return [
      ...populate(network, { ...WALKERS, count, favour: (point) => pointInRing(point, walled) }, stopsFor),
      ...populate(network, { ...CROSSERS, through: BRIDGE_STREET }, stopsFor),
    ];
  }, [ways, walled, heightAt, fiesta, roads]);
  const motion = useMemo(
    () => createMotion(walkers, vehicles, roads.lights, roads.zones),
    [walkers, vehicles, roads],
  );
  const fleet = useMemo(
    () => ({
      walkers: (time: number) => motion.walkersAt(time),
      cars: (time: number) => motion.vehiclesAt(time),
      walkerSeeds: walkers.map(({ seed }) => seed),
      carSeeds: vehicles.map(({ seed }) => seed),
    }),
    [motion, walkers, vehicles],
  );
  useEffect(() => {
    let next = 0;
    const advance = () => {
      if (!motion.prepare(lifeClock.seconds)) next = window.setTimeout(advance);
    };
    next = window.setTimeout(advance);
    return () => {
      window.clearTimeout(next);
    };
  }, [motion]);
  const sash = useMemo(
    () => (fiesta ? { geometry: trimGeometry(), color: fiestaStyle.red } : undefined),
    [fiesta],
  );
  const geometries = useMemo(
    () => ({
      person: personGeometry(),
      head: headGeometry(),
      car: carGeometry(lifeStyle.outline),
      carGlass: carGlassGeometry(),
    }),
    [],
  );
  const accent = useMemo(() => ({ geometry: geometries.head, color: lifeStyle.skin }), [geometries]);
  const carGlass = useMemo(() => ({ geometry: geometries.carGlass, color: lifeStyle.glass }), [geometries]);

  return (
    <>
      <Crowd
        name="walkers"
        seeds={fleet.walkerSeeds}
        posesAt={fleet.walkers}
        geometry={geometries.person}
        accent={accent}
        colors={fiesta ? fiestaStyle.clothes : lifeStyle.clothes}
        datum={datum}
        trim={sash}
        dodges={fiesta}
      />
      <Crowd
        name="drivers"
        seeds={fleet.carSeeds}
        posesAt={fleet.cars}
        shows={onModel}
        geometry={geometries.car}
        accent={carGlass}
        colors={lifeStyle.cars}
        outline={lifeStyle.vehicleOutline}
        datum={datum}
      />
    </>
  );
}

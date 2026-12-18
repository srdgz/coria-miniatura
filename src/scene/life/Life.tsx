import { useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { pointInRing, type Ring } from "../../domain/geo/polygon.ts";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { SAME_CROSSING_M, crossingsWith } from "../../domain/life/crossings.ts";
import { CROSSERS, DRIVERS, VANS, WALKERS, populate } from "../../domain/life/inhabitants.ts";
import { buildNetwork } from "../../domain/life/network.ts";
import { WALKING_PART_M, crossingSpots, crossingStreet, sidewalks } from "../../domain/life/sidewalks.ts";
import {
  SIGNAL_REACH_M,
  WALK_PHASE_S,
  entryStops,
  placeOn,
  placeSignals,
} from "../../domain/life/signals.ts";
import { settleStorks } from "../../domain/life/storks.ts";
import { drive, laneOffset } from "../../domain/life/traffic.ts";
import { DRIVING_PART_M, driveways } from "../../domain/life/ways.ts";
import { BRIDGE_STREET } from "../../domain/landmarks/bridge.ts";
import { MODEL_DISC, insideDisc } from "../../domain/model/area.ts";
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
  readonly roads: readonly Street[];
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

export function Life({
  streets,
  roads: allRoads,
  walled,
  signals,
  heightAt,
  nests,
  flags,
  datum,
  cloudLevel,
}: LifeProps) {
  const fiesta = useAppStore((state) => state.fiesta);
  const roads = useMemo(() => {
    const network = buildNetwork(driveways(allRoads, walled), heightAt, DRIVING_PART_M, true);
    const lights = placeSignals(network, signals);
    const crossings = crossingsWith(signals);
    const zebras = crossings.map(({ point }) => placeOn(network, point));
    const widths = new Map(allRoads.map((street) => [street.id, street.width]));
    const widthAt = (link: number | undefined) =>
      link === undefined ? 0 : (widths.get(network.links[link]?.street ?? 0) ?? 0);
    const vehicles = drive(
      network,
      [
        { crowd: { ...DRIVERS, favour: onModel }, length: lifeStyle.carLengthM * lifeStyle.vehicleMaxScale },
        { crowd: { ...VANS, favour: onModel }, length: lifeStyle.vanLengthM * lifeStyle.vehicleMaxScale },
      ],
      lights,
      zebras,
      (link) => laneOffset(widths.get(link.street) ?? 0, link.oneway === true),
    );
    const zones = crossings.map(({ point }, index) => ({
      point,
      reach: widthAt(zebras[index]?.link) / 2 + ZEBRA_MARGIN_M,
    }));
    const shown = lights.filter(({ position }) => onModel([position[0], position[2]]));
    return { lights, shown, crossings, vehicles, zones };
  }, [allRoads, walled, signals, heightAt]);
  const walkers = useMemo(() => {
    const network = buildNetwork(
      sidewalks(streets, walled, roads.crossings, heightAt),
      heightAt,
      WALKING_PART_M,
    );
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
  }, [streets, walled, heightAt, fiesta, roads]);
  const spots = useMemo(() => crossingSpots(streets, walled, roads.crossings), [streets, walled, roads]);
  const motion = useMemo(
    () => createMotion(walkers, roads.vehicles, roads.lights, roads.zones),
    [walkers, roads],
  );
  const drivers = DRIVERS.count;
  const fleet = useMemo(
    () => ({
      walkers: (time: number) => motion.walkersAt(time),
      cars: (time: number) => motion.vehiclesAt(time).slice(0, drivers),
      vans: (time: number) => motion.vehiclesAt(time).slice(drivers),
      walkerSeeds: walkers.map(({ seed }) => seed),
      carSeeds: roads.vehicles.slice(0, drivers).map(({ seed }) => seed),
      vanSeeds: roads.vehicles.slice(drivers).map(({ seed }) => seed),
    }),
    [motion, walkers, roads, drivers],
  );
  const sash = useMemo(
    () => (fiesta ? { geometry: trimGeometry(), color: fiestaStyle.red } : undefined),
    [fiesta],
  );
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
        maxScale={lifeStyle.vehicleMaxScale}
        shows={onModel}
        geometry={geometries.car}
        accent={carGlass}
        colors={lifeStyle.cars}
        outline={lifeStyle.vehicleOutline}
        datum={datum}
      />
      <Crowd
        name="vans"
        seeds={fleet.vanSeeds}
        posesAt={fleet.vans}
        maxScale={lifeStyle.vehicleMaxScale}
        shows={onModel}
        geometry={geometries.van}
        accent={vanGlass}
        colors={lifeStyle.vans}
        outline={lifeStyle.vehicleOutline}
        datum={datum}
      />
      <TrafficLights signals={roads.shown} datum={datum} />
      <Zebras spots={spots} heightAt={heightAt} />
      <Storks storks={storks} nests={nests} datum={datum} />
      <Flags spots={flags} />
      <Clouds disc={MODEL_DISC} level={cloudLevel} datum={datum} />
    </group>
  );
}

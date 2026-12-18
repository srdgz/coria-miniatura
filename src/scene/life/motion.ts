import type { Vec2 } from "../../domain/geo/polygon.ts";
import { travellerAt, type Traveller } from "../../domain/life/inhabitants.ts";
import { sampleAt, type Pose } from "../../domain/life/route.ts";
import type { Signal } from "../../domain/life/signals.ts";
import { busyZones, trafficAt, type Traffic, type Vehicle, type Zone } from "../../domain/life/traffic.ts";

export type Motion = {
  readonly walkersAt: (time: number) => readonly Pose[];
  readonly vehiclesAt: (time: number) => readonly Pose[];
};

export function createMotion(
  walkers: readonly Traveller[],
  vehicles: readonly Vehicle[],
  lights: readonly Signal[],
  zones: readonly Zone[],
): Motion {
  let walkTime = Number.NaN;
  let walkPoses: readonly Pose[] = [];
  let driveTime = Number.NaN;
  let drivePoses: readonly Pose[] = [];
  let traffic: Traffic | undefined;
  const walkersAt = (time: number) => {
    if (time !== walkTime) {
      walkPoses = walkers.map((walker) => travellerAt(walker, time));
      walkTime = time;
    }
    return walkPoses;
  };
  const busyAt = (time: number) =>
    busyZones(
      zones,
      walkersAt(time).map(({ position }): Vec2 => [position[0], position[2]]),
    );
  const vehiclesAt = (time: number) => {
    if (time !== driveTime) {
      const now = trafficAt(vehicles, lights, traffic, time, busyAt);
      drivePoses = vehicles.map((vehicle, index) => sampleAt(vehicle.path, now.travelled[index] as number));
      traffic = now;
      driveTime = time;
    }
    return drivePoses;
  };
  return { walkersAt, vehiclesAt };
}

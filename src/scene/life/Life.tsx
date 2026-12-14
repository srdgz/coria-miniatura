import { useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import { pointInRing, type Ring } from "../../domain/geo/polygon.ts";
import type { Spot } from "../../domain/landmarks/shapes.ts";
import { DRIVERS, WALKERS, populate } from "../../domain/life/inhabitants.ts";
import { buildNetwork } from "../../domain/life/network.ts";
import { settleStorks } from "../../domain/life/storks.ts";
import { driveways, walkways } from "../../domain/life/ways.ts";
import { MODEL_DISC } from "../../domain/model/area.ts";
import { lifeStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { Clouds } from "./Clouds.tsx";
import { Crowd } from "./Crowd.tsx";
import { Flags } from "./Flags.tsx";
import { LifeClock } from "./LifeClock.tsx";
import { Storks } from "./Storks.tsx";
import { carGeometry, headGeometry, personGeometry } from "./figures.ts";

type LifeProps = {
  readonly streets: readonly Street[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
  readonly nests: readonly Spot[];
  readonly flags: readonly Spot[];
  readonly datum: number;
  readonly cloudLevel: number;
};

export function Life({ streets, walled, heightAt, nests, flags, datum, cloudLevel }: LifeProps) {
  const walkers = useMemo(() => {
    const network = buildNetwork(walkways(streets, heightAt), heightAt);
    return populate(network, { ...WALKERS, favour: (point) => pointInRing(point, walled) });
  }, [streets, walled, heightAt]);
  const drivers = useMemo(
    () => populate(buildNetwork(driveways(streets, walled), heightAt), DRIVERS),
    [streets, walled, heightAt],
  );
  const storks = useMemo(() => settleStorks(nests), [nests]);
  const geometries = useMemo(
    () => ({ person: personGeometry(), head: headGeometry(), car: carGeometry(lifeStyle.outline) }),
    [],
  );
  const accent = useMemo(() => ({ geometry: geometries.head, color: lifeStyle.skin }), [geometries]);

  return (
    <group name="life">
      <LifeClock />
      <Crowd
        name="walkers"
        travellers={walkers}
        geometry={geometries.person}
        accent={accent}
        colors={lifeStyle.clothes}
        lane={0}
        datum={datum}
      />
      <Crowd
        name="drivers"
        travellers={drivers}
        geometry={geometries.car}
        colors={lifeStyle.cars}
        lane={lifeStyle.laneOffsetM}
        datum={datum}
      />
      <Storks storks={storks} nests={nests} datum={datum} />
      <Flags spots={flags} />
      <Clouds disc={MODEL_DISC} level={cloudLevel} datum={datum} />
    </group>
  );
}

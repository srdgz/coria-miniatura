import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, MeshBasicMaterial, Object3D, type InstancedMesh } from "three";
import { useFrame } from "@react-three/fiber";
import type { Building, Square, Street, Wall } from "../../domain/city/schema.ts";
import { ENCIERRO, runRoute } from "../../domain/fiesta/encierro.ts";
import { CAVA, routeFences } from "../../domain/fiesta/fences.ts";
import { SCARVES, balconies, scarfStrings, scarvesOn } from "../../domain/fiesta/scarves.ts";
import { TALANQUERA, seatsOf, talanqueraRuns } from "../../domain/fiesta/talanqueras.ts";
import { centroid, type Line, type Ring } from "../../domain/geo/polygon.ts";
import { useAppStore } from "../../state/store.ts";
import { MODEL_DISC, insideDisc } from "../../domain/model/area.ts";
import { fiestaStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { headGeometry, personGeometry } from "../life/figures.ts";
import { nightTint } from "../life/tint.ts";
import { Capazo } from "./Capazo.tsx";
import { Encierro } from "./Encierro.tsx";
import { Fences } from "./Fences.tsx";
import { StillFigures, type Layer, type Placed } from "./Figures.tsx";
import { ropeGeometry, scarfGeometry, talanqueraGeometry, torilGeometry, trimGeometry } from "./shapes.ts";

type FiestaProps = {
  readonly squares: readonly Square[];
  readonly streets: readonly Street[];
  readonly buildings: readonly Building[];
  readonly walls: readonly Wall[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
  readonly datum: number;
};

const SEATED_DROP_M = 0.5;
const TORIL_WIDTH_M = 4.6;
const dummy = new Object3D();
const closed = (ring: Ring): Line => [...ring, ...ring.slice(0, 1)];
const piecesOf = (line: Line): Ring[] =>
  line.slice(1).map((to, index) => [...line.slice(index, index + 1), to]);
const shown = (point: readonly [number, number]) => insideDisc(MODEL_DISC, point, 2);

export function FiestaLayer(props: FiestaProps) {
  const fiesta = useAppStore((state) => state.fiesta);
  return fiesta ? <Fiesta {...props} /> : null;
}

export function Fiesta({ squares, streets, buildings, walls, walled, heightAt, datum }: FiestaProps) {
  const runs = useMemo(() => talanqueraRuns(squares), [squares]);
  const route = useMemo(() => runRoute(streets, heightAt), [streets, heightAt]);
  const fences = useMemo(
    () =>
      routeFences({
        route,
        solids: [
          ...buildings.map(({ footprint }) => closed(footprint)),
          ...walls.map(({ outline }) => (outline.type === "ring" ? closed(outline.points) : outline.points)),
          ...runs.map(({ line }) => line),
        ],
        until: ENCIERRO.approach[0],
        yards: [CAVA],
        shows: shown,
      }),
    [route, buildings, walls, runs],
  );
  const solids = useMemo(
    () => [...buildings.map(({ footprint }) => footprint), ...fences.flatMap(piecesOf)],
    [buildings, fences],
  );
  const plaza = useMemo(() => squares.find(({ id }) => id === 84764898), [squares]);
  const spectators = useMemo(
    (): Placed[] =>
      seatsOf(runs).map(({ at: [x, z], lift, heading, seed }) => ({
        x,
        y: heightAt(x, z) + lift - SEATED_DROP_M,
        z,
        heading,
        seed,
      })),
    [runs, heightAt],
  );
  const dress = useMemo(
    (): Layer[] => [
      { geometry: personGeometry() },
      { geometry: headGeometry(), color: "#E8C9A6" },
      { geometry: trimGeometry(), color: fiestaStyle.red },
    ],
    [],
  );
  useEffect(
    () => () => {
      for (const { geometry } of dress) geometry.dispose();
    },
    [dress],
  );

  return (
    <group name="fiesta">
      <Talanqueras runs={runs} heightAt={heightAt} />
      <Fences fences={fences} walled={walled} heightAt={heightAt} />
      <StillFigures name="spectators" placed={spectators} layers={dress} colors={fiestaStyle.clothes} />
      <Scarves
        streets={streets}
        buildings={buildings}
        squares={squares}
        walled={walled}
        heightAt={heightAt}
      />
      <Toril heightAt={heightAt} toward={plaza === undefined ? [0, 0] : centroid(plaza.ring)} />
      <Encierro
        route={route}
        solids={solids}
        streets={streets}
        walled={walled}
        heightAt={heightAt}
        datum={datum}
        dress={dress}
      />
      {plaza !== undefined && <Capazo centre={centroid(plaza.ring)} heightAt={heightAt} dress={dress} />}
    </group>
  );
}

function Talanqueras({
  runs,
  heightAt,
}: {
  readonly runs: ReturnType<typeof talanqueraRuns>;
  readonly heightAt: HeightAt;
}) {
  const geometries = useMemo(
    () =>
      runs.map((run) =>
        talanqueraGeometry(run, heightAt, TALANQUERA, {
          bars: fiestaStyle.bars,
          panel: fiestaStyle.panel,
          seat: fiestaStyle.seat,
        }),
      ),
    [runs, heightAt],
  );
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  useEffect(
    () => () => {
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
    },
    [geometries, material],
  );
  useFrame(() => {
    nightTint(material.color);
  });
  return (
    <group name="talanqueras">
      {geometries.map((geometry, index) => (
        <mesh key={index} geometry={geometry} material={material} raycast={() => null} />
      ))}
    </group>
  );
}

type ScarvesProps = {
  readonly streets: readonly Street[];
  readonly buildings: readonly Building[];
  readonly squares: readonly Square[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
};

function Scarves({ streets, buildings, squares, walled, heightAt }: ScarvesProps) {
  const strings = useMemo(
    () => scarfStrings(streets, buildings, squares, walled).filter(({ at }) => shown(at)),
    [streets, buildings, squares, walled],
  );
  const hanging = useMemo(
    () =>
      strings.flatMap((string) => {
        const height = heightAt(...string.at) + SCARVES.heightM;
        const turn = Math.atan2(-string.across[1], string.across[0]);
        return scarvesOn(string).map(([x, z]) => ({ x, y: height, z, turn }));
      }),
    [strings, heightAt],
  );
  const hung = useMemo(
    () =>
      balconies(buildings, streets, walled)
        .filter(({ at }) => shown(at))
        .map(({ at: [x, z], heading }) => ({
          x,
          y: heightAt(x, z) + SCARVES.balcony.liftM,
          z,
          turn: heading,
        })),
    [buildings, streets, walled, heightAt],
  );
  const shapes = useMemo(() => ({ scarf: scarfGeometry(SCARVES.sizeM), rope: ropeGeometry() }), []);
  const cloth = useMemo(() => new MeshBasicMaterial({ color: fiestaStyle.red, side: DoubleSide }), []);
  const cord = useMemo(() => new MeshBasicMaterial({ color: fiestaStyle.rope }), []);
  const base = useMemo(() => ({ cloth: cloth.color.clone(), cord: cord.color.clone() }), [cloth, cord]);
  const scarves = useRef<InstancedMesh>(null);
  const ropes = useRef<InstancedMesh>(null);
  useEffect(
    () => () => {
      shapes.scarf.dispose();
      shapes.rope.dispose();
      cloth.dispose();
      cord.dispose();
    },
    [shapes, cloth, cord],
  );
  useLayoutEffect(() => {
    const scarfMesh = scarves.current;
    const ropeMesh = ropes.current;
    if (scarfMesh === null || ropeMesh === null) return;
    [...hanging, ...hung].forEach(({ x, y, z, turn }, index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, turn, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      scarfMesh.setMatrixAt(index, dummy.matrix);
    });
    strings.forEach(({ at: [x, z], across, span }, index) => {
      dummy.position.set(x, heightAt(x, z) + SCARVES.heightM + 0.02, z);
      dummy.rotation.set(0, Math.atan2(-across[1], across[0]), 0);
      dummy.scale.set(span, 1, 1);
      dummy.updateMatrix();
      ropeMesh.setMatrixAt(index, dummy.matrix);
    });
    scarfMesh.instanceMatrix.needsUpdate = true;
    ropeMesh.instanceMatrix.needsUpdate = true;
    scarfMesh.computeBoundingSphere();
    ropeMesh.computeBoundingSphere();
  }, [hanging, hung, strings, heightAt]);
  useFrame(() => {
    nightTint(cloth.color, base.cloth);
    nightTint(cord.color, base.cord);
  });
  return (
    <group name="scarves">
      <instancedMesh
        ref={scarves}
        args={[shapes.scarf, cloth, hanging.length + hung.length]}
        raycast={() => null}
      />
      <instancedMesh
        ref={ropes}
        args={[shapes.rope, cord, Math.max(1, strings.length)]}
        raycast={() => null}
      />
    </group>
  );
}

function Toril({
  heightAt,
  toward,
}: {
  readonly heightAt: HeightAt;
  readonly toward: readonly [number, number];
}) {
  const [x, z] = ENCIERRO.toril;
  const geometry = useMemo(() => torilGeometry(TORIL_WIDTH_M, fiestaStyle.toril, fiestaStyle.bars), []);
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(() => {
    nightTint(material.color);
  });
  return (
    <mesh
      name="toril"
      geometry={geometry}
      material={material}
      position={[x, heightAt(x, z), z]}
      rotation={[0, Math.atan2(toward[0] - x, toward[1] - z), 0]}
      raycast={() => null}
    />
  );
}

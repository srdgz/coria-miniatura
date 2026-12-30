import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BackSide, Color, MeshBasicMaterial, Object3D, type InstancedMesh } from "three";
import type { Street } from "../../domain/city/schema.ts";
import { eventsAt, fiestaMoment } from "../../domain/fiesta/calendar.ts";
import {
  ENCIERRO,
  herdAt,
  looseBullAt,
  looseRoute,
  runnerAt,
  runners,
  squeezed,
} from "../../domain/fiesta/encierro.ts";
import { pointInRing, type Ring } from "../../domain/geo/polygon.ts";
import { facadeIndex } from "../../domain/life/facades.ts";
import { buildNetwork } from "../../domain/life/network.ts";
import type { Path, Pose } from "../../domain/life/route.ts";
import { walkways } from "../../domain/life/ways.ts";
import { MODEL_DISC, insideDisc } from "../../domain/model/area.ts";
import { now } from "../../platform/clock.ts";
import { fiestaLive } from "../../state/fiestaLive.ts";
import { fiestaStyle, lifeStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { lifeScale } from "../life/scale.ts";
import { nightTint } from "../life/tint.ts";
import type { Layer } from "./Figures.tsx";
import { bullGeometry, steerGeometry } from "./shapes.ts";

type EncierroProps = {
  readonly route: Path;
  readonly solids: readonly Ring[];
  readonly streets: readonly Street[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
  readonly datum: number;
  readonly dress: readonly Layer[];
};

const dummy = new Object3D();
const HIDDEN = new Object3D();
HIDDEN.scale.setScalar(0);
HIDDEN.updateMatrix();

export function Encierro({ route, solids, streets, walled, heightAt, datum, dress }: EncierroProps) {
  const routes = useMemo(() => {
    const inner = buildNetwork(
      walkways(streets, heightAt).filter(({ line }) => line.every((point) => pointInRing(point, walled))),
      heightAt,
    );
    return { run: route, loose: looseRoute(inner) };
  }, [route, streets, walled, heightAt]);
  const room = useMemo(() => {
    const facades = facadeIndex(solids);
    return {
      steer: squeezed(facades, ENCIERRO.room.steer),
      runner: squeezed(facades, ENCIERRO.room.runner),
    };
  }, [solids]);
  const crowd = useMemo(() => runners(), []);
  const shapes = useMemo(
    () => ({
      bull: bullGeometry(fiestaStyle.bull, fiestaStyle.horn),
      steer: steerGeometry(fiestaStyle.steer, fiestaStyle.bull, fiestaStyle.bell),
    }),
    [],
  );
  const flat = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const ink = useMemo(() => new MeshBasicMaterial({ color: lifeStyle.outline, side: BackSide }), []);
  const people = useMemo(
    () =>
      dress.map(({ color }) =>
        color === undefined
          ? new MeshBasicMaterial({ vertexColors: true })
          : new MeshBasicMaterial({ color }),
      ),
    [dress],
  );
  const bases = useMemo(() => dress.map(({ color }) => new Color(color ?? "#FFFFFF")), [dress]);
  const bull = useRef<InstancedMesh>(null);
  const bullHull = useRef<InstancedMesh>(null);
  const steers = useRef<InstancedMesh>(null);
  const steerHulls = useRef<InstancedMesh>(null);
  const runnerMeshes = useRef<(InstancedMesh | null)[]>([]);

  useEffect(
    () => () => {
      shapes.bull.dispose();
      shapes.steer.dispose();
      flat.dispose();
      ink.dispose();
      for (const material of people) material.dispose();
      fiestaLive.bull = null;
    },
    [shapes, flat, ink, people],
  );
  useEffect(() => {
    const body = runnerMeshes.current[0];
    if (body === undefined || body === null) return;
    const tone = new Color();
    crowd.forEach(({ seed }, index) => {
      body.setColorAt(index, tone.set(fiestaStyle.clothes[seed % fiestaStyle.clothes.length] as string));
    });
    if (body.instanceColor !== null) body.instanceColor.needsUpdate = true;
  }, [crowd]);

  useFrame(({ camera }) => {
    nightTint(flat.color);
    people.forEach((material, index) => {
      nightTint(material.color, bases[index]);
    });
    const events = eventsAt(fiestaMoment(now()));
    const herd = events.run === null ? null : herdAt(routes.run, events.run, room.steer);
    const loose = events.loose === null ? null : looseBullAt(routes.loose, events.loose);
    const leader = herd?.bull ?? loose;
    fiestaLive.bull = leader?.position ?? null;
    const put = (
      mesh: InstancedMesh | null,
      hull: InstancedMesh | null,
      index: number,
      pose: Pose | null | undefined,
      outline: number,
    ) => {
      if (mesh === null) return;
      if (
        pose === null ||
        pose === undefined ||
        !insideDisc(MODEL_DISC, [pose.position[0], pose.position[2]], 2)
      ) {
        mesh.setMatrixAt(index, HIDDEN.matrix);
        hull?.setMatrixAt(index, HIDDEN.matrix);
        return;
      }
      const [x, y, z] = pose.position;
      const scale = lifeScale(
        camera.position.distanceTo(dummy.position.set(x, y - datum, z)),
        lifeStyle.scaleDistanceM,
        lifeStyle.maxScale,
      );
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, pose.heading, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (hull === null) return;
      dummy.scale.setScalar(scale * outline);
      dummy.updateMatrix();
      hull.setMatrixAt(index, dummy.matrix);
    };
    put(bull.current, bullHull.current, 0, leader, lifeStyle.vehicleOutline.scale);
    for (let index = 0; index < ENCIERRO.cabestros.length; index += 1)
      put(steers.current, steerHulls.current, index, herd?.cabestros[index], lifeStyle.vehicleOutline.scale);
    const elapsed = events.run;
    crowd.forEach((runner, index) => {
      const pose = elapsed === null ? null : runnerAt(routes.run, runner, elapsed, room.runner);
      for (const mesh of runnerMeshes.current) put(mesh, null, index, pose, 1);
    });
    for (const mesh of [
      bull.current,
      bullHull.current,
      steers.current,
      steerHulls.current,
      ...runnerMeshes.current,
    ])
      if (mesh !== null) mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="encierro">
      <instancedMesh ref={bullHull} args={[shapes.bull, ink, 1]} frustumCulled={false} raycast={() => null} />
      <instancedMesh ref={bull} args={[shapes.bull, flat, 1]} frustumCulled={false} raycast={() => null} />
      <instancedMesh
        ref={steerHulls}
        args={[shapes.steer, ink, ENCIERRO.cabestros.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      <instancedMesh
        ref={steers}
        args={[shapes.steer, flat, ENCIERRO.cabestros.length]}
        frustumCulled={false}
        raycast={() => null}
      />
      {dress.map(({ geometry }, index) => (
        <instancedMesh
          key={index}
          ref={(mesh) => {
            runnerMeshes.current[index] = mesh;
          }}
          args={[geometry, people[index], crowd.length]}
          frustumCulled={false}
          raycast={() => null}
        />
      ))}
    </group>
  );
}

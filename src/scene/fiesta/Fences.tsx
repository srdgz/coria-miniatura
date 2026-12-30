import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshBasicMaterial, type Mesh } from "three";
import { eventsAt, fiestaMoment } from "../../domain/fiesta/calendar.ts";
import { LASTING, isInside } from "../../domain/fiesta/fences.ts";
import type { Line, Ring } from "../../domain/geo/polygon.ts";
import { now } from "../../platform/clock.ts";
import { fiestaStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { nightTint } from "../life/tint.ts";
import { fenceGeometry } from "./shapes.ts";

type FencesProps = {
  readonly fences: readonly Line[];
  readonly walled: Ring;
  readonly heightAt: HeightAt;
};

export function Fences({ fences, walled, heightAt }: FencesProps) {
  const shapes = useMemo(() => {
    const build = (inner: boolean) =>
      fenceGeometry(
        [...fences.filter((line) => isInside(line, walled) === inner), ...(inner ? [] : LASTING)],
        heightAt,
        fiestaStyle.fence,
      );
    return { outer: build(false), inner: build(true) };
  }, [fences, walled, heightAt]);
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  const inner = useRef<Mesh>(null);
  useEffect(
    () => () => {
      shapes.outer.dispose();
      shapes.inner.dispose();
    },
    [shapes],
  );
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  useFrame(() => {
    nightTint(material.color);
    if (inner.current !== null) inner.current.visible = eventsAt(fiestaMoment(now())).loose === null;
  });

  return (
    <group name="fences">
      <mesh geometry={shapes.outer} material={material} raycast={() => null} />
      <mesh ref={inner} geometry={shapes.inner} material={material} raycast={() => null} />
    </group>
  );
}

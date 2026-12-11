import type { BufferGeometry } from "three";
import type { LandmarkModel, Solid } from "../../domain/landmarks/shapes.ts";
import { landmarkTones } from "../../theme/tokens.ts";
import { prismGeometry, type ExtrudedProfile, type HeightAt, type Prism } from "./builders.ts";

function solidPrism(solid: Solid): Prism {
  return {
    outer: solid.outer,
    holes: solid.holes,
    bottom: () => solid.bottom,
    top: () => solid.eave,
    ...(solid.roof.length === 0 ? {} : { roof: solid.roof }),
    ...(solid.windows ? { facade: { base: solid.bottom, eave: solid.eave } } : {}),
    colors: { wall: landmarkTones[solid.wall], roof: landmarkTones[solid.top] },
  };
}

export const PAVING_SINK_M = 0.6;

export function landmarkGeometry(model: LandmarkModel, heightAt: HeightAt): BufferGeometry {
  const pavings: Prism[] = model.pavings.map((paving) => ({
    outer: paving.outer,
    holes: [],
    bottom: (x, z) => heightAt(x, z) - PAVING_SINK_M,
    top: (x, z) => heightAt(x, z) + paving.lift,
    colors: { wall: landmarkTones[paving.tone], roof: landmarkTones[paving.tone] },
  }));
  const profiles: ExtrudedProfile[] = model.profiles.map((profile) => ({
    outline: profile.outline,
    holes: profile.holes,
    origin: profile.origin,
    direction: profile.direction,
    depth: profile.depth,
    color: landmarkTones[profile.tone],
  }));
  return prismGeometry([...model.solids.map(solidPrism), ...pavings], undefined, profiles);
}

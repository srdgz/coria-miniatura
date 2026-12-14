import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Box3, Vector3 } from "three";
import {
  overviewFraming,
  placeElevationDeg,
  placeFraming,
  type PlaceFraming,
} from "../../domain/camera/framing.ts";
import { cameraLimits } from "../../domain/camera/limits.ts";
import type { LandmarkId } from "../../domain/landmarks/catalogue.ts";
import type { Box } from "../../domain/landmarks/shapes.ts";
import { MODEL_DISC, discBounds } from "../../domain/model/area.ts";
import { prefersReducedMotion } from "../../platform/media.ts";
import { exposeTestHook, isTestMode, type Triple } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { camera } from "../../theme/tokens.ts";
import { positionOf } from "../life/positions.ts";

type CameraRigProps = {
  readonly centerY: number;
  readonly top: number;
  readonly places: ReadonlyMap<LandmarkId, Box>;
};

const DEG_TO_RAD = Math.PI / 180;
const ZOOM_STEP = 0.25;
const FOLLOW_DISTANCE_M = 150;
const FOLLOW_POLAR_RAD = 0.62;
const SCREEN_UP = new Vector3(1, -1, 1);

const triple = (vector: Vector3): Triple => [vector.x, vector.y, vector.z];

export function CameraRig({ centerY, top, places }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const placed = useRef(false);
  const released = useRef(false);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const open = useAppStore((state) => state.openLandmark);
  const exploring = useAppStore((state) => state.exploring);
  const setExploring = useAppStore((state) => state.setExploring);
  const viewRequest = useAppStore((state) => state.viewRequest);
  const following = useAppStore((state) => state.following);
  const selectedLife = useAppStore((state) => state.selectedLife);
  const instant = useMemo(() => isTestMode() || prefersReducedMotion(), []);
  const rect = useMemo(() => discBounds(MODEL_DISC), []);
  const sheet = useMemo(
    () => ({
      width: rect.maxX - rect.minX,
      depth: rect.maxZ - rect.minZ,
      centerX: MODEL_DISC.centerX,
      centerZ: MODEL_DISC.centerZ,
    }),
    [rect],
  );

  const aspect = width / Math.max(height, 1);
  const overview = useMemo(() => {
    const angles = aspect < 1 ? camera.portrait : camera;
    return overviewFraming({
      ...sheet,
      fovDeg: camera.fovDeg,
      margin: camera.margin,
      elevationDeg: angles.elevationDeg,
      azimuthDeg: angles.azimuthDeg,
      centerY,
      bottom: 0,
      top,
      aspect,
    });
  }, [sheet, centerY, top, aspect]);
  const limits = useMemo(() => {
    const [px, py, pz] = overview.position;
    const [tx, ty, tz] = overview.target;
    return cameraLimits({ ...rect, top, overviewDistance: Math.hypot(px - tx, py - ty, pz - tz) });
  }, [rect, overview, top]);

  useEffect(() => {
    const current = controls.current;
    if (current === null) return;
    current.setBoundary(new Box3(new Vector3(...limits.boundary.min), new Vector3(...limits.boundary.max)));
    exposeTestHook("lookAt", async (position, target) => {
      await current.setLookAt(...position, ...target, false);
    });
    exposeTestHook("camera", () => ({
      position: triple(current.getPosition(new Vector3())),
      target: triple(current.getTarget(new Vector3())),
      focal: triple(current.getFocalOffset(new Vector3()).multiply(SCREEN_UP)),
    }));
  }, [limits]);

  useEffect(() => {
    const current = controls.current;
    if (current === null) return;
    if (released.current) {
      released.current = false;
      return;
    }
    const box = open === null ? undefined : places.get(open);
    const view: PlaceFraming =
      box === undefined
        ? { ...overview, focal: [0, 0] }
        : placeFraming({
            box,
            fovDeg: camera.fovDeg,
            aspect,
            elevationDeg: placeElevationDeg(box, camera.place.elevationDeg, camera.place.flatElevationDeg),
            azimuthDeg: (aspect < 1 ? camera.portrait : camera).azimuthDeg,
            margin: exploring ? camera.place.closeMargin : camera.place.margin,
            minDistance: exploring ? limits.minDistance : camera.place.minDistanceM,
            covered: useAppStore.getState().coveredView,
          });
    const animate = placed.current && !instant;
    placed.current = true;
    void current.setFocalOffset(view.focal[0], -view.focal[1], 0, animate);
    void current.setLookAt(...view.position, ...view.target, animate);
  }, [overview, limits, aspect, open, exploring, places, instant]);

  useEffect(() => {
    const current = controls.current;
    if (current === null || viewRequest === null) return;
    const animate = !instant;
    if (viewRequest.kind === "reset") {
      void current.setFocalOffset(0, 0, 0, animate);
      void current.setLookAt(...overview.position, ...overview.target, animate);
      return;
    }
    const step = current.distance * ZOOM_STEP;
    void current.dolly(viewRequest.kind === "zoom-in" ? step : -step, animate);
  }, [viewRequest, overview, instant]);

  useEffect(() => {
    const current = controls.current;
    if (current === null || !following || selectedLife === null) return;
    const position = positionOf(selectedLife);
    if (position === undefined) return;
    const animate = !instant;
    void current.setFocalOffset(0, 0, 0, animate);
    void current.moveTo(position.x, position.y, position.z, animate);
    void current.dollyTo(Math.min(current.distance, FOLLOW_DISTANCE_M), animate);
    void current.rotatePolarTo(Math.min(current.polarAngle, FOLLOW_POLAR_RAD), animate);
  }, [following, selectedLife, instant]);

  useFrame((_, delta) => {
    const current = controls.current;
    if (current === null) return;
    if (following && selectedLife !== null) {
      const position = positionOf(selectedLife);
      if (position !== undefined) void current.moveTo(position.x, position.y, position.z, !instant);
    }
    if (!exploring || instant) return;
    void current.rotate(delta * camera.place.orbitDegPerSecond * DEG_TO_RAD, 0, true);
  });

  return (
    <CameraControls
      ref={controls}
      makeDefault
      smoothTime={camera.place.smoothTime}
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      minPolarAngle={limits.minPolarAngle}
      maxPolarAngle={limits.maxPolarAngle}
      onStart={() => {
        if (!useAppStore.getState().exploring) return;
        released.current = true;
        setExploring(false);
      }}
    />
  );
}

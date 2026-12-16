import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Box3, Vector2, Vector3, type Object3D } from "three";
import {
  chapterAngles,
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

type CameraRigProps = {
  readonly centerY: number;
  readonly top: number;
  readonly places: ReadonlyMap<LandmarkId, Box>;
};

const DEG_TO_RAD = Math.PI / 180;
const ZOOM_STEP = 0.25;
const MOVE_STEP = 0.12;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 24;
const TAP_SLOP_PX = 10;
const SCREEN_UP = new Vector3(1, -1, 1);

const triple = (vector: Vector3): Triple => [vector.x, vector.y, vector.z];

function insideLife(object: Object3D): boolean {
  for (let current: Object3D | null = object; current !== null; current = current.parent)
    if (current.name === "life") return true;
  return false;
}

export function CameraRig({ centerY, top, places }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const placed = useRef(false);
  const released = useRef(false);
  const width = useThree((state) => state.size.width);
  const element = useThree((state) => state.gl.domElement);
  const scene = useThree((state) => state.scene);
  const viewer = useThree((state) => state.camera);
  const raycaster = useThree((state) => state.raycaster);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);
  const open = useAppStore((state) => state.openLandmark);
  const exploring = useAppStore((state) => state.exploring);
  const chapter = useAppStore((state) => state.placeChapter);
  const setExploring = useAppStore((state) => state.setExploring);
  const viewRequest = useAppStore((state) => state.viewRequest);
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
      invalidate();
    });
    exposeTestHook("camera", () => ({
      position: triple(current.getPosition(new Vector3())),
      target: triple(current.getTarget(new Vector3())),
      focal: triple(current.getFocalOffset(new Vector3()).multiply(SCREEN_UP)),
    }));
  }, [limits, invalidate]);

  useEffect(() => {
    const current = controls.current;
    if (current === null) return;
    if (released.current) {
      released.current = false;
      return;
    }
    const box = open === null ? undefined : places.get(open);
    const angles =
      box === undefined
        ? null
        : chapterAngles(
            {
              azimuthDeg: (aspect < 1 ? camera.portrait : camera).azimuthDeg,
              elevationDeg: placeElevationDeg(box, camera.place.elevationDeg, camera.place.flatElevationDeg),
            },
            exploring ? 0 : chapter,
            camera.place.chapterSwing,
          );
    const view: PlaceFraming =
      box === undefined || angles === null
        ? { ...overview, focal: [0, 0] }
        : placeFraming({
            box,
            fovDeg: camera.fovDeg,
            aspect,
            elevationDeg: angles.elevationDeg,
            azimuthDeg: angles.azimuthDeg,
            margin: exploring ? camera.place.closeMargin : camera.place.margin,
            minDistance: exploring ? limits.minDistance : camera.place.minDistanceM,
            covered: useAppStore.getState().coveredView,
          });
    const animate = placed.current && !instant;
    placed.current = true;
    void current.setFocalOffset(view.focal[0], -view.focal[1], 0, animate);
    void current.setLookAt(...view.position, ...view.target, animate);
  }, [overview, limits, aspect, open, exploring, chapter, places, instant]);

  useEffect(() => {
    const current = controls.current;
    if (current === null || viewRequest === null) return;
    const animate = !instant;
    if (viewRequest.kind === "reset") {
      void current.setFocalOffset(0, 0, 0, animate);
      void current.setLookAt(...overview.position, ...overview.target, animate);
      return;
    }
    if (viewRequest.kind === "focus") {
      void current.moveTo(...viewRequest.target, animate);
      void current.dollyTo(Math.min(current.distance, viewRequest.distance), animate);
      return;
    }
    if (viewRequest.kind === "move") {
      const step = current.distance * MOVE_STEP;
      void current.truck(viewRequest.right * step, 0, animate);
      void current.forward(viewRequest.forward * step, animate);
      return;
    }
    const step = current.distance * ZOOM_STEP;
    void current.dolly(viewRequest.kind === "zoom-in" ? step : -step, animate);
  }, [viewRequest, overview, instant]);

  useEffect(() => {
    const pointer = new Vector2();
    const centerAt = (clientX: number, clientY: number) => {
      const current = controls.current;
      if (current === null) return;
      const rect = element.getBoundingClientRect();
      pointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, viewer);
      const hit = raycaster
        .intersectObjects(scene.children, true)
        .find(({ object }) => object.visible && !insideLife(object));
      if (hit === undefined) return;
      void current.moveTo(hit.point.x, hit.point.y, hit.point.z, !instant);
    };
    let down = { x: 0, y: 0 };
    let lastTap = { time: -Infinity, x: 0, y: 0 };
    const onDoubleClick = (event: MouseEvent) => {
      centerAt(event.clientX, event.clientY);
    };
    const onPointerDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > TAP_SLOP_PX) return;
      const close = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < DOUBLE_TAP_PX;
      if (event.timeStamp - lastTap.time < DOUBLE_TAP_MS && close) {
        lastTap = { time: -Infinity, x: 0, y: 0 };
        centerAt(event.clientX, event.clientY);
        return;
      }
      lastTap = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    };
    element.addEventListener("dblclick", onDoubleClick);
    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointerup", onPointerUp);
    return () => {
      element.removeEventListener("dblclick", onDoubleClick);
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointerup", onPointerUp);
    };
  }, [element, scene, viewer, raycaster, instant]);

  useFrame((_, delta) => {
    if (!exploring || instant) return;
    void controls.current?.rotate(delta * camera.place.orbitDegPerSecond * DEG_TO_RAD, 0, true);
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

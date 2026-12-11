import { CameraControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Box3, Vector3 } from "three";
import { overviewFraming } from "../../domain/camera/framing.ts";
import { cameraLimits } from "../../domain/camera/limits.ts";
import { modelBase } from "../../domain/model/area.ts";
import { sheetBounds } from "../../domain/model/sheet.ts";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { camera } from "../../theme/tokens.ts";

type CameraRigProps = { readonly centerY: number; readonly top: number };

export function CameraRig({ centerY, top }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const base = modelBase();
  const sheet = useMemo(() => {
    const bounds = sheetBounds(base.rect);
    return {
      width: bounds.maxX - bounds.minX,
      depth: bounds.maxZ - bounds.minZ,
      centerX: (bounds.minX + bounds.maxX) / 2,
      centerZ: (bounds.minZ + bounds.maxZ) / 2,
    };
  }, [base]);

  const framing = useMemo(() => {
    const aspect = width / Math.max(height, 1);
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
  }, [sheet, centerY, top, width, height]);
  const limits = useMemo(() => {
    const [px, py, pz] = framing.position;
    const [tx, ty, tz] = framing.target;
    return cameraLimits({ ...base.rect, top, overviewDistance: Math.hypot(px - tx, py - ty, pz - tz) });
  }, [base, framing, top]);

  useEffect(() => {
    const current = controls.current;
    if (current === null) return;
    current.setBoundary(new Box3(new Vector3(...limits.boundary.min), new Vector3(...limits.boundary.max)));
    void current.setLookAt(...framing.position, ...framing.target, false);
    exposeTestHook("lookAt", async (position, target) => {
      await current.setLookAt(...position, ...target, false);
    });
  }, [framing, limits]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      minPolarAngle={limits.minPolarAngle}
      maxPolarAngle={limits.maxPolarAngle}
    />
  );
}

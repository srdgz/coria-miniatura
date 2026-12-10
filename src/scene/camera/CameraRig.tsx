import { CameraControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { overviewFraming } from "../../domain/camera/framing.ts";
import { modelBase } from "../../domain/model/area.ts";
import { camera } from "../../theme/tokens.ts";

const DEG_TO_RAD = Math.PI / 180;

export function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  useEffect(() => {
    const base = modelBase();
    const { position, target } = overviewFraming({
      ...base,
      ...camera,
      aspect: width / Math.max(height, 1),
    });
    void controls.current?.setLookAt(...position, ...target, false);
  }, [width, height]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={120}
      maxDistance={3200}
      minPolarAngle={10 * DEG_TO_RAD}
      maxPolarAngle={78 * DEG_TO_RAD}
    />
  );
}

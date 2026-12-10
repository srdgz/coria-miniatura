import { Canvas } from "@react-three/fiber";
import { camera } from "../theme/tokens.ts";
import { ModelBase } from "./base/ModelBase.tsx";
import { CameraRig } from "./camera/CameraRig.tsx";
import { ReadySignal } from "./ReadySignal.tsx";

export default function Experience() {
  return (
    <Canvas
      shadows
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: camera.fovDeg, near: 1, far: 20_000, position: [600, 700, 900] }}
    >
      <hemisphereLight args={["#FFF8EA", "#C9B48A", 1.4]} />
      <directionalLight position={[-500, 900, 400]} intensity={1.6} castShadow />
      <ModelBase />
      <CameraRig />
      <ReadySignal />
    </Canvas>
  );
}

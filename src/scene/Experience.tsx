import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useState } from "react";
import { loadModelData } from "../data/model-data.ts";
import { wantsFrameRate } from "../platform/frameRate.ts";
import { drawsOnDemand } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";
import { camera, lighting, nightStyle } from "../theme/tokens.ts";
import { ContextGuard } from "./ContextGuard.tsx";
import { DemandFrames } from "./DemandFrames.tsx";
import { FrameMeter } from "./FrameMeter.tsx";
import { NightFade } from "./night/NightFade.tsx";
import { QualityMonitor } from "./QualityMonitor.tsx";
import { ReadySignal } from "./ReadySignal.tsx";
import { ShaderWarmup } from "./ShaderWarmup.tsx";
import { World } from "./World.tsx";

const SHADOW_EXTENT_M = 650;

export default function Experience() {
  const dim = useAppStore((state) => state.lighting === "night" && state.quality === "flat");
  const scale = dim ? nightStyle.flatLight : 1;
  const [metered] = useState(wantsFrameRate);
  const [onDemand] = useState(drawsOnDemand);
  const [warm, setWarm] = useState(false);
  const onWarm = useCallback(() => {
    setWarm(true);
  }, []);
  const running = onDemand ? "demand" : "always";
  return (
    <Canvas
      frameloop={warm ? running : "never"}
      shadows="percentage"
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: camera.fovDeg, near: 2, far: 20_000, position: [900, 1100, 1400] }}
    >
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.hemisphere * scale]} />
      <directionalLight
        position={[...lighting.sunPosition]}
        intensity={lighting.sun * scale}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-camera-left={-SHADOW_EXTENT_M}
        shadow-camera-right={SHADOW_EXTENT_M}
        shadow-camera-top={SHADOW_EXTENT_M}
        shadow-camera-bottom={-SHADOW_EXTENT_M}
        shadow-camera-near={10}
        shadow-camera-far={3000}
      />
      <Suspense fallback={null}>
        <World data={loadModelData()} />
        <ReadySignal />
        <ContextGuard />
        {metered && <FrameMeter />}
        {onDemand && <DemandFrames />}
        <NightFade />
        <QualityMonitor />
        <ShaderWarmup onWarm={onWarm} />
      </Suspense>
    </Canvas>
  );
}

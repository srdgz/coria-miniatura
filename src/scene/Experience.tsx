import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { loadModelData } from "../data/model-data.ts";
import { camera, lighting } from "../theme/tokens.ts";
import type { MarginTexts } from "./cartography/margin.ts";
import { QualityMonitor } from "./QualityMonitor.tsx";
import { ReadySignal } from "./ReadySignal.tsx";
import { World } from "./World.tsx";

const SHADOW_EXTENT_M = 650;

export type SceneTexts = MarginTexts;

export default function Experience({ texts }: { readonly texts: SceneTexts }) {
  return (
    <Canvas
      shadows
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: camera.fovDeg, near: 2, far: 20_000, position: [900, 1100, 1400] }}
    >
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.hemisphere]} />
      <directionalLight
        position={[...lighting.sunPosition]}
        intensity={lighting.sun}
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
        <World data={loadModelData()} texts={texts} />
        <ReadySignal />
        <QualityMonitor />
      </Suspense>
    </Canvas>
  );
}

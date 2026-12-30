import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

const PATIENCE_MS = 4000;

type ShaderWarmupProps = { readonly onWarm: () => void };

export function ShaderWarmup({ onWarm }: ShaderWarmupProps) {
  const get = useThree((state) => state.get);

  useEffect(() => {
    let waiting = true;
    const finish = () => {
      if (!waiting) return;
      waiting = false;
      onWarm();
    };
    const { gl, scene, camera } = get();
    const patience = setTimeout(finish, PATIENCE_MS);
    gl.compileAsync(scene, camera)
      .then(() => {
        for (const program of gl.info.programs ?? []) program.getUniforms();
      })
      .then(finish, finish);
    return () => {
      waiting = false;
      clearTimeout(patience);
    };
  }, [get, onWarm]);

  return null;
}

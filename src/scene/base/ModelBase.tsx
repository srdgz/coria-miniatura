import { modelBase } from "../../domain/model/area.ts";
import { palette } from "../../theme/tokens.ts";

const BOX_FACES = [0, 1, 2, 3, 4, 5] as const;
const TOP_FACE = 2;

export function ModelBase() {
  const base = modelBase();

  return (
    <mesh name="model-base" position={[base.centerX, -base.thickness / 2, base.centerZ]} receiveShadow>
      <boxGeometry args={[base.width, base.thickness, base.depth]} />
      {BOX_FACES.map((face) => (
        <meshStandardMaterial
          key={face}
          attach={`material-${String(face)}`}
          color={face === TOP_FACE ? palette.paper : palette.paperShade}
          roughness={1}
          metalness={0}
        />
      ))}
    </mesh>
  );
}

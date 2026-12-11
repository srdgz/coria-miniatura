import { LANDMARKS, landmarkNumber, type LandmarkId } from "../../domain/landmarks/catalogue.ts";
import { MODEL_DISC } from "../../domain/model/area.ts";
import styles from "./LandmarkView.module.css";

const PAD = 70;

const xs = LANDMARKS.map((landmark) => landmark.anchor[0]);
const zs = LANDMARKS.map((landmark) => landmark.anchor[1]);
const SIDE = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 2 * PAD;
const MID_X = (Math.max(...xs) + Math.min(...xs)) / 2;
const MID_Z = (Math.max(...zs) + Math.min(...zs)) / 2;
const VIEW_BOX = `${MID_X - SIDE / 2} ${MID_Z - SIDE / 2} ${SIDE} ${SIDE}`;

export function LocationMap({ id }: { readonly id: LandmarkId }) {
  const { centerX, centerZ, radius } = MODEL_DISC;
  const current = LANDMARKS.find((landmark) => landmark.id === id);
  if (current === undefined) return null;
  const [cx, cz] = current.anchor;

  return (
    <svg className={styles.map} viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      <circle className={styles.mapDisc} cx={centerX} cy={centerZ} r={radius} />
      {LANDMARKS.filter((landmark) => landmark.id !== id).map((landmark) => (
        <line
          key={landmark.id}
          className={styles.mapRay}
          x1={cx}
          y1={cz}
          x2={landmark.anchor[0]}
          y2={landmark.anchor[1]}
        />
      ))}
      {LANDMARKS.map((landmark) => (
        <g
          key={landmark.id}
          className={landmark.id === id ? styles.mapHere : styles.mapPlace}
          transform={`translate(${landmark.anchor[0]} ${landmark.anchor[1]})`}
        >
          <circle r={landmark.id === id ? 30 : 23} />
          <text dy="0.35em">{landmarkNumber(landmark.id)}</text>
        </g>
      ))}
    </svg>
  );
}

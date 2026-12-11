import { useEffect, useState } from "react";
import { useAppStore } from "../../state/store.ts";
import { useMessages } from "../i18n/messages.ts";
import { CATHEDRAL_PROFILE, CATHEDRAL_VIEW_BOX, GROUND_LINE } from "./cathedralProfile.ts";
import styles from "./Loading.module.css";

const FADE_MS = 700;

export function Loading() {
  const { ui } = useMessages();
  const status = useAppStore((state) => state.sceneStatus);
  const loading = status === "loading";
  const [faded, setFaded] = useState(false);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      setFaded(true);
    }, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [loading]);

  if (!loading && faded) return null;

  return (
    <div className={styles.screen} data-state={loading ? "loading" : "done"}>
      <svg className={styles.drawing} viewBox={CATHEDRAL_VIEW_BOX} aria-hidden="true" focusable="false">
        <line
          className={styles.ground}
          x1={GROUND_LINE.x1}
          x2={GROUND_LINE.x2}
          y1={GROUND_LINE.y}
          y2={GROUND_LINE.y}
          pathLength={1}
        />
        <path className={styles.wash} d={CATHEDRAL_PROFILE} />
        <path className={styles.profile} d={CATHEDRAL_PROFILE} pathLength={1} />
      </svg>
      {loading && (
        <p role="status" className={styles.label}>
          {ui.loading}
        </p>
      )}
    </div>
  );
}

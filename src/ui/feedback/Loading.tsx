import { useEffect, useState } from "react";
import { useAppStore } from "../../state/store.ts";
import { useMessages } from "../i18n/messages.ts";
import { CATHEDRAL_PROFILE, CATHEDRAL_VIEW_BOX, PROFILE_TITLE } from "./cathedralProfile.ts";
import styles from "./Loading.module.css";

const FADE_MS = 700;

export function Loading() {
  const { ui } = useMessages();
  const status = useAppStore((state) => state.sceneStatus);
  const loading = status === "loading" || status === "lost";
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
        <path className={styles.wash} d={CATHEDRAL_PROFILE} />
        <path className={styles.profile} d={CATHEDRAL_PROFILE} pathLength={1} />
        <text
          className={styles.title}
          x={PROFILE_TITLE.x}
          y={PROFILE_TITLE.y}
          fontSize={PROFILE_TITLE.size}
          textAnchor="middle"
        >
          {ui.brand.place.toUpperCase()}
        </text>
      </svg>
      {loading && (
        <p role="status" className="visually-hidden">
          {status === "lost" ? ui.recovering : ui.loading}
        </p>
      )}
    </div>
  );
}

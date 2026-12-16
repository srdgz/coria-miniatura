import { Link } from "react-router";
import { LANDMARKS } from "../../domain/landmarks/catalogue.ts";
import { landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import { FiestaCard } from "../fiesta/FiestaCard.tsx";
import { Legend } from "../legend/Legend.tsx";
import styles from "./CityControls.module.css";

export function CityControls() {
  const { locale, ui } = useMessages();
  const requestView = useAppStore((state) => state.requestView);
  const paused = useAppStore((state) => state.lifePaused);
  const setLifePaused = useAppStore((state) => state.setLifePaused);
  const first = LANDMARKS[0];

  return (
    <>
      <FiestaCard />
      <div className={styles.legend}>
        <Legend />
      </div>
      <div className={styles.center}>
        {first !== undefined && (
          <Link
            to={pathFor(locale, landmarkScreen(first.id))}
            className={`${controls.mono} ${styles.explore}`}
          >
            <span className={styles.beacon} aria-hidden="true" />
            {ui.tour.start}
            <span aria-hidden="true">↑</span>
          </Link>
        )}
        <ul className={`${controls.mono} ${styles.hint}`}>
          {ui.hint.map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ul>
      </div>
      <div role="group" aria-label={ui.view.label} className={styles.zoom}>
        <button
          type="button"
          className={controls.round}
          aria-label={ui.view.zoomIn}
          title={ui.view.zoomIn}
          onClick={() => {
            requestView("zoom-in");
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 6v12M6 12h12" />
          </svg>
        </button>
        <button
          type="button"
          className={controls.round}
          aria-label={ui.view.zoomOut}
          title={ui.view.zoomOut}
          onClick={() => {
            requestView("zoom-out");
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 12h12" />
          </svg>
        </button>
        <button
          type="button"
          className={`${controls.round} ${styles.pause}`}
          aria-label={ui.life.pause}
          title={paused ? ui.life.resume : ui.life.pause}
          aria-pressed={paused}
          onClick={() => {
            setLifePaused(!paused);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={paused ? "M8 5.5v13l10-6.5z" : "M9 6v12M15 6v12"} />
          </svg>
        </button>
      </div>
    </>
  );
}

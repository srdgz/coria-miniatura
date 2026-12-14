import { useCallback, useRef } from "react";
import { Link } from "react-router";
import { residentAfter } from "../../domain/life/residents.ts";
import { LANDMARKS } from "../../domain/landmarks/catalogue.ts";
import { landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import { Legend } from "../legend/Legend.tsx";
import { LifeCard } from "../life-card/LifeCard.tsx";
import styles from "./CityControls.module.css";

export function CityControls() {
  const { locale, ui } = useMessages();
  const requestView = useAppStore((state) => state.requestView);
  const selected = useAppStore((state) => state.selectedLife);
  const selectLife = useAppStore((state) => state.selectLife);
  const hasResidents = useAppStore((state) => state.residents.length > 0);
  const paused = useAppStore((state) => state.lifePaused);
  const setLifePaused = useAppStore((state) => state.setLifePaused);
  const meet = useRef<HTMLButtonElement>(null);
  const first = LANDMARKS[0];

  const another = useCallback(() => {
    const { residents, selectedLife } = useAppStore.getState();
    const next = residentAfter(residents, selectedLife, Math.random());
    if (next !== null) selectLife({ kind: next.kind, index: next.index });
  }, [selectLife]);
  const close = useCallback(() => {
    selectLife(null);
    requestAnimationFrame(() => meet.current?.focus());
  }, [selectLife]);

  return (
    <>
      <div className={styles.legend} data-behind={selected !== null}>
        <Legend />
      </div>
      <div className={styles.center} data-card={selected !== null}>
        {selected !== null ? (
          <LifeCard onAnother={another} onClose={close} />
        ) : (
          <>
            <div className={styles.starts}>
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
              {hasResidents && (
                <button
                  ref={meet}
                  type="button"
                  className={`${controls.mono} ${styles.meet}`}
                  onClick={another}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20a7 7 0 0 1 14 0" />
                  </svg>
                  <span className={styles.meetLabel}>{ui.life.meet}</span>
                </button>
              )}
            </div>
            <ul className={`${controls.mono} ${styles.hint}`}>
              {ui.hint.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div role="group" aria-label={ui.view.label} className={styles.zoom} data-behind={selected !== null}>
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

import type { CSSProperties } from "react";
import { Link } from "react-router";
import { LANDMARKS } from "../../domain/landmarks/catalogue.ts";
import { homePath, landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import { useAppStore } from "../../state/store.ts";
import { Dropdown } from "../controls/Dropdown.tsx";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import styles from "./TopBar.module.css";

const twoDigits = (value: number) => String(value).padStart(2, "0");

export function LandmarksMenu({ onAbout }: { readonly onAbout: () => void }) {
  const { locale, ui } = useMessages();
  const open = useAppStore((state) => state.openLandmark);
  const setPointed = useAppStore((state) => state.setPointedLandmark);

  return (
    <Dropdown label={ui.nav.landmarks} foldable>
      {(close) => (
        <>
          <ol className={styles.places}>
            {LANDMARKS.map((landmark, index) => (
              <li key={landmark.id}>
                <Link
                  className={styles.place}
                  to={pathFor(locale, landmarkScreen(landmark.id))}
                  aria-current={open === landmark.id ? "page" : undefined}
                  onClick={close}
                  onPointerEnter={() => {
                    setPointed(landmark.id);
                  }}
                  onPointerLeave={() => {
                    setPointed(null);
                  }}
                  onFocus={() => {
                    setPointed(landmark.id);
                  }}
                  onBlur={() => {
                    setPointed(null);
                  }}
                >
                  <span className={styles.placeNumber} aria-hidden="true">
                    {twoDigits(index + 1)}
                  </span>
                  <span className={styles.placeName}>{ui.places.names[landmark.id]}</span>
                  <span className={styles.visuallyHidden}>, {ui.places.categories[landmark.category]}</span>
                  <span
                    className={controls.dot}
                    style={{ "--dot": `var(--pigment-${landmark.category})` } as CSSProperties}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ol>
          <ul className={styles.menuFooter}>
            <li>
              <Link className={styles.place} to={homePath(locale)} onClick={close}>
                <span className={styles.placeName}>{ui.nav.explore}</span>
              </Link>
            </li>
            <li>
              <button
                type="button"
                className={styles.place}
                onClick={() => {
                  close();
                  onAbout();
                }}
              >
                <span className={styles.placeName}>{ui.nav.about}</span>
              </button>
            </li>
          </ul>
        </>
      )}
    </Dropdown>
  );
}

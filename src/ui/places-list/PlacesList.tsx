import { Link } from "react-router";
import { LANDMARKS, isDimmed } from "../../domain/landmarks/catalogue.ts";
import { landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import { useAppStore } from "../../state/store.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./PlacesList.module.css";

export function PlacesList() {
  const { locale, ui } = useMessages();
  const filter = useAppStore((state) => state.categoryFilter);
  const pointed = useAppStore((state) => state.pointedLandmark);
  const setPointed = useAppStore((state) => state.setPointedLandmark);

  return (
    <div>
      <h2 className={styles.heading}>{ui.places.title}</h2>
      <ol className={styles.list}>
        {LANDMARKS.map((landmark, index) => (
          <li
            key={landmark.id}
            className={styles.item}
            data-dimmed={isDimmed(landmark, filter)}
            data-pointed={pointed === landmark.id}
          >
            <Link
              className={styles.link}
              to={pathFor(locale, landmarkScreen(landmark.id))}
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
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.name}>{ui.places.names[landmark.id]}</span>
              <span className={styles.category}>{ui.places.categories[landmark.category]}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

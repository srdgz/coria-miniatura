import type { CSSProperties } from "react";
import { CATEGORIES, LANDMARKS, inCategory } from "../../domain/landmarks/catalogue.ts";
import { useAppStore } from "../../state/store.ts";
import { categoryPigments } from "../../theme/tokens.ts";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Legend.module.css";

export function Legend() {
  const { ui } = useMessages();
  const filter = useAppStore((state) => state.categoryFilter);
  const setFilter = useAppStore((state) => state.setCategoryFilter);
  const status =
    filter === null
      ? fill(ui.places.showingAll, { count: LANDMARKS.length })
      : fill(ui.places.showing, { category: ui.places.categories[filter], count: inCategory(filter).length });

  return (
    <div className={styles.legend}>
      <h2 className={styles.heading}>{ui.places.legend}</h2>
      <ul className={styles.categories}>
        <li>
          <button
            type="button"
            className={styles.category}
            aria-pressed={filter === null}
            onClick={() => {
              setFilter(null);
            }}
          >
            {ui.places.all}
          </button>
        </li>
        {CATEGORIES.map((category) => (
          <li key={category}>
            <button
              type="button"
              className={styles.category}
              aria-pressed={filter === category}
              onClick={() => {
                setFilter(filter === category ? null : category);
              }}
            >
              <span
                className={styles.swatch}
                style={{ "--swatch": categoryPigments[category] } as CSSProperties}
                aria-hidden="true"
              />
              {ui.places.categories[category]}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className={styles.status}>
        {status}
      </p>
    </div>
  );
}

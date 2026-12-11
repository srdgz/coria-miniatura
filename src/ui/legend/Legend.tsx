import type { CSSProperties } from "react";
import { CATEGORIES, LANDMARKS, inCategory } from "../../domain/landmarks/catalogue.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Legend.module.css";

const twoDigits = (value: number) => String(value).padStart(2, "0");

export function Legend() {
  const { ui } = useMessages();
  const filter = useAppStore((state) => state.categoryFilter);
  const setFilter = useAppStore((state) => state.setCategoryFilter);
  const status =
    filter === null
      ? fill(ui.places.showingAll, { count: LANDMARKS.length })
      : fill(ui.places.showing, { category: ui.places.categories[filter], count: inCategory(filter).length });

  return (
    <section className={styles.legend} aria-label={ui.places.legend}>
      <h2 className={`${controls.mono} ${styles.heading}`}>{ui.places.legend}</h2>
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
            <span className={`${controls.dot} ${styles.all}`} aria-hidden="true" />
            <span className={styles.name}>{ui.places.all}</span>
            <span className={styles.count} aria-hidden="true">
              {twoDigits(LANDMARKS.length)}
            </span>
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
                className={controls.dot}
                style={{ "--dot": `var(--pigment-${category})` } as CSSProperties}
                aria-hidden="true"
              />
              <span className={styles.name}>{ui.places.categories[category]}</span>
              <span className={styles.count} aria-hidden="true">
                {twoDigits(inCategory(category).length)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className={styles.status}>
        {status}
      </p>
    </section>
  );
}

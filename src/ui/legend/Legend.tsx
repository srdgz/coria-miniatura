import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { CATEGORIES, LANDMARKS, inCategory } from "../../domain/landmarks/catalogue.ts";
import { prefersReducedMotion } from "../../platform/media.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Legend.module.css";

const twoDigits = (value: number) => String(value).padStart(2, "0");

type Edges = { readonly before: boolean; readonly after: boolean };

function edgesOf(list: HTMLElement): Edges {
  const end = list.scrollWidth - list.clientWidth;
  return { before: list.scrollLeft > 1, after: list.scrollLeft < end - 1 };
}

function useScrollEdges(list: RefObject<HTMLUListElement | null>): Edges {
  const [edges, setEdges] = useState<Edges>({ before: false, after: false });

  useEffect(() => {
    const element = list.current;
    if (element === null) return;
    const update = () => {
      const next = edgesOf(element);
      setEdges((current) =>
        current.before === next.before && current.after === next.after ? current : next,
      );
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [list]);

  return edges;
}

function revealPressed(list: HTMLElement): void {
  const pressed = list.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (pressed === null || list.scrollWidth <= list.clientWidth) return;
  const margin = 24;
  const left = pressed.offsetLeft - list.offsetLeft;
  const right = left + pressed.offsetWidth;
  const target =
    left - margin < list.scrollLeft
      ? left - margin
      : right + margin > list.scrollLeft + list.clientWidth
        ? right + margin - list.clientWidth
        : list.scrollLeft;
  if (target === list.scrollLeft) return;
  list.scrollTo({ left: target, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

export function Legend() {
  const { ui } = useMessages();
  const filter = useAppStore((state) => state.categoryFilter);
  const setFilter = useAppStore((state) => state.setCategoryFilter);
  const list = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(list);

  useEffect(() => {
    if (list.current !== null) revealPressed(list.current);
  }, [filter]);
  const status =
    filter === null
      ? fill(ui.places.showingAll, { count: LANDMARKS.length })
      : fill(ui.places.showing, { category: ui.places.categories[filter], count: inCategory(filter).length });

  return (
    <section className={styles.legend} aria-label={ui.places.legend}>
      <h2 className={`${controls.mono} ${styles.heading}`}>{ui.places.legend}</h2>
      <ul ref={list} className={styles.categories} data-before={edges.before} data-after={edges.after}>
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

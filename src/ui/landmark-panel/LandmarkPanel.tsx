import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Link, useNavigate } from "react-router";
import {
  LANDMARKS,
  directionsUrl,
  landmarkById,
  landmarkNumber,
  neighbours,
  type LandmarkId,
} from "../../domain/landmarks/catalogue.ts";
import { homePath, landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import { UNCOVERED, useAppStore } from "../../state/store.ts";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./LandmarkPanel.module.css";

const WIDE_HEADER = 0.6;

const twoDigits = (value: number) => String(value).padStart(2, "0");

function useCoveredView(panel: RefObject<HTMLElement | null>) {
  const setCoveredView = useAppStore((state) => state.setCoveredView);
  useLayoutEffect(() => {
    const element = panel.current;
    if (element === null) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const width = window.innerWidth;
      const height = window.innerHeight;
      const header = document.querySelector("header")?.getBoundingClientRect();
      const top = header !== undefined && header.width > width * WIDE_HEADER ? header.bottom / height : 0;
      const beside = rect.left > width / 2;
      setCoveredView(
        beside
          ? { top, right: (width - rect.left) / width, bottom: 0 }
          : { top, right: 0, bottom: (height - rect.top) / height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      setCoveredView(UNCOVERED);
    };
  }, [panel, setCoveredView]);
}

export function LandmarkPanel({ id }: { readonly id: LandmarkId }) {
  const { locale, ui } = useMessages();
  const navigate = useNavigate();
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const exploring = useAppStore((state) => state.exploring);
  const setExploring = useAppStore((state) => state.setExploring);
  const landmark = landmarkById(id);
  const { previous, next } = neighbours(id);
  const numbers = { current: twoDigits(landmarkNumber(id)), total: twoDigits(LANDMARKS.length) };
  const home = homePath(locale);
  useCoveredView(panel);

  useEffect(() => {
    heading.current?.focus();
  }, [id]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") void navigate(home);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [navigate, home]);

  return (
    <aside ref={panel} className={styles.panel} aria-label={ui.places.names[id]}>
      <Link to={home} className={styles.close} aria-label={ui.landmark.close}>
        <span aria-hidden="true">×</span>
      </Link>
      <p className={styles.kicker}>
        <span>{ui.places.categories[landmark.category]}</span>
        <span aria-hidden="true" className={styles.counter}>
          {fill(ui.landmark.counter, numbers)}
        </span>
        <span className={styles.hidden}>{fill(ui.landmark.position, numbers)}</span>
      </p>
      <h2 id="landmark-name" ref={heading} tabIndex={-1} className={styles.name}>
        {ui.places.names[id]}
      </h2>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.action}
          aria-pressed={exploring}
          onClick={() => {
            setExploring(!exploring);
          }}
        >
          {ui.landmark.explore}
        </button>
        <a className={styles.action} href={directionsUrl(landmark)} target="_blank" rel="noreferrer">
          {ui.landmark.directions}
          <span className={styles.hidden}> {ui.landmark.newTab}</span>
        </a>
      </div>
      <nav aria-label={ui.landmark.tour} className={styles.tour}>
        <Link to={pathFor(locale, landmarkScreen(previous))} className={styles.step} rel="prev">
          <span className={styles.direction}>← {ui.landmark.previous}</span>
          <span className={styles.stepName}>{ui.places.names[previous]}</span>
        </Link>
        <Link
          to={pathFor(locale, landmarkScreen(next))}
          className={`${styles.step} ${styles.next}`}
          rel="next"
        >
          <span className={styles.direction}>{ui.landmark.next} →</span>
          <span className={styles.stepName}>{ui.places.names[next]}</span>
        </Link>
      </nav>
    </aside>
  );
}

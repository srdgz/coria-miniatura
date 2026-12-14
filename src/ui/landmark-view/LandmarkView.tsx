import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Link, useNavigate } from "react-router";
import { SOURCES } from "../../content/sources.ts";
import { homePath, landmarkScreen, pathFor } from "../../domain/i18n/locales.ts";
import {
  LANDMARKS,
  coordinatesOf,
  directionsUrl,
  landmarkById,
  landmarkNumber,
  neighbours,
  othersByDistance,
  type LandmarkId,
} from "../../domain/landmarks/catalogue.ts";
import type { Photo } from "../../domain/landmarks/photos.ts";
import { isPageStacked, prefersReducedMotion } from "../../platform/media.ts";
import { UNCOVERED, useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import { LocationMap } from "./LocationMap.tsx";
import styles from "./LandmarkView.module.css";

const twoDigits = (value: number) => String(value).padStart(2, "0");
const FIRST_SENTENCE = /^(.+?[.!?])\s+(.*)$/s;

function splitLead(text: string): { readonly lead: string; readonly rest: string } {
  const match = FIRST_SENTENCE.exec(text);
  return match === null ? { lead: text, rest: "" } : { lead: match[1] ?? text, rest: match[2] ?? "" };
}

function useCoveredView(intro: RefObject<HTMLElement | null>) {
  const setCoveredView = useAppStore((state) => state.setCoveredView);
  useLayoutEffect(() => {
    const element = intro.current;
    if (element === null) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect();
      const top = header === undefined ? 0 : header.bottom / window.innerHeight;
      setCoveredView(
        isPageStacked()
          ? { ...UNCOVERED, top, bottom: (window.innerHeight - rect.top) / window.innerHeight }
          : { ...UNCOVERED, top, left: rect.right / window.innerWidth },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      setCoveredView(UNCOVERED);
    };
  }, [intro, setCoveredView]);
}

function NewTab({ label }: { readonly label: string }) {
  return <span className={styles.hidden}> {label}</span>;
}

type Chapter = { readonly id: string; readonly label: string };

function ChapterNav({
  chapters,
  scroller,
  label,
}: {
  readonly chapters: readonly Chapter[];
  readonly scroller: RefObject<HTMLElement | null>;
  readonly label: string;
}) {
  const [active, setActive] = useState(chapters[0]?.id ?? "");

  useEffect(() => {
    const root = scroller.current;
    if (root === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible !== undefined) setActive(visible.target.id);
      },
      { root, rootMargin: "-45% 0px -45% 0px" },
    );
    for (const chapter of chapters) {
      const element = document.getElementById(chapter.id);
      if (element !== null) observer.observe(element);
    }
    return () => {
      observer.disconnect();
    };
  }, [chapters, scroller]);

  return (
    <nav aria-label={label} className={styles.chapterNav}>
      <ol>
        {chapters.map((chapter) => (
          <li key={chapter.id}>
            <button
              type="button"
              className={styles.chapterDot}
              aria-current={active === chapter.id ? "step" : undefined}
              onClick={() => {
                document
                  .getElementById(chapter.id)
                  ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
              }}
            >
              <span className={styles.chapterLabel}>{chapter.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LandmarkView({ id, photos }: { readonly id: LandmarkId; readonly photos: readonly Photo[] }) {
  const { locale, ui } = useMessages();
  const navigate = useNavigate();
  const scroller = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const exploring = useAppStore((state) => state.exploring);
  const setExploring = useAppStore((state) => state.setExploring);
  const landmark = landmarkById(id);
  const sheet = ui.sheets[id];
  const { lead, rest } = splitLead(sheet.text);
  const { previous, next } = neighbours(id);
  const numbers = { current: twoDigits(landmarkNumber(id)), total: twoDigits(LANDMARKS.length) };
  const { lat, lon } = coordinatesOf(id);
  const coordinates = `${lat.toFixed(5)}° N · ${Math.abs(lon).toFixed(5)}° W`;
  const others = othersByDistance(id);
  const home = homePath(locale);
  const name = ui.places.names[id];
  const pigment = { "--pigment": `var(--pigment-${landmark.category})` } as CSSProperties;
  const chapters: Chapter[] = [
    { id: "chapter-intro", label: name },
    ...(rest === "" ? [] : [{ id: "chapter-history", label: ui.landmark.history }]),
    { id: "chapter-facts", label: ui.landmark.facts },
    { id: "chapter-gallery", label: ui.landmark.gallery },
    { id: "chapter-location", label: ui.landmark.location },
    { id: "chapter-more", label: ui.landmark.exploreMore },
    { id: "chapter-sources", label: ui.landmark.sources },
  ];
  useCoveredView(intro);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [id]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        document.querySelector("dialog[open]") === null
      )
        void navigate(home);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [navigate, home]);

  const chapterKicker = (label: string) => {
    const index = chapters.findIndex((chapter) => chapter.label === label);
    return `${twoDigits(index)} · ${label}`;
  };

  return (
    <article ref={scroller} className={styles.view} aria-label={name} style={pigment}>
      <section id="chapter-intro" className={styles.intro}>
        <div ref={intro} className={styles.introText}>
          <p className={`${controls.mono} ${styles.kicker}`}>
            <span className={styles.kickerDot} aria-hidden="true" />
            <span aria-hidden="true">{fill(ui.landmark.counter, numbers)}</span>
            <span className={styles.hidden}>{fill(ui.landmark.position, numbers)}</span>
            <span aria-hidden="true">·</span>
            <span>{ui.places.categories[landmark.category]}</span>
          </p>
          <h2 id="landmark-name" ref={heading} tabIndex={-1} className={styles.title}>
            {name}
          </h2>
          <p className={styles.era}>
            <span className={styles.hidden}>{ui.landmark.era}: </span>
            {sheet.era}
          </p>
          <p className={styles.lead}>{lead}</p>
          <p className={`${controls.mono} ${styles.where}`}>
            <span className={styles.hidden}>{ui.landmark.coordinates}: </span>
            {coordinates}
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={`${controls.item} ${styles.action}`}
              aria-pressed={exploring}
              onClick={() => {
                setExploring(!exploring);
              }}
            >
              {ui.landmark.explore}
            </button>
            <a
              className={`${controls.item} ${styles.action}`}
              href={directionsUrl(landmark)}
              target="_blank"
              rel="noreferrer"
            >
              {ui.landmark.directions} <span aria-hidden="true">↗</span>
              <NewTab label={ui.landmark.newTab} />
            </a>
          </div>
        </div>
        <p className={`${controls.mono} ${styles.scrollHint}`} aria-hidden="true">
          {ui.landmark.scroll} ↓
        </p>
      </section>

      {rest !== "" && (
        <section id="chapter-history" className={styles.chapter} aria-label={ui.landmark.history}>
          <div className={styles.card}>
            <p className={`${controls.mono} ${styles.chapterKicker}`}>{chapterKicker(ui.landmark.history)}</p>
            <h3 className={styles.cardTitle}>{ui.landmark.history}</h3>
            <p className={styles.text}>{rest}</p>
          </div>
        </section>
      )}

      <section id="chapter-facts" className={styles.chapter} data-side="end" aria-label={ui.landmark.facts}>
        <div className={styles.card}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>{chapterKicker(ui.landmark.facts)}</p>
          <h3 className={styles.cardTitle}>{ui.landmark.facts}</h3>
          <ul className={styles.facts}>
            {sheet.facts.map((fact, index) => (
              <li key={fact} className={styles.fact}>
                <span className={`${controls.mono} ${styles.factNumber}`} aria-hidden="true">
                  {twoDigits(index + 1)}
                </span>
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className={styles.sheet}>
        <section id="chapter-gallery" className={styles.block} aria-label={ui.landmark.gallery}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>{chapterKicker(ui.landmark.gallery)}</p>
          <h3 className={styles.blockTitle}>{ui.landmark.gallery}</h3>
          <div className={styles.gallery}>
            {photos.map((photo, index) => (
              <figure key={photo.image} className={styles.photo}>
                <img
                  src={photo.src}
                  width={photo.width}
                  height={photo.height}
                  alt={sheet.photos[index] ?? ""}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption className={styles.credit}>
                  {fill(ui.landmark.photoBy, { author: photo.author })} ·{" "}
                  {photo.licenceUrl === null ? (
                    photo.licence
                  ) : (
                    <a href={photo.licenceUrl} target="_blank" rel="noreferrer license">
                      {photo.licence}
                      <NewTab label={ui.landmark.newTab} />
                    </a>
                  )}{" "}
                  ·{" "}
                  <a href={photo.page} target="_blank" rel="noreferrer">
                    {ui.landmark.original} <span aria-hidden="true">↗</span>
                    <NewTab label={ui.landmark.newTab} />
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="chapter-location" className={styles.block} aria-label={ui.landmark.location}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>{chapterKicker(ui.landmark.location)}</p>
          <h3 className={styles.blockTitle}>{ui.landmark.location}</h3>
          <div className={styles.location}>
            <LocationMap id={id} />
            <div>
              <p className={styles.muted}>{ui.landmark.distancesFrom}</p>
              <ol className={styles.distances}>
                {others.map((other) => (
                  <li key={other.id} className={styles.distance}>
                    <span className={`${controls.mono} ${styles.distanceNumber}`} aria-hidden="true">
                      {twoDigits(landmarkNumber(other.id))}
                    </span>
                    <span className={styles.distanceName}>{ui.places.names[other.id]}</span>
                    <span className={`${controls.mono} ${styles.metres}`}>
                      {fill(ui.landmark.metres, { distance: other.metres })}
                    </span>
                  </li>
                ))}
              </ol>
              <p className={`${controls.mono} ${styles.where}`}>
                <span className={styles.hidden}>{ui.landmark.coordinates}: </span>
                {coordinates}
              </p>
              <a
                className={`${controls.item} ${styles.action}`}
                href={directionsUrl(landmark)}
                target="_blank"
                rel="noreferrer"
              >
                {ui.landmark.openMap} <span aria-hidden="true">↗</span>
                <NewTab label={ui.landmark.newTab} />
              </a>
            </div>
          </div>
        </section>

        <section id="chapter-more" className={styles.block} aria-label={ui.landmark.exploreMore}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>
            {chapterKicker(ui.landmark.exploreMore)}
          </p>
          <h3 className={styles.blockTitle}>{ui.landmark.exploreMore}</h3>
          <ul className={styles.more}>
            {others.map((other) => {
              const category = landmarkById(other.id).category;
              return (
                <li key={other.id}>
                  <Link
                    className={styles.moreCard}
                    to={pathFor(locale, landmarkScreen(other.id))}
                    style={{ "--pigment": `var(--pigment-${category})` } as CSSProperties}
                  >
                    <span className={`${controls.mono} ${styles.moreKicker}`}>
                      <span aria-hidden="true">{twoDigits(landmarkNumber(other.id))} · </span>
                      {ui.places.categories[category]} ·{" "}
                      {fill(ui.landmark.metres, { distance: other.metres })}
                    </span>
                    <span className={styles.moreName}>{ui.places.names[other.id]}</span>
                    <span className={`${controls.mono} ${styles.moreOpen}`} aria-hidden="true">
                      {ui.landmark.open} →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <nav aria-label={ui.landmark.tour} className={styles.tour}>
            <Link to={pathFor(locale, landmarkScreen(previous))} className={styles.step} rel="prev">
              <span className={`${controls.mono} ${styles.direction}`}>← {ui.landmark.previous}</span>
              <span className={styles.stepName}>{ui.places.names[previous]}</span>
            </Link>
            <Link
              to={pathFor(locale, landmarkScreen(next))}
              className={`${styles.step} ${styles.next}`}
              rel="next"
            >
              <span className={`${controls.mono} ${styles.direction}`}>{ui.landmark.next} →</span>
              <span className={styles.stepName}>{ui.places.names[next]}</span>
            </Link>
          </nav>
        </section>

        <section id="chapter-sources" className={styles.block} aria-label={ui.landmark.sources}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>{chapterKicker(ui.landmark.sources)}</p>
          <h3 className={styles.blockTitle}>{ui.landmark.sources}</h3>
          <ol className={styles.sources}>
            {SOURCES[id].map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span lang={source.language}>{source.title}</span>
                  <NewTab label={ui.landmark.newTab} />
                </a>
                , {source.publisher}
              </li>
            ))}
          </ol>
          <Link to={home} className={`${controls.item} ${styles.backHome}`}>
            <span aria-hidden="true">←</span> {ui.landmark.back}
          </Link>
          <p className={styles.credits}>{ui.credits}</p>
        </section>
      </div>
      <ChapterNav chapters={chapters} scroller={scroller} label={ui.landmark.chapters} />
    </article>
  );
}

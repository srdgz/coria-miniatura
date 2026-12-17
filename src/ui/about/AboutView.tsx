import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { LICENCES, REPOSITORY_URL, type LicensedWork } from "../../content/licences.ts";
import { homePath } from "../../domain/i18n/locales.ts";
import { LANDMARKS } from "../../domain/landmarks/catalogue.ts";
import type { Photo } from "../../domain/landmarks/photos.ts";
import type { LandmarkId } from "../../domain/landmarks/catalogue.ts";
import type { Recording } from "../../domain/sound/credits.ts";
import controls from "../controls/controls.module.css";
import { fill } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "../landmark-view/LandmarkView.module.css";
import { useCoveredView } from "../landmark-view/useCoveredView.ts";
import about from "./AboutView.module.css";

const HINT_HIDE_PX = 24;

const WORKS: readonly LicensedWork[] = ["map", "terrain", "code", "fonts"];

type AboutViewProps = {
  readonly photosOf: (id: LandmarkId) => readonly Photo[];
  readonly recordings: readonly Recording[];
};

export function AboutView({ photosOf, recordings }: AboutViewProps) {
  const { locale, ui } = useMessages();
  const navigate = useNavigate();
  const intro = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [hinting, setHinting] = useState(true);
  const home = homePath(locale);
  const newTab = <span className={styles.hidden}> {ui.landmark.newTab}</span>;
  useCoveredView(intro);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) void navigate(home);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [navigate, home]);

  return (
    <article
      className={styles.view}
      aria-label={ui.about.title}
      onScroll={(event) => {
        setHinting(event.currentTarget.scrollTop < HINT_HIDE_PX);
      }}
    >
      <section className={styles.intro}>
        <div ref={intro} className={styles.introText}>
          <p className={`${controls.mono} ${styles.kicker}`}>{ui.about.kicker}</p>
          <h2 ref={heading} tabIndex={-1} className={styles.title}>
            {ui.about.title}
          </h2>
          <p className={styles.lead}>{ui.about.intro}</p>
          <div className={styles.actions}>
            <a
              className={`${controls.item} ${styles.action}`}
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
            >
              {ui.about.repository} <span aria-hidden="true">↗</span>
              {newTab}
            </a>
          </div>
        </div>
        <p className={`${controls.mono} ${styles.scrollHint}`} data-hidden={!hinting} aria-hidden="true">
          {ui.landmark.scroll} ↓
        </p>
      </section>

      {ui.about.sections.map((section, index) => (
        <section key={section.title} className={styles.chapter} aria-label={section.title}>
          <div className={styles.card}>
            <p className={`${controls.mono} ${styles.chapterKicker}`}>
              {String(index + 1).padStart(2, "0")} · {section.title}
            </p>
            <h3 className={styles.cardTitle}>{section.title}</h3>
            <p className={styles.text}>{section.text}</p>
          </div>
        </section>
      ))}

      <section className={styles.chapter} aria-label={ui.about.credits.title}>
        <div className={`${styles.card} ${about.wide}`}>
          <p className={`${controls.mono} ${styles.chapterKicker}`}>
            {String(ui.about.sections.length + 1).padStart(2, "0")} · {ui.about.credits.title}
          </p>
          <h3 className={styles.cardTitle}>{ui.about.credits.title}</h3>
          <dl className={about.licences}>
            {WORKS.map((work) => (
              <div key={work} className={about.licence}>
                <dt className={controls.mono}>{ui.about.credits[work].label}</dt>
                <dd>
                  {ui.about.credits[work].holder} ·{" "}
                  <a href={LICENCES[work].url} target="_blank" rel="noreferrer license">
                    {LICENCES[work].name}
                    {newTab}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
          <h4 className={about.photosTitle}>{ui.about.credits.photos}</h4>
          <ul className={`${styles.sources} ${about.photos}`}>
            {LANDMARKS.flatMap(({ id }) =>
              photosOf(id).map((photo) => (
                <li key={photo.image}>
                  <span className={about.place}>{ui.places.names[id]}</span> ·{" "}
                  {fill(ui.landmark.photoBy, { author: photo.author })} ·{" "}
                  {photo.licenceUrl === null ? (
                    photo.licence
                  ) : (
                    <a href={photo.licenceUrl} target="_blank" rel="noreferrer license">
                      {photo.licence}
                      {newTab}
                    </a>
                  )}{" "}
                  ·{" "}
                  <a href={photo.page} target="_blank" rel="noreferrer">
                    {ui.landmark.original}
                    {newTab}
                  </a>
                </li>
              )),
            )}
          </ul>
          <h4 className={about.photosTitle}>{ui.about.credits.sounds}</h4>
          <ul className={`${styles.sources} ${about.photos}`}>
            {recordings.map(({ credit, names }) => (
              <li key={credit.file}>
                <span className={about.place}>{names.map((name) => ui.sound.sources[name]).join(", ")}</span>{" "}
                · {fill(ui.sound.recordedBy, { author: credit.author })} ·{" "}
                {credit.licenceUrl === null ? (
                  credit.licence
                ) : (
                  <a href={credit.licenceUrl} target="_blank" rel="noreferrer license">
                    {credit.licence}
                    {newTab}
                  </a>
                )}{" "}
                ·{" "}
                <a href={credit.page} target="_blank" rel="noreferrer">
                  {ui.landmark.original}
                  {newTab}
                </a>
              </li>
            ))}
          </ul>
          <Link to={home} className={`${controls.item} ${styles.backHome}`}>
            <span aria-hidden="true">←</span> {ui.landmark.back}
          </Link>
        </div>
      </section>
    </article>
  );
}

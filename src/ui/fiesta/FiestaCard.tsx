import { useId, useState } from "react";
import { FIESTA_SOURCES } from "../../content/sources.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import styles from "./FiestaCard.module.css";

export function FiestaCard() {
  const { ui } = useMessages();
  const fiesta = useAppStore((state) => state.fiesta);
  const [open, setOpen] = useState(false);
  const cardId = useId();
  const titleId = useId();
  if (!fiesta) return null;
  const texts = ui.fiesta;

  return (
    <div className={styles.place}>
      <button
        type="button"
        className={`${controls.mono} ${styles.chip}`}
        aria-expanded={open}
        aria-controls={cardId}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <span className={styles.scarf} aria-hidden="true" />
        {texts.more}
      </button>
      {open && (
        <section id={cardId} className={styles.card} aria-labelledby={titleId}>
          <h2 id={titleId} className={styles.title}>
            {texts.title}
          </h2>
          {texts.text.map((paragraph) => (
            <p key={paragraph} className={styles.text}>
              {paragraph}
            </p>
          ))}
          <p className={styles.note}>{texts.note}</p>
          <h3 className={`${controls.mono} ${styles.kicker}`}>{texts.sources}</h3>
          <ul className={styles.sources}>
            {FIESTA_SOURCES.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span lang={source.language}>{source.title}</span>
                  <span className={styles.hidden}> {ui.landmark.newTab}</span>
                </a>
                , {source.publisher}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={`${controls.mono} ${styles.close}`}
            onClick={() => {
              setOpen(false);
            }}
          >
            {texts.close}
          </button>
        </section>
      )}
    </div>
  );
}

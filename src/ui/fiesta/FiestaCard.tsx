import { useEffect, useId, useRef, useState } from "react";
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
  const placeRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || placeRef.current?.contains(event.target) !== true)
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      chipRef.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (!fiesta) return null;
  const texts = ui.fiesta;

  return (
    <div ref={placeRef} className={styles.place}>
      <button
        ref={chipRef}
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
          <button
            type="button"
            className={styles.close}
            aria-label={texts.close}
            onClick={() => {
              setOpen(false);
              chipRef.current?.focus();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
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
        </section>
      )}
    </div>
  );
}

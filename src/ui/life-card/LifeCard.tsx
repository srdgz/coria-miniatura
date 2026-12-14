import { useEffect, useRef, useState } from "react";
import { residentNames } from "../../content/residents.ts";
import { sameResident, type Resident } from "../../domain/life/residents.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { fill, formatDistance, formatSpeed } from "../i18n/format.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./LifeCard.module.css";

type LifeCardProps = { readonly onAnother: () => void; readonly onClose: () => void };

const TICK_MS = 500;
const MOOD_SHIFT = 3;

function nameOf(resident: Resident): string {
  const list = resident.kind === "stork" ? residentNames.storks : residentNames.people;
  return list[resident.seed % list.length] as string;
}

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export function LifeCard({ onAnother, onClose }: LifeCardProps) {
  const { locale, ui } = useMessages();
  const selected = useAppStore((state) => state.selectedLife);
  const residents = useAppStore((state) => state.residents);
  const following = useAppStore((state) => state.following);
  const setFollowing = useAppStore((state) => state.setFollowing);
  const resident = residents.find((candidate) => sameResident(candidate, selected));
  const heading = useRef<HTMLHeadingElement>(null);
  const [seconds, setSeconds] = useState(() => lifeClock.seconds);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(lifeClock.seconds);
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [selected]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (typing(event.target) || document.querySelector("dialog[open]") !== null) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setFollowing(!useAppStore.getState().following);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, setFollowing]);

  if (resident === undefined) return null;
  const name = nameOf(resident);
  const moods = ui.life.moods[resident.kind];
  const mood = moods[(resident.seed >> MOOD_SHIFT) % moods.length];
  const title = resident.kind === "driver" ? fill(ui.life.driver, { name }) : name;
  const distance = {
    walker: ui.life.facts.walked,
    driver: ui.life.facts.driven,
    stork: ui.life.facts.flown,
  }[resident.kind];

  return (
    <section className={styles.card} aria-label={ui.life.label}>
      <p className={`${controls.mono} ${styles.kicker}`}>
        <span className={styles.dot} aria-hidden="true" />
        {ui.life.kinds[resident.kind]}
        <span aria-hidden="true"> · {String(resident.index + 1).padStart(2, "0")}</span>
      </p>
      <h2 ref={heading} tabIndex={-1} className={styles.name}>
        {title}
      </h2>
      <p className={styles.mood}>{mood}</p>
      <dl className={styles.facts}>
        <div>
          <dt className={controls.mono}>
            {resident.kind === "stork" ? ui.life.facts.nest : ui.life.facts.destination}
          </dt>
          <dd>{ui.places.names[resident.place]}</dd>
        </div>
        <div>
          <dt className={controls.mono}>{distance}</dt>
          <dd>{formatDistance(resident.distance(seconds), locale)}</dd>
        </div>
        <div>
          <dt className={controls.mono}>{ui.life.facts.speed}</dt>
          <dd>{formatSpeed(resident.speed, locale)}</dd>
        </div>
      </dl>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${controls.item} ${styles.follow}`}
          aria-pressed={following}
          aria-keyshortcuts="F"
          onClick={() => {
            setFollowing(!following);
          }}
        >
          {ui.life.follow}
        </button>
        <button type="button" className={`${controls.item} ${styles.another}`} onClick={onAnother}>
          {ui.life.another}
        </button>
        <button
          type="button"
          className={`${controls.round} ${styles.close}`}
          aria-label={ui.life.close}
          title={ui.life.close}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
      </div>
    </section>
  );
}

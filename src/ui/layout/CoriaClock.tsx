import { useEffect, useState } from "react";
import { now } from "../../platform/clock.ts";
import { useMessages } from "../i18n/messages.ts";
import { coriaTime } from "../i18n/format.ts";
import styles from "./TopBar.module.css";

const TICK_MS = 15_000;

type CoriaClockProps = { readonly className?: string | undefined };

export function CoriaClock({ className }: CoriaClockProps) {
  const { locale, ui } = useMessages();
  const [time, setTime] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);

  return (
    <span className={`${styles.clock} ${className ?? ""}`}>
      <span className="visually-hidden">{ui.clock.label}: </span>
      <time dateTime={new Date(time).toISOString()}>{coriaTime(time, locale)}</time>
      <span className={styles.clockPlace} aria-hidden="true">
        {" "}
        · Coria
      </span>
    </span>
  );
}

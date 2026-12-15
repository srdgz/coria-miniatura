import { Link } from "react-router";
import { ABOUT, pathFor } from "../../domain/i18n/locales.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Footer.module.css";

export function Footer() {
  const { locale, ui } = useMessages();

  return (
    <footer className={styles.footer}>
      <p className={styles.credits}>{ui.credits}</p>
      <Link to={pathFor(locale, ABOUT)} className={styles.shortCredits}>
        {ui.creditsShort}
        <span className={styles.visuallyHidden}>, {ui.creditsMore}</span>
      </Link>
    </footer>
  );
}

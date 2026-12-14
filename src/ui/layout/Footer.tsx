import { useAppStore } from "../../state/store.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Footer.module.css";

export function Footer() {
  const { ui } = useMessages();
  const setAboutOpen = useAppStore((state) => state.setAboutOpen);

  return (
    <footer className={styles.footer}>
      <p className={styles.credits}>{ui.credits}</p>
      <button
        type="button"
        className={styles.shortCredits}
        aria-haspopup="dialog"
        onClick={() => {
          setAboutOpen(true);
        }}
      >
        {ui.creditsShort}
        <span className={styles.visuallyHidden}>, {ui.creditsMore}</span>
      </button>
    </footer>
  );
}

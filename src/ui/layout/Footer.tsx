import { useMessages } from "../i18n/messages.ts";
import styles from "./Footer.module.css";

export function Footer() {
  const { ui } = useMessages();

  return (
    <footer className={styles.footer}>
      <p className={styles.credits}>{ui.credits}</p>
    </footer>
  );
}

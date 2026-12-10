import { ui } from "../../content/es/ui.ts";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p className={styles.credits}>{ui.credits}</p>
    </footer>
  );
}

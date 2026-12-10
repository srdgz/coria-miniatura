import { ui } from "../../content/es/ui.ts";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{ui.appName}</h1>
      <p className={styles.tagline}>{ui.tagline}</p>
    </header>
  );
}

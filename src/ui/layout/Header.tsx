import { useMessages } from "../i18n/messages.ts";
import styles from "./Header.module.css";
import { LanguageNav } from "./LanguageNav.tsx";

export function Header() {
  const { ui } = useMessages();

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{ui.appName}</h1>
      <p className={styles.tagline}>{ui.tagline}</p>
      <LanguageNav />
    </header>
  );
}

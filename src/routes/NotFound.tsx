import { Link } from "react-router";
import { homePath } from "../domain/i18n/locales.ts";
import { useMessages } from "../ui/i18n/messages.ts";
import styles from "./NotFound.module.css";

export function NotFound() {
  const { locale, ui } = useMessages();

  return (
    <main className={styles.page}>
      <title>{`${ui.notFound.title} · ${ui.shortName}`}</title>
      <h1 className={styles.title}>{ui.notFound.title}</h1>
      <p>{ui.notFound.body}</p>
      <Link className={styles.link} to={homePath(locale)}>
        {ui.notFound.back}
      </Link>
    </main>
  );
}

import { Link } from "react-router";
import { ui } from "../content/es/ui.ts";
import styles from "./NotFound.module.css";

export function NotFound() {
  return (
    <main className={styles.page}>
      <title>{`${ui.notFound.title} · ${ui.shortName}`}</title>
      <h1 className={styles.title}>{ui.notFound.title}</h1>
      <p>{ui.notFound.body}</p>
      <Link className={styles.link} to="/">
        {ui.notFound.back}
      </Link>
    </main>
  );
}

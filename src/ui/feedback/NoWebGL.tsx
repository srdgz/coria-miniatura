import { ui } from "../../content/es/ui.ts";
import styles from "./Feedback.module.css";

export function NoWebGL() {
  return (
    <section role="alert" className={styles.panel}>
      <h2 className={styles.title}>{ui.noWebgl.title}</h2>
      <p>{ui.noWebgl.body}</p>
    </section>
  );
}

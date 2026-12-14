import { useMessages } from "../i18n/messages.ts";
import styles from "./Feedback.module.css";

type NoWebGLProps = { readonly onRetry?: () => void };

export function NoWebGL({ onRetry }: NoWebGLProps) {
  const { ui } = useMessages();
  return (
    <section role="alert" className={styles.panel}>
      <h2 className={styles.title}>{ui.noWebgl.title}</h2>
      <p>{ui.noWebgl.body}</p>
      {onRetry !== undefined && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          {ui.noWebgl.retry}
        </button>
      )}
    </section>
  );
}

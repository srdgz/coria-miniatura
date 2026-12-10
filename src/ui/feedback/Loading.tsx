import { ui } from "../../content/es/ui.ts";
import { useAppStore } from "../../state/store.ts";
import styles from "./Feedback.module.css";

export function Loading() {
  const status = useAppStore((state) => state.sceneStatus);
  if (status !== "loading") return null;
  return (
    <p role="status" className={styles.loading}>
      {ui.loading}
    </p>
  );
}

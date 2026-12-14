import { useAppStore } from "../../state/store.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Feedback.module.css";

export function FrameRate() {
  const { ui } = useMessages();
  const frameRate = useAppStore((state) => state.frameRate);
  const flat = useAppStore((state) => state.quality === "flat");
  if (frameRate === null) return null;

  return (
    <p className={styles.frameRate}>
      <span className="visually-hidden">{ui.frameRate.label}: </span>
      {frameRate.fps} fps · {frameRate.dpr}×{flat ? ` · ${ui.frameRate.flat}` : ""}
    </p>
  );
}

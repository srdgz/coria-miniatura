import { useEffect, useRef } from "react";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import styles from "./AboutDialog.module.css";

type AboutDialogProps = { readonly open: boolean; readonly onClose: () => void };

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const { ui } = useMessages();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element === null) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="about-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className={styles.body}>
        <p className={`${controls.mono} ${styles.kicker}`}>{ui.brand.place}</p>
        <h2 id="about-title" className={styles.title}>
          {ui.about.title}
        </h2>
        {ui.about.paragraphs.map((paragraph) => (
          <p key={paragraph} className={styles.paragraph}>
            {paragraph}
          </p>
        ))}
        <p className={styles.credits}>{ui.credits}</p>
        <button type="button" className={`${controls.item} ${styles.close}`} onClick={onClose}>
          {ui.about.close}
        </button>
      </div>
    </dialog>
  );
}

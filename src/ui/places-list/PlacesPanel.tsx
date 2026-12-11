import { useState } from "react";
import { isNarrowScreen } from "../../platform/media.ts";
import { Legend } from "../legend/Legend.tsx";
import { useMessages } from "../i18n/messages.ts";
import { PlacesList } from "./PlacesList.tsx";
import styles from "./PlacesPanel.module.css";

export function PlacesPanel() {
  const { ui } = useMessages();
  const [open] = useState(() => !isNarrowScreen());

  return (
    <aside className={styles.panel} aria-label={ui.places.toggle}>
      <details className={styles.details} open={open}>
        <summary className={styles.summary}>{ui.places.toggle}</summary>
        <div className={styles.body}>
          <Legend />
          <PlacesList />
        </div>
      </details>
    </aside>
  );
}

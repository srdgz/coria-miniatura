import { ORIGIN } from "../../domain/model/area.ts";
import { chooseLighting, type Lighting } from "../../domain/view/lighting.ts";
import { now } from "../../platform/clock.ts";
import { storeLighting } from "../../platform/language.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import { CoriaClock } from "./CoriaClock.tsx";
import styles from "./TopBar.module.css";

const ICONS: Record<Lighting, string> = {
  day: "M12 4v1.5M12 18.5V20M4 12h1.5M18.5 12H20M6.3 6.3l1.1 1.1M16.6 16.6l1.1 1.1M6.3 17.7l1.1-1.1M16.6 7.4l1.1-1.1M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z",
  night: "M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z",
};

export function LightingSwitch() {
  const { ui } = useMessages();
  const lighting = useAppStore((state) => state.lighting);
  const setLighting = useAppStore((state) => state.setLighting);

  return (
    <div className={`${controls.pill} ${styles.lighting}`}>
      <CoriaClock className={styles.wideClock} />
      <div role="group" aria-label={ui.lighting.label} className={styles.lightingOptions}>
        {(["day", "night"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={controls.item}
            aria-pressed={lighting === option}
            onClick={() => {
              setLighting(option);
              storeLighting(JSON.stringify(chooseLighting(option, now(), ORIGIN)));
            }}
          >
            <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d={ICONS[option]} />
            </svg>
            <span className={styles.lightingLabel}>{ui.lighting[option]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

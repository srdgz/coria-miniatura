import { chooseFiesta } from "../../domain/fiesta/calendar.ts";
import { now } from "../../platform/clock.ts";
import { storeFiesta } from "../../platform/language.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import styles from "./TopBar.module.css";

const SCARF = "M4 6.5h16L12 19z";

type FiestaSwitchProps = { readonly onToggle?: () => void };

export function FiestaSwitch({ onToggle }: FiestaSwitchProps) {
  const { ui } = useMessages();
  const fiesta = useAppStore((state) => state.fiesta);
  const setFiesta = useAppStore((state) => state.setFiesta);

  return (
    <button
      type="button"
      className={`${controls.item} ${styles.menuSound}`}
      aria-pressed={fiesta}
      title={fiesta ? ui.fiesta.off : ui.fiesta.on}
      onClick={() => {
        const next = !fiesta;
        storeFiesta(JSON.stringify(chooseFiesta(next, now())));
        setFiesta(next);
        onToggle?.();
      }}
    >
      <svg
        className={`${styles.icon} ${styles.scarfIcon}`}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path d={SCARF} />
      </svg>
      {ui.fiesta.label}
    </button>
  );
}

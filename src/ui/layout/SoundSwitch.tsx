import { storeSound } from "../../platform/language.ts";
import { unlockAudio } from "../../platform/audio.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import styles from "./TopBar.module.css";

const SPEAKER = "M4 9.5h3.5L12 5.5v13l-4.5-4H4z";
const WAVES = "M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.5a7.8 7.8 0 0 1 0 11";
const MUTED = "M16 9.5l5 5M21 9.5l-5 5";

type SoundSwitchProps = { readonly inMenu?: boolean };

export function SoundSwitch({ inMenu = false }: SoundSwitchProps) {
  const { ui } = useMessages();
  const sound = useAppStore((state) => state.sound);
  const setSound = useAppStore((state) => state.setSound);

  return (
    <button
      type="button"
      className={inMenu ? `${controls.item} ${styles.menuSound}` : `${controls.round} ${styles.barSound}`}
      aria-pressed={sound}
      aria-label={inMenu ? undefined : ui.sound.label}
      title={sound ? ui.sound.off : ui.sound.on}
      onClick={() => {
        const next = !sound;
        if (next) unlockAudio();
        setSound(next);
        storeSound(next);
      }}
    >
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={SPEAKER} />
        <path d={sound ? WAVES : MUTED} />
      </svg>
      {inMenu && ui.sound.label}
    </button>
  );
}

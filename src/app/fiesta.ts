import { currentFiesta, nextFiestaChange, parseFiestaChoice } from "../domain/fiesta/calendar.ts";
import { now } from "../platform/clock.ts";
import { storedFiesta } from "../platform/language.ts";
import { useAppStore } from "../state/store.ts";

const LONGEST_TIMEOUT_MS = 2_147_000_000;
const SETTLE_MS = 1000;

export function followTheFiesta(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => {
    clearTimeout(timer);
    const time = now();
    const choice = parseFiestaChoice(storedFiesta());
    useAppStore.getState().setFiesta(currentFiesta(time, choice));
    const next = Math.min(
      nextFiestaChange(time),
      choice !== null && choice.until > time ? choice.until : Infinity,
    );
    timer = setTimeout(update, Math.min(LONGEST_TIMEOUT_MS, next - time + SETTLE_MS));
  };
  const wake = () => {
    if (document.visibilityState === "visible") update();
  };
  update();
  document.addEventListener("visibilitychange", wake);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", wake);
  };
}

import { nextSunChange } from "../domain/sky/sun.ts";
import { currentLighting, parseChoice } from "../domain/view/lighting.ts";
import { ORIGIN } from "../domain/model/area.ts";
import { now } from "../platform/clock.ts";
import { storedLighting } from "../platform/language.ts";
import { useAppStore } from "../state/store.ts";

const LONGEST_TIMEOUT_MS = 2_147_000_000;
const SETTLE_MS = 1000;

export function followTheSun(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => {
    clearTimeout(timer);
    const time = now();
    const choice = parseChoice(storedLighting());
    useAppStore.getState().setLighting(currentLighting(time, ORIGIN, choice));
    const next = Math.min(
      nextSunChange(time, ORIGIN),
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

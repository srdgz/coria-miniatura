import {
  SOUND_NAMES,
  soundClipName,
  soundCreditsSchema,
  type SoundCredits,
  type SoundName,
} from "../domain/sound/credits.ts";

const CREDITS = "./sounds/sounds.json";

const credits = import.meta.glob<unknown>("./sounds/sounds.json", { eager: true, import: "default" });
const clips = import.meta.glob<string>("./sounds/*.mp3", { eager: true, query: "?url", import: "default" });

export const soundCredits: SoundCredits = soundCreditsSchema.parse(credits[CREDITS]);

export function soundUrls(): Record<SoundName, string> {
  return Object.fromEntries(
    SOUND_NAMES.map((name) => {
      const url = clips[`./sounds/${soundClipName(name)}`];
      if (url === undefined) throw new Error(`The sound ${name} is missing`);
      return [name, url];
    }),
  ) as Record<SoundName, string>;
}

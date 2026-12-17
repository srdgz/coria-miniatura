import { z } from "zod";
import { isReusableLicence } from "../landmarks/photos.ts";

export const SOUND_NAMES = ["strike", "peal", "storks", "river", "crowd"] as const;

export type SoundName = (typeof SOUND_NAMES)[number];

export const soundCreditSchema = z.object({
  file: z.string().min(1),
  clip: z.string().regex(/^[a-z]+\.mp3$/),
  author: z.string().min(1),
  licence: z.string().refine(isReusableLicence),
  licenceUrl: z.url().nullable(),
  page: z.url(),
});

export type SoundCredit = z.infer<typeof soundCreditSchema>;

export const soundCreditsSchema = z.object(
  Object.fromEntries(SOUND_NAMES.map((name) => [name, soundCreditSchema])) as Record<
    SoundName,
    typeof soundCreditSchema
  >,
);

export type SoundCredits = z.infer<typeof soundCreditsSchema>;

export function soundClipName(name: SoundName): string {
  return `${name}.mp3`;
}

export type Recording = { readonly credit: SoundCredit; readonly names: readonly SoundName[] };

export function creditedRecordings(credits: SoundCredits): Recording[] {
  const byFile = new Map<string, { credit: SoundCredit; names: SoundName[] }>();
  for (const name of SOUND_NAMES) {
    const credit = credits[name];
    const recording = byFile.get(credit.file);
    if (recording === undefined) byFile.set(credit.file, { credit, names: [name] });
    else recording.names.push(name);
  }
  return [...byFile.values()];
}

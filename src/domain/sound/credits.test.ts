import { describe, expect, it } from "vitest";
import {
  SOUND_NAMES,
  creditedRecordings,
  soundClipName,
  soundCreditsSchema,
  type SoundCredit,
} from "./credits.ts";

const credit = (file: string, clip: string): SoundCredit => ({
  file,
  clip,
  author: "Someone",
  licence: "CC0",
  licenceUrl: null,
  page: "https://commons.wikimedia.org/wiki/File:Example.ogg",
});

const credits = {
  strike: credit("Bells.wav", "strike.mp3"),
  peal: credit("Bells.wav", "peal.mp3"),
  storks: credit("Storks.ogg", "storks.mp3"),
  river: credit("River.ogg", "river.mp3"),
  crowd: credit("Crowd.wav", "crowd.mp3"),
};

describe("sound credits", () => {
  it("names one clip per sound", () => {
    expect(SOUND_NAMES.map(soundClipName)).toEqual([
      "strike.mp3",
      "peal.mp3",
      "storks.mp3",
      "river.mp3",
      "crowd.mp3",
    ]);
  });

  it("accepts every sound with a reusable licence and refuses a missing one or a closed licence", () => {
    expect(soundCreditsSchema.parse(credits)).toEqual(credits);
    expect(soundCreditsSchema.safeParse({ ...credits, river: undefined }).success).toBe(false);
    expect(
      soundCreditsSchema.safeParse({
        ...credits,
        storks: { ...credits.storks, licence: "All rights reserved" },
      }).success,
    ).toBe(false);
  });

  it("credits each recording once, even when two clips come from it", () => {
    expect(creditedRecordings(credits).map(({ credit, names }) => [credit.file, names])).toEqual([
      ["Bells.wav", ["strike", "peal"]],
      ["Storks.ogg", ["storks"]],
      ["River.ogg", ["river"]],
      ["Crowd.wav", ["crowd"]],
    ]);
  });
});

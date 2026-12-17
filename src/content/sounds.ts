import type { SoundName } from "../domain/sound/credits.ts";

export type SoundClip = {
  readonly file: string;
  readonly startS: number;
  readonly lengthS: number;
  readonly fadeS: number;
  readonly loop: boolean;
  readonly tailS: number;
};

const ALMUDENA = "Toque de campanas en la Catedral de la Almudena.wav";

export const SOUNDS: Readonly<Record<SoundName, SoundClip>> = {
  strike: {
    file: "Rudziczka kościół Trójcy Świętej dzwon Anioł Pański.mp3",
    startS: 2.5,
    lengthS: 0.95,
    fadeS: 0.35,
    loop: false,
    tailS: 1.6,
  },
  peal: { file: ALMUDENA, startS: 12, lengthS: 14, fadeS: 3, loop: false, tailS: 0 },
  storks: {
    file: "Ciconia ciconia bill-clattering.ogg",
    startS: 10.6,
    lengthS: 6.5,
    fadeS: 1.2,
    loop: false,
    tailS: 0,
  },
  river: {
    file: "Shallow small river with stony riverbed.ogg",
    startS: 0.5,
    lengthS: 14,
    fadeS: 2,
    loop: true,
    tailS: 0,
  },
  crowd: {
    file: "360703 eguobyte large-crowd-medium-distance-stereo.wav",
    startS: 8,
    lengthS: 14,
    fadeS: 2,
    loop: true,
    tailS: 0,
  },
};

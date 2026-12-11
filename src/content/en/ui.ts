import type { UiMessages } from "../es/ui.ts";

export const ui: UiMessages = {
  appName: "Coria, the walled town, in miniature",
  shortName: "Coria in miniature",
  tagline: "The walled town of Coria, drawn in ink and raised in relief.",
  description:
    "Interactive 3D model of the walled town of Coria (Cáceres, Spain), built from the real OpenStreetMap plan and the IGN terrain.",
  sceneLabel: "3D model of the walled town of Coria",
  loading: "Drawing Coria…",
  noWebgl: {
    title: "Your browser cannot show the model",
    body: "The model needs WebGL. Try an up-to-date browser or turn on hardware acceleration.",
  },
  notFound: {
    title: "This street is not on the map",
    body: "The page you are looking for does not exist.",
    back: "Back to the model",
  },
  map: {
    metres: "Metres",
    varas: "Castilian varas",
    north: "N",
  },
  language: {
    label: "Language",
  },
  languageNotice: {
    text: "This model is also available in English.",
    accept: "View in English",
    dismiss: "Close",
  },
  credits: "Map data © OpenStreetMap contributors · MDT05 © Instituto Geográfico Nacional",
};

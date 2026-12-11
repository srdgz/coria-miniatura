import { sheets } from "./sheets.ts";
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
  places: {
    title: "Places",
    toggle: "Places and legend",
    legend: "Legend",
    all: "All",
    showingAll: "Showing all {count} places.",
    showing: "Showing the {category} places: {count}.",
    categories: {
      religious: "Religious",
      defensive: "Defensive",
      engineering: "Engineering",
      civil: "Civic",
      squares: "Squares",
    },
    names: {
      cathedral: "Cathedral of Santa María de la Asunción",
      castle: "Coria Castle",
      walls: "Walls and gates",
      "medieval-bridge": "Medieval Bridge",
      "royal-jail": "Royal Jail Museum",
      "san-pedro-square": "San Pedro Square",
      "madre-de-dios-convent": "Convent of the Madre de Dios",
      "santiago-church": "Church of Santiago",
    },
  },
  landmark: {
    close: "Close the place card",
    explore: "Explore up close",
    directions: "Directions",
    newTab: "(opens in a new tab)",
    tour: "Tour of the places",
    previous: "Previous",
    next: "Next",
    counter: "{current} / {total}",
    position: "Place {current} of {total}",
    facts: "Key facts",
    gallery: "Photographs",
    photoBy: "Photo: {author}",
    original: "Original on Wikimedia Commons",
    sources: "Sources",
    era: "Period",
  },
  sheets,
  credits: "Map data © OpenStreetMap contributors · MDT05 © Instituto Geográfico Nacional",
};

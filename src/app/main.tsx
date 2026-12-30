import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "../styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "./router.tsx";
import { countVisits } from "../platform/analytics.ts";
import { storedSound } from "../platform/language.ts";
import { prefersReducedMotion } from "../platform/media.ts";
import { useAppStore } from "../state/store.ts";
import { followTheFiesta } from "./fiesta.ts";
import { followTheSun } from "./lighting.ts";
import { applyThemeVariables } from "./theme.ts";

followTheSun();
followTheFiesta();
useAppStore.getState().setLifePaused(prefersReducedMotion());
useAppStore.getState().setSound(storedSound());
applyThemeVariables(document.documentElement, useAppStore.getState().lighting);
useAppStore.subscribe((state, previous) => {
  if (state.lighting !== previous.lighting) applyThemeVariables(document.documentElement, state.lighting);
});

document.querySelector("title[data-prerendered]")?.remove();

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element");

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

void countVisits();

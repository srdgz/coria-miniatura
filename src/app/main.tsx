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
import { initialLighting } from "../domain/view/lighting.ts";
import { storedLighting } from "../platform/language.ts";
import { prefersDarkScheme } from "../platform/media.ts";
import { useAppStore } from "../state/store.ts";
import { applyThemeVariables } from "./theme.ts";

useAppStore.getState().setLighting(initialLighting(storedLighting(), prefersDarkScheme()));
applyThemeVariables(document.documentElement, useAppStore.getState().lighting);
useAppStore.subscribe((state, previous) => {
  if (state.lighting !== previous.lighting) applyThemeVariables(document.documentElement, state.lighting);
});

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element");

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

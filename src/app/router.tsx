import { createBrowserRouter, type RouteObject } from "react-router";
import { loadMessages } from "../content/messages.ts";
import { ABOUT_SEGMENTS, LOCALES, PLACE_SEGMENTS, homePath, type Locale } from "../domain/i18n/locales.ts";
import { Blank } from "../routes/Blank.tsx";
import { Home } from "../routes/Home.tsx";
import { LocaleLayout } from "../routes/LocaleLayout.tsx";
import { NotFound } from "../routes/NotFound.tsx";

const localeRoute = (locale: Locale): RouteObject => ({
  id: locale,
  path: homePath(locale),
  loader: () => loadMessages(locale),
  HydrateFallback: Blank,
  Component: LocaleLayout,
  children: [
    { index: true, Component: Home },
    { path: `${PLACE_SEGMENTS[locale]}/:slug`, Component: Home },
    { path: ABOUT_SEGMENTS[locale], Component: Home },
    { path: "*", Component: NotFound },
  ],
});

export const router = createBrowserRouter(LOCALES.map(localeRoute));

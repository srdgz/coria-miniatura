import type { Locale } from "../domain/i18n/locales.ts";
import { ui as spanish, type UiMessages } from "./es/ui.ts";

export type { UiMessages };

export const SPANISH: UiMessages = spanish;

export const LANGUAGE_NAMES = { es: "Español", en: "English", pt: "Português" } as const satisfies Record<
  Locale,
  string
>;

const loaders: Record<Locale, () => Promise<UiMessages>> = {
  es: () => Promise.resolve(spanish),
  en: () => import("./en/ui.ts").then((module) => module.ui),
  pt: () => import("./pt/ui.ts").then((module) => module.ui),
};

const cache = new Map<Locale, Promise<UiMessages>>();

export function loadMessages(locale: Locale): Promise<UiMessages> {
  const cached = cache.get(locale) ?? loaders[locale]();
  cache.set(locale, cached);
  return cached;
}

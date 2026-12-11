export const LOCALES = ["es", "en", "pt"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

export const LANGUAGE_TAGS = { es: "es-ES", en: "en-GB", pt: "pt-PT" } as const satisfies Record<
  Locale,
  string
>;

export type Screen = { readonly kind: "home" };

export const HOME: Screen = { kind: "home" };

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

const SEGMENTS: Record<Screen["kind"], Record<Locale, string>> = { home: { es: "", en: "", pt: "" } };

export function pathFor(locale: Locale, screen: Screen): string {
  const prefix = locale === DEFAULT_LOCALE ? "" : `/${locale}`;
  const segment = SEGMENTS[screen.kind][locale];
  return `${prefix}/${segment}`.replace(/\/+$/, "") || "/";
}

export function homePath(locale: Locale): string {
  return pathFor(locale, HOME);
}

export function parsePath(pathname: string): { readonly locale: Locale; readonly screen: Screen | null } {
  const segments = pathname.split("/").filter((segment) => segment !== "");
  const first = segments[0] ?? "";
  const locale = first !== DEFAULT_LOCALE && isLocale(first) ? first : DEFAULT_LOCALE;
  const rest = locale === DEFAULT_LOCALE ? segments : segments.slice(1);
  return { locale, screen: rest.join("/") === SEGMENTS.home[locale] ? HOME : null };
}

export function translatePath(pathname: string, target: Locale): string {
  return pathFor(target, parsePath(pathname).screen ?? HOME);
}

export function localeOfTag(tag: string): Locale | null {
  const primary = tag.toLowerCase().split("-", 1).join("");
  return isLocale(primary) ? primary : null;
}

export type SuggestionInput = {
  readonly current: Locale;
  readonly stored: string | null;
  readonly preferred: readonly string[];
};

export function suggestLocale({ current, stored, preferred }: SuggestionInput): Locale | null {
  const chosen = stored !== null && isLocale(stored) ? stored : null;
  const wanted = chosen ?? preferred.map(localeOfTag).find((locale) => locale !== null) ?? null;
  return wanted === null || wanted === current ? null : wanted;
}

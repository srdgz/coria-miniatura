import type { LandmarkId } from "../landmarks/catalogue.ts";
export const LOCALES = ["es", "en", "pt"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

export const LANGUAGE_TAGS = { es: "es-ES", en: "en-GB", pt: "pt-PT" } as const satisfies Record<
  Locale,
  string
>;

export type Screen =
  | { readonly kind: "home" }
  | { readonly kind: "about" }
  | { readonly kind: "landmark"; readonly id: LandmarkId };

export const HOME: Screen = { kind: "home" };

export const ABOUT: Screen = { kind: "about" };

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export const PLACE_SEGMENTS: Record<Locale, string> = { es: "lugar", en: "place", pt: "local" };

export const ABOUT_SEGMENTS: Record<Locale, string> = { es: "acerca", en: "about", pt: "sobre" };

export const LANDMARK_SLUGS: Record<LandmarkId, Record<Locale, string>> = {
  cathedral: { es: "catedral", en: "cathedral", pt: "catedral" },
  castle: { es: "castillo", en: "castle", pt: "castelo" },
  walls: { es: "muralla", en: "walls", pt: "muralha" },
  "medieval-bridge": { es: "puente-medieval", en: "medieval-bridge", pt: "ponte-medieval" },
  "royal-jail": { es: "carcel-real", en: "royal-jail", pt: "cadeia-real" },
  "san-pedro-square": { es: "plaza-san-pedro", en: "san-pedro-square", pt: "praca-de-san-pedro" },
  "madre-de-dios-convent": {
    es: "convento-madre-de-dios",
    en: "madre-de-dios-convent",
    pt: "convento-madre-de-dios",
  },
  "santiago-church": { es: "iglesia-santiago", en: "santiago-church", pt: "igreja-de-santiago" },
  "conciliar-seminary": { es: "seminario-conciliar", en: "conciliar-seminary", pt: "seminario-conciliar" },
  "episcopal-jail": { es: "carcel-episcopal", en: "episcopal-jail", pt: "cadeia-episcopal" },
};

export function landmarkScreen(id: LandmarkId): Screen {
  return { kind: "landmark", id };
}

export const SCREENS: readonly Screen[] = [
  HOME,
  ABOUT,
  ...(Object.keys(LANDMARK_SLUGS) as LandmarkId[]).map(landmarkScreen),
];

function restOf(locale: Locale, screen: Screen): string {
  if (screen.kind === "home") return "";
  if (screen.kind === "about") return ABOUT_SEGMENTS[locale];
  return `${PLACE_SEGMENTS[locale]}/${LANDMARK_SLUGS[screen.id][locale]}`;
}

export function pathFor(locale: Locale, screen: Screen): string {
  const prefix = locale === DEFAULT_LOCALE ? "" : `/${locale}`;
  const rest = restOf(locale, screen);
  return `${prefix}/${rest}`.replace(/\/+$/, "") || "/";
}

export function homePath(locale: Locale): string {
  return pathFor(locale, HOME);
}

function screenOf(locale: Locale, rest: readonly string[]): Screen | null {
  if (rest.length === 0) return HOME;
  const [segment, slug] = rest;
  if (rest.length === 1 && segment === ABOUT_SEGMENTS[locale]) return ABOUT;
  if (rest.length !== 2 || segment !== PLACE_SEGMENTS[locale]) return null;
  const found = (Object.keys(LANDMARK_SLUGS) as LandmarkId[]).find(
    (id) => LANDMARK_SLUGS[id][locale] === slug,
  );
  return found === undefined ? null : landmarkScreen(found);
}

export function parsePath(pathname: string): { readonly locale: Locale; readonly screen: Screen | null } {
  const segments = pathname.split("/").filter((segment) => segment !== "");
  const first = segments[0] ?? "";
  const locale = first !== DEFAULT_LOCALE && isLocale(first) ? first : DEFAULT_LOCALE;
  const rest = locale === DEFAULT_LOCALE ? segments : segments.slice(1);
  return { locale, screen: screenOf(locale, rest) };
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

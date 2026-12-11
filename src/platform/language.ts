const STORAGE_KEY = "coria.locale";

export function storedLanguage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storeLanguage(language: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    return;
  }
}

export function preferredLanguages(): readonly string[] {
  return navigator.languages.length > 0 ? navigator.languages : [navigator.language];
}

const LIGHTING_KEY = "coria.lighting";

export function storedLighting(): string | null {
  try {
    return window.localStorage.getItem(LIGHTING_KEY);
  } catch {
    return null;
  }
}

export function storeLighting(lighting: string): void {
  try {
    window.localStorage.setItem(LIGHTING_KEY, lighting);
  } catch {
    return;
  }
}

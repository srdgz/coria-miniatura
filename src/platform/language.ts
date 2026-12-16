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

const SOUND_KEY = "coria.sound";

export function storedSound(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function storeSound(on: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    return;
  }
}

const FIESTA_KEY = "coria.fiesta";

export function storedFiesta(): string | null {
  try {
    return window.localStorage.getItem(FIESTA_KEY);
  } catch {
    return null;
  }
}

export function storeFiesta(choice: string): void {
  try {
    window.localStorage.setItem(FIESTA_KEY, choice);
  } catch {
    return;
  }
}

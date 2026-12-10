import { cssVariables } from "../theme/tokens.ts";

export function applyThemeVariables(root: HTMLElement): void {
  for (const [name, value] of Object.entries(cssVariables())) {
    root.style.setProperty(name, value);
  }
}

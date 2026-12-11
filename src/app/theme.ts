import { cssVariables, type Lighting } from "../theme/tokens.ts";

export function applyThemeVariables(root: HTMLElement, lighting: Lighting = "day"): void {
  for (const [name, value] of Object.entries(cssVariables(lighting))) {
    root.style.setProperty(name, value);
  }
  root.dataset["lighting"] = lighting;
}

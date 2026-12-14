import { Color } from "three";
import { nightStyle } from "../../theme/tokens.ts";
import { nightUniform } from "../materials/hatching.ts";

const WHITE = new Color("#FFFFFF");
const NIGHT = new Color(nightStyle.tint).lerp(WHITE, 0.35);
const mix = new Color();

export function nightTint(target: Color, base: Color = WHITE): Color {
  mix.lerpColors(WHITE, NIGHT, nightUniform.value);
  return target.copy(base).multiply(mix);
}

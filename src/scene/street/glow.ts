import { DataTexture, LinearFilter, RGBAFormat } from "three";

const GLOW_PX = 64;
const STOPS: readonly (readonly [at: number, alpha: number])[] = [
  [0, 1],
  [0.18, 0.95],
  [0.45, 0.25],
  [1, 0],
];

function alphaAt(reach: number): number {
  for (let index = 1; index < STOPS.length; index += 1) {
    const [to, end] = STOPS[index] as readonly [number, number];
    const [from, start] = STOPS[index - 1] as readonly [number, number];
    if (reach <= to) return start + ((end - start) * (reach - from)) / (to - from);
  }
  return 0;
}

export function glowTexture(): DataTexture {
  const pixels = new Uint8Array(GLOW_PX * GLOW_PX * 4);
  const half = GLOW_PX / 2;
  for (let y = 0; y < GLOW_PX; y += 1)
    for (let x = 0; x < GLOW_PX; x += 1) {
      const reach = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
      pixels.set([255, 255, 255, Math.round(alphaAt(reach) * 255)], (y * GLOW_PX + x) * 4);
    }
  const texture = new DataTexture(pixels, GLOW_PX, GLOW_PX, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

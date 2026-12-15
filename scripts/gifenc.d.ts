declare module "gifenc" {
  type Palette = number[][];
  type Encoder = {
    writeFrame: (
      index: Uint8Array,
      width: number,
      height: number,
      options?: { palette?: Palette; delay?: number; repeat?: number },
    ) => void;
    finish: () => void;
    bytes: () => Uint8Array;
  };
  const gifenc: {
    GIFEncoder: () => Encoder;
    quantize: (rgba: Uint8Array, colors: number, options?: { format?: "rgb565" | "rgb444" }) => Palette;
    applyPalette: (rgba: Uint8Array, palette: Palette, format?: "rgb565" | "rgb444") => Uint8Array;
  };
  export default gifenc;
}

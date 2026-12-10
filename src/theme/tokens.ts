export const palette = {
  paper: "#EFE3C8",
  paperShade: "#E2D2AE",
  ink: "#5A4632",
  facade: "#F4EBD6",
  roof: "#B98B6A",
  stone: "#D8C6A0",
  washGreen: "#9DAF86",
  washRiver: "#8FB3B0",
  rubric: "#A23E2B",
  desk: "#D7C6A1",
} as const;

export const draft = {
  building: "#A9A39A",
  outskirts: "#C4BEB4",
  wall: "#8E8474",
  street: "#D3C7AE",
  footpath: "#E3D8BF",
  green: palette.washGreen,
  water: palette.washRiver,
  section: "#C9B48A",
} as const;

export const categoryPigments = {
  religious: "#A23E2B",
  defensive: "#3E4F6B",
  civil: "#A8772B",
  squares: "#8A5A3C",
  nature: "#5F7A4E",
} as const;

export const fonts = {
  display: '"IM Fell English", "Iowan Old Style", Georgia, serif',
  text: '"EB Garamond Variable", "EB Garamond", Georgia, serif',
} as const;

export const camera = {
  fovDeg: 30,
  elevationDeg: 38,
  azimuthDeg: 35,
  margin: 1.04,
} as const;

export const textPairs = [
  { name: "ink on paper", foreground: palette.ink, background: palette.paper },
  { name: "rubric on paper", foreground: palette.rubric, background: palette.paper },
  { name: "ink on desk", foreground: palette.ink, background: palette.desk },
  { name: "paper on rubric", foreground: palette.paper, background: palette.rubric },
] as const;

export const graphicPairs = Object.entries(categoryPigments).map(([name, color]) => ({
  name: `${name} pigment on paper`,
  foreground: color,
  background: palette.paper,
}));

export function cssVariables(): Record<string, string> {
  return {
    "--color-paper": palette.paper,
    "--color-paper-shade": palette.paperShade,
    "--color-ink": palette.ink,
    "--color-rubric": palette.rubric,
    "--color-desk": palette.desk,
    "--font-display": fonts.display,
    "--font-text": fonts.text,
  };
}

export const palette = {
  paper: "#EFE3C8",
  paperShade: "#E2D2AE",
  ink: "#5A4632",
  facade: "#F4EBD6",
  roof: "#B98B6A",
  roofWash: "#CDA07A",
  stone: "#D8C6A0",
  washGreen: "#9DAF86",
  washRiver: "#8FB3B0",
  rubric: "#A23E2B",
  desk: "#D7C6A1",
} as const;

export const terrainColors = {
  section: "#C9B48A",
} as const;

export const lighting = {
  sky: "#FFF8EA",
  ground: "#C9B48A",
  hemisphere: 1.4,
  sun: 1.6,
  sunPosition: [-500, 900, 400] as readonly [number, number, number],
} as const;

export const inkStyle = {
  color: palette.ink,
  edgeThresholdDeg: 30,
  roofEdgeThresholdDeg: 12,
  edgeOpacity: 0.85,
  hatchSpacingM: 0.9,
  hatchLineRatio: 0.22,
  hatchThreshold: 0.72,
  crossHatchThreshold: 0.42,
  hatchOpacity: 0.75,
  paperGrain: 0.07,
} as const;

export const windowStyle = {
  sillM: 1,
  heightM: 1.3,
  widthM: 0.9,
  spacingM: 3.4,
  marginM: 1.6,
  gap: 0.22,
  headroomM: 0.3,
  ink: 0.72,
} as const;

export const treeStyle = {
  crown: palette.washGreen,
  radiusM: 2.3,
  trunkM: 1.6,
  outlineScale: 1.08,
  outlineM: 0.12,
} as const;

export const sheetStyle = {
  shadow: palette.paperShade,
  shadowOpacity: 0.85,
  shadowOffset: [5, 7] as readonly [number, number],
  shadowDrop: 0.4,
} as const;

export const cartographyStyle = {
  marginPxPerM: 3,
  labelHeightM: 5,
  labelPxPerM: 12,
  labelLiftM: 0.35,
  labelHaloPx: 5,
  varaM: 0.8359,
  scaleStepM: 50,
  scaleSteps: 4,
  scaleStepVaras: 50,
} as const;

export const washStyle = {
  fillOpacity: 0.78,
  edgeOpacity: 0.55,
  edgeWidthPx: 3,
  edgeBlurPx: 1.5,
  greenEdge: "#6F8A5C",
  riverEdge: "#5F8C8A",
} as const;

export const streetStyle = {
  casingPx: 1.2,
  casingOpacity: 0.55,
  pathDashPx: [4, 3] as readonly number[],
  pathWidthPx: 1.2,
} as const;

export const categoryPigments = {
  religious: "#A23E2B",
  defensive: "#3E4F6B",
  engineering: "#6B4E71",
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
  portrait: { elevationDeg: 46, azimuthDeg: 12 },
  place: {
    elevationDeg: 34,
    flatElevationDeg: 58,
    margin: 1.9,
    closeMargin: 1.05,
    minDistanceM: 110,
    orbitDegPerSecond: 8,
    smoothTime: 0.55,
  },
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

export const markerStyle = {
  sizePx: 40,
  liftM: 9,
  texturePx: 128,
  dimmedOpacity: 0.3,
  pointedScale: 1.3,
} as const;

export const sketchStyle = { color: palette.paper, edgeOpacity: 0.4 } as const;

export const landmarkTones = {
  ashlar: "#DCC394",
  stone: palette.stone,
  plaster: palette.facade,
  tile: palette.roof,
  opening: "#6E5A44",
  paving: "#E3D2AC",
} as const;

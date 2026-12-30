export const palette = {
  paper: "#EFE3C8",
  ink: "#5A4632",
  facade: "#F4EBD6",
  roof: "#B98B6A",
  roofWash: "#CDA07A",
  stone: "#D8C6A0",
  washGreen: "#9DAF86",
  washRiver: "#8FB3B0",
  rubric: "#A23E2B",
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

export const nightStyle = {
  tint: "#3B4668",
  ink: "#10141F",
  windowGlow: "#F5A64A",
  windowGlowSoft: "#FFE3AA",
  windowLit: 0.34,
  lamp: "#FFD796",
  lampSpacingM: 24,
  squareLampSpacingM: 12,
  lampHeightM: 4.5,
  lampSizePx: 9,
  lampIron: "#2A2520",
  floodlight: "#FFF1DC",
  floodlit: {
    cathedral: { strength: 0.82, spots: 1 },
    castle: { strength: 0.5, spots: 0.55 },
  },
  floodSpots: "#FFE2B0",
  lanternDay: "#E9E1CB",
  fadeSeconds: 0.9,
  flatLight: 0.35,
} as const;

export const treeStyle = {
  crown: palette.washGreen,
  radiusM: 2.3,
  trunkM: 1.6,
  outlineScale: 1.08,
  outlineM: 0.12,
} as const;

export const soundStyle = {
  bells: { level: 0.9, nearM: 90, rolloff: 0.6 },
  storks: { level: 0.14, nearM: 40, rolloff: 1 },
  river: { level: 0.0016, zone: { innerM: 60, outerM: 256 } },
  crowd: { hush: 0.006, level: 0.09, zone: { innerM: 120, outerM: 480 } },
  panWidth: 0.7,
  catchUpS: 5,
} as const;

export const lifeStyle = {
  clothes: ["#A23E2B", "#3E4F6B", "#6B4E71", "#A8772B", "#5F7A4E", "#8A5A3C", "#4F6F78", "#C48A5A"],
  cars: ["#F6F3EC", "#E9DEC6", "#BCD3E0", "#8FB6CF", "#F6F3EC", "#D9C9A8", "#A9C4D4"],
  glass: "#C4DCEA",
  signalBox: "#2F3A33",
  signalLights: { green: "#3FBF6A", amber: "#F0A830", red: "#E0402F", off: "#1E2621" },
  skin: "#E8C9A6",
  storkBody: "#FBF8F1",
  storkWing: "#2A2520",
  storkBeak: "#C0442F",
  nest: "#7A5C40",
  flag: "#A23E2B",
  pole: "#5A4632",
  cloud: "#FFFDF9",
  cloudInk: "#5A4632",
  cloudShade: "#D8CFC1",
  outline: "#3A2E22",
  outlineScale: 1.14,
  vehicleOutline: { scale: 1.07, centre: 0.9 },
  zebraOpacity: 0.45,
  carLengthM: 4.2,
  scaleDistanceM: 200,
  maxScale: 1.5,
  storkSize: 0.7,
  cloudNearSizes: 7,
  cloudClearSizes: 11,
} as const;

export const baseShadowStyle = {
  color: "rgba(60, 48, 36, 0.55)",
  opacity: 0.45,
  scale: 1.25,
  drop: 40,
  offset: [18, 26] as readonly [number, number],
} as const;

export const cartographyStyle = {
  labelHeightM: 5,
  labelPxPerM: 12,
  labelLiftM: 0.35,
  labelHaloPx: 5,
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
  display: '"Newsreader Variable", "Iowan Old Style", Georgia, serif',
  text: '"Atkinson Hyperlegible Next Variable", "Segoe UI", system-ui, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, "Cascadia Mono", monospace',
} as const;

export type Lighting = "day" | "night";

export const uiColors = {
  day: {
    background: "#F8F6F1",
    backgroundEdge: "#EEEAE2",
    surface: "#FFFDF9",
    line: "#E4DDD1",
    ink: "#2A2520",
    muted: "#5C534A",
    accent: "#A23E2B",
    inverse: "#24201C",
    onInverse: "#FFFDF9",
    focus: "#A23E2B",
  },
  night: {
    background: "#171A22",
    backgroundEdge: "#0F1117",
    surface: "#222632",
    line: "#3A3F4D",
    ink: "#EFE9DE",
    muted: "#BDB4A6",
    accent: "#F0A07F",
    inverse: "#EFE9DE",
    onInverse: "#1B1E27",
    focus: "#F0A07F",
  },
} as const satisfies Record<Lighting, Record<string, string>>;

export const camera = {
  fovDeg: 30,
  elevationDeg: 38,
  azimuthDeg: 35,
  margin: 1.32,
  portrait: { elevationDeg: 46, azimuthDeg: 12 },
  place: {
    elevationDeg: 34,
    flatElevationDeg: 58,
    margin: 1.9,
    closeMargin: 1.05,
    minDistanceM: 110,
    orbitDegPerSecond: 8,
    chapterSwing: { turnDeg: 14, swayDeg: -5 },
    smoothTime: 0.55,
  },
} as const;

export const nightPigments = {
  religious: "#E08A75",
  defensive: "#93A8CF",
  engineering: "#B79ABF",
  civil: "#D9AE62",
  squares: "#C99877",
  nature: "#9DBB89",
} as const satisfies Record<keyof typeof categoryPigments, string>;

const LIGHTINGS: readonly Lighting[] = ["day", "night"];

export const textPairs = LIGHTINGS.flatMap((lighting) => {
  const colors = uiColors[lighting];
  return [
    { name: `${lighting}: ink on surface`, foreground: colors.ink, background: colors.surface },
    { name: `${lighting}: ink on background`, foreground: colors.ink, background: colors.background },
    { name: `${lighting}: muted on surface`, foreground: colors.muted, background: colors.surface },
    { name: `${lighting}: muted on background`, foreground: colors.muted, background: colors.background },
    { name: `${lighting}: accent on surface`, foreground: colors.accent, background: colors.surface },
    { name: `${lighting}: accent on background`, foreground: colors.accent, background: colors.background },
    { name: `${lighting}: inverse text`, foreground: colors.onInverse, background: colors.inverse },
  ];
});

export const graphicPairs = [
  ...Object.entries(categoryPigments).map(([name, color]) => ({
    name: `day: ${name} pigment on surface`,
    foreground: color,
    background: uiColors.day.surface,
  })),
  ...Object.entries(nightPigments).map(([name, color]) => ({
    name: `night: ${name} pigment on surface`,
    foreground: color,
    background: uiColors.night.surface,
  })),
  ...LIGHTINGS.flatMap((lighting) => [
    {
      name: `${lighting}: focus ring on background`,
      foreground: uiColors[lighting].focus,
      background: uiColors[lighting].background,
    },
    {
      name: `${lighting}: control border on surface`,
      foreground: uiColors[lighting].muted,
      background: uiColors[lighting].surface,
    },
  ]),
];

export function cssVariables(lighting: Lighting = "day"): Record<string, string> {
  const colors = uiColors[lighting];
  const pigments = lighting === "day" ? categoryPigments : nightPigments;
  return {
    "--color-background": colors.background,
    "--color-background-edge": colors.backgroundEdge,
    "--color-surface": colors.surface,
    "--color-line": colors.line,
    "--color-ink": colors.ink,
    "--color-muted": colors.muted,
    "--color-accent": colors.accent,
    "--color-inverse": colors.inverse,
    "--color-on-inverse": colors.onInverse,
    "--color-focus": colors.focus,
    "--color-fiesta": fiestaStyle.red,
    ...Object.fromEntries(Object.entries(pigments).map(([name, color]) => [`--pigment-${name}`, color])),
    "--font-display": fonts.display,
    "--font-text": fonts.text,
    "--font-mono": fonts.mono,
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

export const fiestaStyle = {
  white: "#F4F0E8",
  red: "#C42A22",
  clothes: ["#F4F0E8", "#F4F0E8", "#F4F0E8", "#F4F0E8", "#F4F0E8", "#F4F0E8", "#D6338A", "#3F9A52"],
  bars: "#6B1E26",
  fence: {
    panelM: 3,
    heightM: 2,
    rails: [0.35, 0.85, 1.35, 1.88],
    railM: 0.17,
    postM: 0.12,
    color: "#8E1F28",
  },
  panel: "#F2EEE6",
  seat: "#8C6B4C",
  rope: "#3A2E22",
  bull: "#221C18",
  horn: "#E9DFC9",
  steer: "#F2EEE6",
  bell: "#B08A3A",
  toril: "#5A3A26",
  logs: "#5A3A26",
  flame: "#F29A35",
  flameCore: "#FFE08A",
  fireGlow: "#FFB25A",
  fireGlowPx: 140,
  walkers: 120,
  capazoRing: { count: 44, radiusM: 9, seed: 2306 },
} as const;

/**
 * "Ligne Claire editorial" color & typography tokens.
 *
 * Identity: warm cream paper, dark slate-green ink, bright azure blue
 * accent, sage map backgrounds. Serif (Newsreader) for the brand and headings,
 * sans (Inter) for the interface. Source: Figma design "L'actualité sur la carte".
 *
 * Source of truth for the colors, independent of any UI framework. Plugged
 * into a Mantine theme (`createTheme`) in the apps.
 *
 * Scales are tuples of 10 shades (light → dark), in the format expected
 * by Mantine (`MantineColorsTuple`).
 */

export type ColorScale = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

/**
 * Editorial accent — bright azure blue (#2563eb at index 6).
 * (Exported as `brick` for historical reasons; it is no longer red.)
 */
export const accent: ColorScale = [
  '#eef3fe',
  '#e2ebfe',
  '#bcd2fb',
  '#93b4f8',
  '#6090f2',
  '#3b73ee',
  '#2563eb',
  '#1d53c9',
  '#1b47a8',
  '#16387f',
];

/** Ink — dark slate green, text & neutrals (#232e2d at index 8). */
export const ink: ColorScale = [
  '#f4f6f4',
  '#e7eae8',
  '#ced5d1',
  '#b0bbb5',
  '#8d9b93',
  '#6b7a72',
  '#4e5d55',
  '#39463f',
  '#232e2d',
  '#161e1d',
];

/** Sage — map backgrounds / cool surfaces (#e2ebe8 at index 1). */
export const sage: ColorScale = [
  '#f1f5f3',
  '#e2ebe8',
  '#cfdcd6',
  '#b7c8c0',
  '#9eb3a9',
  '#869f93',
  '#6f8a7d',
  '#5a7067',
  '#475851',
  '#33403b',
];

/** Shade index used as the "main" color (Mantine primaryShade). */
export const primaryShade = 6;

/** Semantic tokens — usage colors, pointing at the palette. */
export const semanticColors = {
  /** Brand / accent / primary actions hue (bright azure blue). */
  primary: accent[6], // #2563eb
  /** Very soft accent background (active tab, highlight). */
  primarySoft: accent[1], // #e2ebfe
  /** Page background — warm cream paper. */
  paper: '#fbfaf6',
  /** White surface (search field, cards on a cream background). */
  surface: '#ffffff',
  /** Map background — sage. */
  mapBg: '#e2ebe8', // sage[1]
  /** Ink — main text. */
  ink: '#232e2d',
  /** Secondary / muted text. */
  inkMuted: '#727a73',
  /** Subtle labels on the map. */
  mapLabel: '#849087',
  /** Thin borders. */
  border: '#d7dbd3',
} as const;

/** Typography tokens. */
export const typography = {
  /** Editorial serif — brand, headings, news previews. */
  serif: "'Newsreader', Georgia, 'Times New Roman', serif",
  /** Sans — interface, metadata, navigation. */
  sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
} as const;

/** Radii & drop shadow of the floating cards (from Figma). */
export const elevation = {
  radius: 8,
  cardShadow: '0 3px 14px rgba(39, 59, 45, 0.08)',
} as const;

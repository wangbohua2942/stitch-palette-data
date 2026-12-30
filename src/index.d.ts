export type PaletteBrand = "dmc" | "anchor" | "cosmo" | "perler" | "hama" | "artkal";

export interface PaletteColor {
  code: string;
  name: string;
  r: number;
  g: number;
  b: number;
  hex: string;
  starter: boolean;
}

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

export const PALETTES: Record<PaletteBrand, PaletteColor[]>;
export const PALETTE_COUNTS: Record<PaletteBrand, number>;
export const CHART_SYMBOLS: readonly string[];

export function getBrandPalette(brand: PaletteBrand): PaletteColor[];
export function rgbToLab(r: number, g: number, b: number): LabColor;
export function ciede2000(c1: LabColor, c2: LabColor): number;
export function findNearestColor(
  r: number,
  g: number,
  b: number,
  brandOrCandidates: PaletteBrand | PaletteColor[],
): { color: PaletteColor; deltaE00: number };

export interface OxsInput {
  title?: string;
  width: number;
  height: number;
  fabricCount?: number;
  palette: Array<PaletteColor & { symbol?: string }>;
  cells: ArrayLike<number>;
}

export function buildOxsXml(input: OxsInput): string;
export function parseOxsXml(xml: string): {
  title: string;
  width: number;
  height: number;
  paletteCount: number;
  stitchCount: number;
};

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(readFileSync(join(__dirname, "../data/palettes.json"), "utf8"));

/** Curated 433-color palette dictionary keyed by brand. */
export const PALETTES = dataset.palettes;

/** Exact counts per brand: 213 DMC, 46 Anchor, 30 Cosmo, 72 Perler, 36 Hama, 36 Artkal. */
export const PALETTE_COUNTS = dataset.counts;

/** Print-safe 64-character ASCII symbol pool (no Unicode emoji blocks). */
export const CHART_SYMBOLS = dataset.symbols;

/** Return a brand's color array. */
export function getBrandPalette(brand) {
  const list = PALETTES[brand];
  if (!list) {
    throw new Error(`Unknown palette brand: ${brand}`);
  }
  return list;
}

/** Convert sRGB (0..255) to CIE L*a*b* (D65). */
export function rgbToLab(r, g, b) {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Exact CIEDE2000 perceptual color difference (ΔE00). */
export function ciede2000(c1, c2) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;

  const C1 = Math.sqrt(c1.a * c1.a + c1.b * c1.b);
  const C2 = Math.sqrt(c2.a * c2.a + c2.b * c2.b);
  const Cbar = (C1 + C2) / 2;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1p = (1 + G) * c1.a;
  const a2p = (1 + G) * c2.a;
  const C1p = Math.sqrt(a1p * a1p + c1.b * c1.b);
  const C2p = Math.sqrt(a2p * a2p + c2.b * c2.b);

  const hp = (ap, bp) => {
    if (ap === 0 && bp === 0) return 0;
    const h = Math.atan2(bp, ap) * deg;
    return h >= 0 ? h : h + 360;
  };
  const h1p = hp(a1p, c1.b);
  const h2p = hp(a2p, c2.b);

  const dLp = c2.L - c1.L;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) dhp = diff;
    else if (diff > 180) dhp = diff - 360;
    else dhp = diff + 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);

  const Lbarp = (c1.L + c2.L) / 2;
  const Cbarp = (C1p + C2p) / 2;

  let Hbarp = h1p + h2p;
  if (C1p * C2p === 0) {
    Hbarp = h1p + h2p;
  } else if (Math.abs(h1p - h2p) <= 180) {
    Hbarp = (h1p + h2p) / 2;
  } else if (h1p + h2p < 360) {
    Hbarp = (h1p + h2p + 360) / 2;
  } else {
    Hbarp = (h1p + h2p - 360) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos((Hbarp - 30) * rad) +
    0.24 * Math.cos(2 * Hbarp * rad) +
    0.32 * Math.cos((3 * Hbarp + 6) * rad) -
    0.2 * Math.cos((4 * Hbarp - 63) * rad);

  const dTheta = 30 * Math.exp(-Math.pow((Hbarp - 275) / 25, 2));
  const Cbarp7 = Math.pow(Cbarp, 7);
  const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + Math.pow(25, 7)));
  const L50 = Math.pow(Lbarp - 50, 2);
  const SL = 1 + (0.015 * L50) / Math.sqrt(20 + L50);
  const SC = 1 + 0.045 * Cbarp;
  const SH = 1 + 0.015 * Cbarp * T;
  const RT = -Math.sin(2 * dTheta * rad) * RC;

  const tL = dLp / SL;
  const tC = dCp / SC;
  const tH = dHp / SH;

  return Math.sqrt(tL * tL + tC * tC + tH * tH + RT * tC * tH);
}

/** Find nearest palette entry to an sRGB triplet using CIEDE2000. */
export function findNearestColor(r, g, b, brandOrCandidates) {
  const candidates = Array.isArray(brandOrCandidates)
    ? brandOrCandidates
    : getBrandPalette(brandOrCandidates);
  const target = rgbToLab(r, g, b);
  let best = candidates[0];
  let bestDelta = Infinity;
  for (const entry of candidates) {
    const delta = ciede2000(target, rgbToLab(entry.r, entry.g, entry.b));
    if (delta < bestDelta) {
      bestDelta = delta;
      best = entry;
    }
  }
  return { color: best, deltaE00: bestDelta };
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Serialize a grid pattern into Open Cross Stitch (.oxs) XML format. */
export function buildOxsXml({ title = "Untitled", width, height, fabricCount = 14, palette, cells }) {
  const paletteXml = palette
    .map(
      (p, i) =>
        `    <palette_item index="${i + 1}" number="${escapeXml(p.code)}" name="${escapeXml(p.name)}" color="${p.hex.slice(1)}" strands="2" symbol="${escapeXml(p.symbol ?? CHART_SYMBOLS[i % CHART_SYMBOLS.length])}"/>`,
    )
    .join("\n");

  const stitchLines = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = cells[y * width + x];
      stitchLines.push(`    <stitch x="${x}" y="${y}" palindex="${idx + 1}" marked="0"/>`);
    }
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<chart>`,
    `  <format comments01="Generated with stitch-palette-data (MIT)"/>`,
    `  <properties oxsversion="1.0" software="stitch-palette-data" chartwidth="${width}" chartheight="${height}" stitchesperinch="${fabricCount}" charttitle="${escapeXml(title)}" palettecount="${palette.length}"/>`,
    `  <palette>`,
    paletteXml,
    `  </palette>`,
    `  <fullstitches>`,
    stitchLines.join("\n"),
    `  </fullstitches>`,
    `</chart>`,
  ].join("\n");
}

/** Parse basic metadata, palette items, and stitch coordinates from an .oxs XML string. */
export function parseOxsXml(xml) {
  const propMatch = xml.match(/<properties\s+([^>]+)\/>/i);
  const getAttr = (src, key) => {
    const m = src.match(new RegExp(`${key}="([^"]*)"`, "i"));
    return m ? m[1] : "";
  };
  const props = propMatch ? propMatch[1] : "";
  const width = Number(getAttr(props, "chartwidth")) || 0;
  const height = Number(getAttr(props, "chartheight")) || 0;
  const title = getAttr(props, "charttitle") || "Untitled";
  const paletteCount = (xml.match(/<palette_item\b/gi) || []).length;
  const stitchCount = (xml.match(/<stitch\b/gi) || []).length;
  return { title, width, height, paletteCount, stitchCount };
}

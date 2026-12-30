import test from "node:test";
import assert from "node:assert/strict";
import {
  PALETTES,
  PALETTE_COUNTS,
  CHART_SYMBOLS,
  rgbToLab,
  ciede2000,
  findNearestColor,
  buildOxsXml,
  parseOxsXml,
} from "../src/index.mjs";

test("exact curated palette counts total 433 colors", () => {
  assert.deepEqual(PALETTE_COUNTS, {
    dmc: 213,
    anchor: 46,
    cosmo: 30,
    perler: 72,
    hama: 36,
    artkal: 36,
  });
  const total = Object.values(PALETTES).reduce((sum, list) => sum + list.length, 0);
  assert.equal(total, 433);
});

test("symbol pool has 64 unique print-safe ASCII characters", () => {
  assert.equal(CHART_SYMBOLS.length, 64);
  assert.equal(new Set(CHART_SYMBOLS).size, 64);
  for (const ch of CHART_SYMBOLS) {
    const code = ch.codePointAt(0);
    assert.ok(code >= 0x21 && code <= 0x7e, `Non-ASCII printable symbol found: ${ch}`);
  }
});

test("CIEDE2000 identity, symmetry, and DMC nearest match", () => {
  const red = rgbToLab(199, 43, 59);
  const blue = rgbToLab(17, 65, 109);
  assert.ok(Math.abs(ciede2000(red, red)) < 1e-10);
  assert.ok(Math.abs(ciede2000(red, blue) - ciede2000(blue, red)) < 1e-10);

  const exact310 = findNearestColor(20, 20, 20, "dmc");
  assert.equal(exact310.color.code, "310");
  assert.equal(exact310.deltaE00, 0);

  const near321 = findNearestColor(200, 44, 60, "dmc");
  assert.equal(near321.color.code, "321");
  assert.ok(near321.deltaE00 < 2);
});

test("OXS XML round-trip serialization and parsing", () => {
  const palette = [PALETTES.dmc[0], PALETTES.dmc[4]]; // B5200, 310
  const xml = buildOxsXml({
    title: "Checker Test",
    width: 2,
    height: 2,
    fabricCount: 14,
    palette,
    cells: [0, 1, 1, 0],
  });
  const parsed = parseOxsXml(xml);
  assert.equal(parsed.title, "Checker Test");
  assert.equal(parsed.width, 2);
  assert.equal(parsed.height, 2);
  assert.equal(parsed.paletteCount, 2);
  assert.equal(parsed.stitchCount, 4);
});

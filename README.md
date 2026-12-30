# stitch-palette-data

Zero-dependency curated craft color palettes (433 shades total), exact **CIEDE2000** perceptual color matching, print-safe ASCII chart symbols, and minimal **Open Cross Stitch (`.oxs`)** XML read/write helpers.

Extracted as a standalone MIT-licensed package from [PixelStitchLab](https://pixelstitchlab.com/), a deterministic client-side pattern studio for cross stitch, crochet, Perler beads, and diamond painting.

## Included Palettes (433 colors)

| Brand | Category | Colors | Notes |
| :--- | :--- | ---: | :--- |
| **DMC** | Stranded cotton floss | 213 | Curated full-spectrum subset (not the full 447-shade line) |
| **Anchor** | Stranded cotton floss | 46 | Core spectrum equivalents |
| **Cosmo** | Lecien Cosmo 25 cotton | 30 | Core spectrum equivalents |
| **Perler** | 5mm / 2.6mm fuse beads | 72 | 32 marked `starter: true` for owned-color filters |
| **Hama** | Midi / Mini fuse beads | 36 | Core European shades |
| **Artkal** | S/C-series fuse beads | 36 | Core pixel-art shades |

Raw JSON lives at `data/palettes.json` along with a 64-character print-safe ASCII symbol pool (no Unicode emoji blocks that disappear inside PDF viewers).

## Usage

Requires Node.js >= 18 (zero runtime dependencies).

```js
import {
  PALETTES,
  findNearestColor,
  buildOxsXml,
  parseOxsXml,
} from "./src/index.mjs";

const match = findNearestColor(200, 44, 60, "dmc");
console.log(match.color.code, match.color.name, match.deltaE00.toFixed(2));
// -> 321 Red ...

const xml = buildOxsXml({
  title: "Tiny Checker",
  width: 2,
  height: 2,
  palette: [PALETTES.dmc[0], PALETTES.dmc[4]],
  cells: [0, 1, 1, 0],
});
console.log(parseOxsXml(xml));
// -> { title: 'Tiny Checker', width: 2, height: 2, paletteCount: 2, stitchCount: 4 }
```

Run tests:

```bash
npm test
```

## Related Browser Tools

If you want a ready-to-use browser interface that uses these exact palettes locally (no server uploads, no signup):

- [Cross Stitch Pattern Maker](https://pixelstitchlab.com/) — photo/text to DMC, Anchor, or Cosmo chart with PDF, SVG, and `.oxs` export.
- [Mosaic Crochet Pattern Maker](https://pixelstitchlab.com/mosaic-crochet-pattern-maker/) — overlay and inset drop-down validation with one-click auto-fix.
- [Perler Bead Pattern Maker](https://pixelstitchlab.com/perler-bead-pattern-maker/) — 5mm / 2.6mm sizing with `29x29` pegboard pagination.

## License

MIT. Thread and bead brand names (DMC, Anchor, Cosmo, Perler, Hama, Artkal) belong to their respective owners. sRGB values are approximate screen references for digital charting.

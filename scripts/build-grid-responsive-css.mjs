#!/usr/bin/env node
/* eslint-disable no-console */

/*
  build-grid-responsive-css.mjs
  Genera il file `src/css/grid-responsive.css` con le classi annidate in `.grid, .grid-responsive`
  (`.grid-responsive` è la variante di `.grid` senza passaggi impliciti, v. src/css/grid.css):
    - livello `baseKey` (xs), senza media query, vale per tutte le dimensioni
    - per ogni breakpoint definito in `media`, un blocco @media
  ciascuno con:
    - le classi `.grid-{key}-{n}`  → imposta il numero di colonne (`--_cols: n`)
    - le classi `> .span-{key}-{n}` → occupa n colonne (`grid-column-end: span n`)

  es: `.grid-responsive.grid-md-3 { --_cols: 3; }` e `.grid-responsive > .span-md-2 { grid-column-end: span 2; }`

  utilizzo: `node scripts/build-grid-responsive-css.mjs`
*/

import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';
import { writeFile } from 'node:fs/promises';
import stylelint from 'stylelint';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── parametri ─────────────────────────────────────────────────────────────

const target_file = '../src/css/grid-responsive.css';

// livello base senza media query (es. `.grid-xs-2`)
const baseKey = 'xs';

// breakpoint: la chiave è il suffisso usato nel nome della classe (es. `.grid-md-3`),
// il valore è il nome della custom media definita in src/custom-media.css
const media = {
  sm: '--media-small-viewport-up',
  md: '--media-medium-viewport-up',
  lg: '--media-large-viewport-up',
  xl: '--media-xlarge-viewport-up',
  xxl: '--media-xxlarge-viewport-up',
};

// numero di colonne della griglia: genera `.grid-{media}-{min}` … `.grid-{media}-{max}`
const grid = { min: 2, max: 10 };

// span delle celle: genera `.span-{media}-{min}` … `.span-{media}-{max}`
const span = { min: 2, max: 6 };

const stylelintConfigPath = path.resolve(__dirname, '../stylelint.config.mjs');

// ── helpers ───────────────────────────────────────────────────────────────

const range = ({ min, max }) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

const fileHeader =
  '/* FILE GENERATO AUTOMATICAMENTE — non modificare.\n' +
  '   Generato da `node scripts/build-grid-responsive-css.mjs` */\n\n';

// regole di un livello (`key`: xs, sm, md, ecc.)
function buildRules(key, indent) {
  let out = '';

  for (const n of range(grid)) {
    out += `${indent}&.grid-${key}-${n} {\n${indent}  --_cols: ${n};\n${indent}}\n`;
  }

  out += '\n';

  for (const n of range(span)) {
    out += `${indent}> .span-${key}-${n} {\n${indent}  grid-column-end: span ${n};\n${indent}}\n`;
  }

  return out;
}

function buildCss() {
  let out = '.grid, .grid-responsive {\n';

  out += buildRules(baseKey, '  ');

  for (const [mediaKey, mediaVar] of Object.entries(media)) {
    out += `\n  @media (${mediaVar}) {\n`;
    out += buildRules(mediaKey, '    ');
    out += '  }\n';
  }

  out += '}\n';

  return fileHeader + out;
}

// ── build ─────────────────────────────────────────────────────────────────

const dest = path.resolve(__dirname, target_file);
await writeFile(dest, buildCss());

const stylelintConfig = await import(stylelintConfigPath).then((m) => m.default);

await stylelint.lint({
  config: stylelintConfig,
  files: [dest],
  fix: true,
});

// ── log ───────────────────────────────────────────────────────────────────

const short = (p) => p.replace(path.resolve(__dirname, '..') + path.sep, '');
const mediaCount = Object.keys(media).length;

console.log(styleText(['yellow'], `[build-grid-responsive-css] dest file : ${short(dest)}`));
console.log(styleText(['green'],
  `[build-grid-responsive-css] ${mediaCount} breakpoint × (${range(grid).length} grid + ${range(span).length} span)`
));
console.log(styleText(['green'], '**** DONE ****'));

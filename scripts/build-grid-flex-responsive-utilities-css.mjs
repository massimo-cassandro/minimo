#!/usr/bin/env node
/* eslint-disable no-console */

/*
  build-grid-flex-responsive-utilities-css.mjs
  Genera il file `src/css/grid-flex-responsive-utilities.css` con le classi di utilità comuni
  a flex e grid (allineamenti e gap):
    - classi del contenitore (`align-items-*`, `justify-content-*`, `align-content-*`, `gap-*`, ...),
      annidate in `:is(.flex, .grid, .grid-responsive)`: specificità 0,2,0, prevalgono sempre
      sulle regole base di `.flex` e `.grid` indipendentemente dall'ordine degli import,
      e non hanno effetto su elementi che non sono contenitori flex o grid
    - classi degli elementi figli (`align-self-*`, `justify-self-*`), globali
  per ciascuna:
    - livello base senza infisso e senza media query (es. `.align-items-center`)
    - per ogni breakpoint definito in `media`, la variante con infisso in un blocco @media
      (es. `.align-items-md-center`)

  La cascata è mobile-first: ogni breakpoint mantiene il valore del precedente finché non viene ridefinito.

  utilizzo: `node scripts/build-grid-flex-responsive-utilities-css.mjs`
*/

import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';
import { writeFile } from 'node:fs/promises';
import stylelint from 'stylelint';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── parametri ─────────────────────────────────────────────────────────────

const target_file = '../src/css/grid-flex-responsive-utilities.css';

// breakpoint: la chiave è l'infisso usato nel nome della classe (es. `.align-items-md-center`),
// il valore è il nome della custom media definita in src/custom-media.css
// (stessi valori di scripts/build-grid-responsive-css.mjs)
const media = {
  sm: '--media-small-viewport-up',
  md: '--media-medium-viewport-up',
  lg: '--media-large-viewport-up',
  xl: '--media-xlarge-viewport-up',
  xxl: '--media-xxlarge-viewport-up',
};

// selettore dei contenitori a cui si applicano le classi del contenitore
const containerSelector = ':is(.flex, .grid, .grid-responsive)';

// classi del contenitore: { prefisso: { suffisso: dichiarazioni } }
// il nome della classe è `{prefisso}-{suffisso}` (`{prefisso}-{infisso}-{suffisso}` nei breakpoint)
const containerClasses = {
  'align-items': Object.fromEntries(
    ['start', 'center', 'end', 'stretch', 'baseline'].map((v) => [v, `align-items: ${v};`])
  ),
  'justify-content': Object.fromEntries(
    ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly']
      .map((v) => [v, `justify-content: ${v};`])
  ),
  'align-content': Object.fromEntries(
    ['start', 'center', 'end', 'space-between'].map((v) => [v, `align-content: ${v};`])
  ),
  gap: {
    0: 'gap: 0;',
    2: 'gap: calc(var(--flex-grid-gap) * 2);',
  },
  'row-gap': {
    0: 'row-gap: 0;',
    2: 'row-gap: calc(var(--flex-grid-gap) * 2);',
  },
  'column-gap': {
    0: 'column-gap: 0;',
    2: 'column-gap: calc(var(--flex-grid-gap) * 2);',
  },
};

// classi degli elementi figli (globali), stessa struttura di `containerClasses`
// NB: `justify-self` non ha effetto negli elementi flex
const itemClasses = {
  'align-self': Object.fromEntries(
    ['start', 'center', 'end', 'stretch'].map((v) => [v, `align-self: ${v};`])
  ),
  'justify-self': Object.fromEntries(
    ['start', 'center', 'end', 'stretch'].map((v) => [v, `justify-self: ${v};`])
  ),
};

const stylelintConfigPath = path.resolve(__dirname, '../stylelint.config.mjs');

// ── helpers ───────────────────────────────────────────────────────────────

const fileHeader =
  '/* FILE GENERATO AUTOMATICAMENTE — non modificare.\n' +
  '   Generato da `node scripts/build-grid-flex-responsive-utilities-css.mjs` */\n\n';

// nome della classe con l'eventuale infisso del breakpoint
const className = (prefix, key, suffix) => [prefix, key, suffix].filter((p) => p != null).join('-');

// regole di un livello (`key`: null per il livello base, sm, md, ecc.)
// `amp`: '&' per le regole annidate nel selettore dei contenitori, '' per quelle globali
function buildRules(classes, key, indent, amp) {
  let out = '';

  for (const [prefix, values] of Object.entries(classes)) {
    for (const [suffix, decl] of Object.entries(values)) {
      out += `${indent}${amp}.${className(prefix, key, suffix)} {\n${indent}  ${decl}\n${indent}}\n`;
    }
  }

  return out;
}

function buildCss() {
  let out = '/* contenitori flex e grid */\n\n';

  out += `${containerSelector} {\n`;
  out += buildRules(containerClasses, null, '  ', '&');
  for (const [mediaKey, mediaVar] of Object.entries(media)) {
    out += `\n  @media (${mediaVar}) {\n`;
    out += buildRules(containerClasses, mediaKey, '    ', '&');
    out += '  }\n';
  }
  out += '}\n';

  out += '\n/* elementi figli (justify-self non ha effetto negli elementi flex) */\n\n';

  out += buildRules(itemClasses, null, '', '');
  for (const [mediaKey, mediaVar] of Object.entries(media)) {
    out += `\n@media (${mediaVar}) {\n`;
    out += buildRules(itemClasses, mediaKey, '  ', '');
    out += '}\n';
  }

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
const count = (classes) => Object.values(classes).reduce((tot, v) => tot + Object.keys(v).length, 0);
const levels = Object.keys(media).length + 1;

console.log(styleText(['yellow'], `[build-grid-flex-responsive-utilities-css] dest file : ${short(dest)}`));
console.log(styleText(['green'],
  `[build-grid-flex-responsive-utilities-css] ${levels} livelli × (${count(containerClasses)} contenitore + ${count(itemClasses)} elementi)`
));
console.log(styleText(['green'], '**** DONE ****'));

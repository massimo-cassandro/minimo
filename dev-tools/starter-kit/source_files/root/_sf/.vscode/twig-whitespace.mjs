#!/usr/bin/env node
/*
  Aggiunge il controllo degli spazi di Twig a tutti i tag, commenti compresi:
    `{{ ` → `{{- `   ` }}` → ` -}}`
    `{% ` → `{%- `   ` %}` → ` -%}`
    `{# ` → `{#- `   ` #}` → ` -#}`

  Si sostituisce solo quando il delimitatore è seguito (in apertura) o preceduto
  (in chiusura) da uno spazio o da un a capo: dove il trattino c'è già
  (`{{- `, ` -}}`) non c'è corrispondenza, quindi rilanciarlo non crea doppioni.

  Non si tocca:
  - l'apertura subito dopo una virgoletta né la chiusura subito prima
    (es. `href="{{ path('x') }}"`): dentro un attributo il trattino non serve
  - il lato separato da spazi da testo sulla stessa riga, perché il trattino
    toglierebbe lo spazio (es. `class="{{ c }} x"` diventerebbe `class="cx"`)

  Uso:
    node .vscode/twig-whitespace.mjs file1.twig [file2.twig ...] [--dry]
*/

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const files = args.filter(a => a !== '--dry');

if (!files.length) {
  console.error('Uso: node twig-whitespace.mjs file.twig [...] [--dry]');
  process.exit(1);
}

const replacements = [
  [/(?<!["']|[^\s>}][ \t]+)(\{[{%#])(\s)/g, '$1-$2'], // apertura
  [/(\s)([}%#]\})(?!["']|[ \t]+[^\s<{])/g, '$1-$2'], // chiusura
];

for (const file of files) {
  let src = readFileSync(file, 'utf8');
  let changes = 0;

  for (const [re, repl] of replacements) {
    src = src.replace(re, (...m) => { changes++; return repl.replace('$1', m[1]).replace('$2', m[2]); });
  }

  if (changes && !dry) { writeFileSync(file, src); }
  console.log(`${file}: ${changes} trattini ${dry ? 'da aggiungere' : 'aggiunti'}`);
}

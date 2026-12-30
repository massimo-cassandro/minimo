#!/usr/bin/env node

/*
  Genera un file css con le custom properties dei colori ricavati da una o più
  scale in formato svg (un file per scala, un elemento `rect` o `path` per colore).

  Uso:
    node svg-to-css-colors.mjs [--neutral=file.svg] [--primary=file.svg]
        [--secondary=file.svg] [-o colors.css]

  Senza opzioni usa i file indicati nelle costanti qui sotto, cercati nella
  cartella corrente. I file mancanti vengono ignorati.

  Il nome di ogni proprietà è `--{nome scala}-{indicatore}`:
  - l'elemento più grande è il colore principale (100)
  - a sinistra l'indicatore aumenta di 50 per ogni elemento (150, 200, ...)
  - a destra diminuisce di 10 (090, 080, ...)
  Gli indicatori hanno sempre almeno tre cifre.
*/

import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const NEUTRAL_FILE = 'neutral.svg';
const PRIMARY_FILE = 'primary.svg';
const SECONDARY_FILE = 'secondary.svg';
const OUTPUT_FILE = 'colors.css';

const MAIN_VALUE = 100;
const LEFT_STEP = 50;
const RIGHT_STEP = 10;
const MIN_DIGITS = 3;

/* numero di parametri di ogni comando dell'attributo `d` */
const PATH_PARAMS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

function getAttributes(tag) {
  const attributes = {};
  for (const [, name, , value] of tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)) {
    attributes[name] = value;
  }
  return attributes;
}

function getRectBox({ x = 0, y = 0, width, height }) {
  return { x: Number(x), y: Number(y), width: Number(width), height: Number(height) };
}

/*
  Riquadro di un path, calcolato sui punti finali di ogni segmento:
  è esatto per i rettangoli, anche con gli angoli arrotondati.
*/
function getPathBox({ d = '' }) {
  const xs = [];
  const ys = [];
  let x = 0, y = 0, startX = 0, startY = 0;

  for (const [, command, params] of d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const type = command.toUpperCase();
    const isRelative = command !== type;
    const numbers = (params.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    const size = PATH_PARAMS[type];

    if (type === 'Z') {
      x = startX;
      y = startY;
      continue;
    }

    for (let i = 0; i + size <= numbers.length; i += size) {
      const segment = numbers.slice(i, i + size);
      const baseX = isRelative ? x : 0;
      const baseY = isRelative ? y : 0;

      if (type === 'H') {
        x = baseX + segment[0];
      } else if (type === 'V') {
        y = baseY + segment[0];
      } else {
        x = baseX + segment.at(-2);
        y = baseY + segment.at(-1);
      }

      if (type === 'M' && i === 0) {
        startX = x;
        startY = y;
      }
      xs.push(x);
      ys.push(y);
    }
  }

  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY };
}

/* Elementi colorati dell'svg, ordinati da sinistra a destra */
function getSwatches(svg) {
  /* `defs` e `clipPath` contengono elementi che non fanno parte della scala */
  const content = svg
    .replace(/<!--.*?-->/gs, '')
    .replace(/<(defs|clipPath|mask)\b.*?<\/\1>/gs, '');

  return [...content.matchAll(/<(rect|path)\b[^>]*>/g)]
    .map(([tag, name]) => {
      const attributes = getAttributes(tag);
      const box = name === 'rect' ? getRectBox(attributes) : getPathBox(attributes);
      return { fill: attributes.fill, x: box.x, area: box.width * box.height };
    })
    .filter(({ fill, area }) => fill && fill !== 'none' && area > 0)
    .sort((a, b) => a.x - b.x);
}

function getScale(swatches) {
  if (!swatches.length) {
    throw new Error('nessun elemento colorato trovato');
  }

  const maxArea = Math.max(...swatches.map(({ area }) => area));
  /* tolleranza dell'1% per gli arrotondamenti delle coordinate */
  const largest = swatches.filter(({ area }) => area > maxArea * 0.99);
  if (largest.length > 1) {
    throw new Error('colore principale non determinabile: più elementi hanno la dimensione massima');
  }

  const mainIndex = swatches.indexOf(largest[0]);
  const rightCount = swatches.length - 1 - mainIndex;
  if (MAIN_VALUE - rightCount * RIGHT_STEP <= 0) {
    throw new Error(`troppi colori (${rightCount}) a destra di quello principale`);
  }

  return swatches.map(({ fill }, index) => {
    const distance = mainIndex - index;
    const step = distance > 0 ? LEFT_STEP : RIGHT_STEP;
    const value = String(MAIN_VALUE + distance * step).padStart(MIN_DIGITS, '0');
    return { value, fill: fill.toLowerCase() };
  });
}

/* Contenuto del file, oppure `null` se non esiste */
async function readIfExists(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      neutral: { type: 'string', default: NEUTRAL_FILE },
      primary: { type: 'string', default: PRIMARY_FILE },
      secondary: { type: 'string', default: SECONDARY_FILE },
      output: { type: 'string', short: 'o', default: OUTPUT_FILE },
    },
  });
  const { output, neutral, primary, secondary } = values;

  const blocks = [];

  for (const [name, file] of Object.entries({ neutral, primary, secondary })) {
    const svg = await readIfExists(file);
    if (svg === null) {
      console.log(`Scala ${name} ignorata: ${file} non trovato`);
      continue;
    }

    try {
      blocks.push(
        getScale(getSwatches(svg))
          .map(({ value, fill }) => `    --${name}-${value}: ${fill};`)
          .join('\n')
      );
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  }

  if (!blocks.length) {
    throw new Error('nessun file svg trovato');
  }

  await writeFile(output, `:root {\n${blocks.join('\n\n')}\n}\n`);
  console.log(`Creato ${output} (scale: ${blocks.length})`);
}

main().catch((error) => {
  console.error(`Errore: ${error.message}`);
  process.exitCode = 1;
});

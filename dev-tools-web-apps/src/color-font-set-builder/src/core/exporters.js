import { readableColor } from './color-utils.js';
import { getFormatter } from './notation.js';
import { buildScale } from './scale.js';

const MAX_SETS_IN_FILENAME = 3;

/** suffisso predefinito dei colori del testo */
export const DEFAULT_FG_SUFFIX = '-fg';

/** numero predefinito e massimo di cifre dei nomi numerici, se è fisso */
export const DEFAULT_DIGITS = 3;
export const MAX_DIGITS = 6;

/**
 * Trasforma un nome in un identificatore utilizzabile in custom properties, token e nomi di file.
 * @param {string} name
 * @param {string} [fallback='color'] (default: 'color')
 * @returns {string}
 */
export const toIdent = (name, fallback = 'color') => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\w-]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .toLowerCase() || fallback;

/* restituisce una funzione che aggiunge un suffisso numerico agli identificatori già usati */
function createUniquifier() {
  const used = new Set();
  return ident => {
    let result = ident;
    for (let i = 2; used.has(result); i++) {
      result = `${ident}-${i}`;
    }
    used.add(result);
    return result;
  };
}

/* aggiunge gli zeri iniziali alle parti numeriche di un nome: `50` → `050`, `light-10` → `light-010` */
const padNumbers = (ident, digits) =>
  digits ? ident.replace(/(?<![^-])\d+(?![^-])/g, number => number.padStart(digits, '0')) : ident;

function resolveSets(project, { digits, fgSuffix, includeFg }) {
  const uniqueSet = createUniquifier();
  const format = getFormatter(project.notation);
  // senza caratteri utilizzabili il nome coinciderebbe con quello del colore
  const suffix = /[a-z0-9]/i.test(fgSuffix) ? fgSuffix : DEFAULT_FG_SUFFIX;
  return project.sets.map(set => {
    const uniqueColor = createUniquifier();
    const colors = buildScale(set).map(({ hex, name }) => ({ hex, ident: uniqueColor(padNumbers(toIdent(name), digits)) }));
    return {
      id: set.id,
      ident: uniqueSet(toIdent(set.name, 'set')),
      swatches: colors,
      tokens: colors.flatMap(({ hex, ident }) => [
        { ident, value: format(hex) },
        ...(includeFg ? [{
          ident: uniqueColor(toIdent(`${ident}${suffix}`)),
          value: format(readableColor(hex, project.compare))
        }] : [])
      ])
    };
  });
}

function toCss(sets, { includeRoot }) {
  const indent = includeRoot ? '  ' : '';
  const css = sets.map(({ ident, tokens }) => [
    `${indent}/* =>> ${ident} */`,
    ...tokens.map(token => `${indent}--${ident}-${token.ident}: ${token.value};`)
  ].join('\n')).join('\n\n');
  return includeRoot ? `:root {\n${css}\n}\n` : `${css}\n`;
}

/*
  Negli oggetti JS le chiavi intere (`100`) precedono sempre le altre (`050`, `100-fg`): il prefisso `~`,
  mai presente negli identificatori e tolto alla fine, mantiene l'ordine della scala
*/
const stringifyTokens = sets => JSON.stringify(Object.fromEntries(sets.map(({ ident, tokens }) => [
  `~${ident}`,
  Object.fromEntries(tokens.map(token => [`~${token.ident}`, { $value: token.value, $type: 'color' }]))
])), null, 2).replaceAll('"~', '"');

const toJson = sets => `${stringifyTokens(sets)}\n`;

/* stesso stile dei file in design-tokens/_src: chiavi senza virgolette dove possibile */
const toMjs = sets => `export default ${
  stringifyTokens(sets)
    .replace(/"([^"]*)"(:?)/g, (_, value, colon) =>
      colon && /^([a-z_$][\w$]*|0|[1-9]\d*)$/i.test(value) ? `${value}:` : `'${value}'${colon}`
    )
};\n`;

/* sempre in esadecimale: molti programmi di grafica non leggono le altre notazioni */
function toSvg(sets) {
  const width = 120, height = 100;
  const columns = Math.max(...sets.map(({ swatches }) => swatches.length));
  const rows = sets.map(({ ident, swatches }, row) => {
    // scuri a sinistra, chiari a destra, come nell'interfaccia
    const items = swatches.toReversed().map(({ hex, ident: color }, column) => {
      const x = column * width, y = row * height;
      return [
        `    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${hex}"/>`,
        `    <text x="${x + 8}" y="${y + height - 26}" fill="${readableColor(hex)}">${ident}-${color}</text>`,
        `    <text x="${x + 8}" y="${y + height - 10}" fill="${readableColor(hex)}">${hex}</text>`
      ].join('\n');
    });
    return `  <g id="${ident}">\n${items.join('\n')}\n  </g>`;
  });
  const size = [columns * width, sets.length * height];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="0 0 ${size.join(' ')}" font-family="monospace" font-size="12">\n${rows.join('\n')}\n</svg>\n`;
}

/* con una selezione parziale il nome del file riporta i set esportati, se sono pochi */
function getFilename(project, sets) {
  const name = toIdent(project.name, 'colors');
  if (sets.length === project.sets.length) {
    return name;
  }
  return [name, ...(sets.length > MAX_SETS_IN_FILENAME ? ['parziale'] : sets.map(({ ident }) => ident))].join('-');
}

/** formati di esportazione disponibili (`hasFg`: può includere i colori del testo, `hasRoot`: può includere `:root`) */
export const EXPORT_FORMATS = [
  { key: 'css', label: 'CSS', build: toCss, extension: '.css', hasFg: true, hasRoot: true, mime: 'text/css' },
  { key: 'json', label: 'Token JSON', build: toJson, extension: '.tokens.json', hasFg: true, hasRoot: false, mime: 'application/json' },
  { key: 'mjs', label: 'Token MJS', build: toMjs, extension: '.tokens.mjs', hasFg: true, hasRoot: false, mime: 'text/javascript' },
  { key: 'svg', label: 'SVG', build: toSvg, extension: '.svg', hasFg: false, hasRoot: false, mime: 'image/svg+xml' }
];

/**
 * Esporta i colori di un progetto, nella notazione del progetto (SVG: sempre esadecimale).
 * @param {Object} project
 * @param {string} formatKey - `css`, `json`, `mjs` o `svg`
 * @param {Object} [options={}] (default: {})
 * @param {number | null} [options.digits=null] - numero minimo di cifre dei nomi numerici, ottenuto con zeri
 *   iniziali (es. `050`), null per lasciarli invariati (default: null)
 * @param {string} [options.fgSuffix='-fg'] - suffisso dei nomi dei colori del testo (default: '-fg')
 * @param {boolean} [options.includeFg=false] - aggiunge a ogni colore quello del testo: il più contrastato tra
 *   i colori del testo del progetto, bianco o nero se non ce ne sono; ignorato con `svg` (default: false)
 * @param {boolean} [options.includeRoot=true] - racchiude le custom properties in `:root { … }`; riguarda solo
 *   `css` (default: true)
 * @param {string[] | null} [options.setIds=null] - id dei set da esportare, null per tutti (default: null)
 * @returns {{content: string, filename: string, mime: string}} `content` è vuoto se non c'è alcun set da esportare
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * exportProject(
 *   project, // progetto, OBBL
 *   'css', // formato, OBBL
 *   {
 *     digits: null, // cifre dei nomi numerici, null per lasciarli invariati, FAC
 *     fgSuffix: '-fg', // suffisso dei colori del testo, FAC
 *     includeFg: false, // aggiunge i colori del testo, FAC
 *     includeRoot: true, // racchiude il css in `:root { … }`, FAC
 *     setIds: null, // id dei set da esportare, null per tutti, FAC
 *   }
 * );
 *
 * @example
 * exportProject(project, 'css', { setIds: [project.sets[0].id] }); // solo il primo set
 */
export function exportProject(project, formatKey, {
  digits = null, fgSuffix = DEFAULT_FG_SUFFIX, includeFg = false, includeRoot = true, setIds = null
} = {}) {
  const { build, extension, hasFg, mime } = EXPORT_FORMATS.find(({ key }) => key === formatKey) ?? EXPORT_FORMATS[0];
  // la selezione segue l'assegnazione dei nomi, che restano gli stessi dell'esportazione completa
  const sets = resolveSets(project, { digits, fgSuffix, includeFg: hasFg && includeFg })
    .filter(({ id }) => !setIds || setIds.includes(id));
  return {
    content: sets.length ? build(sets, { includeRoot }) : '',
    filename: `${getFilename(project, sets)}${extension}`,
    mime
  };
}

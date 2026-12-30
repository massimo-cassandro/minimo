import { readableColor } from './color-utils.js';
import { getFormatter } from './notation.js';
import { buildScale } from './scale.js';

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

function resolveSets(project, includeFg) {
  const uniqueSet = createUniquifier();
  const format = getFormatter(project.notation);
  return project.sets.map(set => {
    const uniqueColor = createUniquifier();
    const colors = buildScale(set).map(({ hex, name }) => ({ hex, ident: uniqueColor(toIdent(name)) }));
    return {
      ident: uniqueSet(toIdent(set.name, 'set')),
      swatches: colors,
      tokens: colors.flatMap(({ hex, ident }) => [
        { ident, value: format(hex) },
        ...(includeFg ? [{ ident: uniqueColor(`${ident}-fg`), value: format(readableColor(hex)) }] : [])
      ])
    };
  });
}

const toCss = sets => `:root {\n${
  sets.map(({ ident, tokens }) => [
    `  /* =>> ${ident} */`,
    ...tokens.map(token => `  --${ident}-${token.ident}: ${token.value};`)
  ].join('\n')).join('\n\n')
}\n}\n`;

const toTokens = sets => Object.fromEntries(sets.map(({ ident, tokens }) => [
  ident,
  Object.fromEntries(tokens.map(token => [token.ident, { $value: token.value, $type: 'color' }]))
]));

const toJson = sets => `${JSON.stringify(toTokens(sets), null, 2)}\n`;

/* stesso stile dei file in design-tokens/_src: chiavi senza virgolette dove possibile */
const toMjs = sets => `export default ${
  JSON.stringify(toTokens(sets), null, 2)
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

/** formati di esportazione disponibili */
export const EXPORT_FORMATS = [
  { key: 'css', label: 'CSS', build: toCss, extension: '.css', mime: 'text/css' },
  { key: 'json', label: 'Token JSON', build: toJson, extension: '.tokens.json', mime: 'application/json' },
  { key: 'mjs', label: 'Token MJS', build: toMjs, extension: '.tokens.mjs', mime: 'text/javascript' },
  { key: 'svg', label: 'SVG', build: toSvg, extension: '.svg', mime: 'image/svg+xml' }
];

/**
 * Esporta i colori di un progetto, nella notazione del progetto (SVG: sempre esadecimale).
 * @param {Object} project
 * @param {string} formatKey - `css`, `json`, `mjs` o `svg`
 * @param {boolean} [includeFg=false] - aggiunge a ogni colore il relativo `-fg`, bianco o nero (default: false)
 * @returns {{content: string, filename: string, mime: string}}
 */
export function exportProject(project, formatKey, includeFg = false) {
  const { build, extension, mime } = EXPORT_FORMATS.find(({ key }) => key === formatKey) ?? EXPORT_FORMATS[0];
  return {
    content: build(resolveSets(project, includeFg)),
    filename: `${toIdent(project.name, 'colors')}${extension}`,
    mime
  };
}

import { hexToOklch } from './color-utils.js';
import { MAX_COLORS, normalizeSet } from './project.js';
import { buildScale } from './scale.js';

/*
  Importazione da un css di custom properties: riconosce le serie di colori e le trasforma in set.
  Una serie è un gruppo di custom properties con lo stesso prefisso e un suffisso diverso
  (es. `--primary-90`, `--primary-100`), il cui valore è un colore opaco.
*/

/** numero massimo di colori di un set: base, chiari e scuri */
const MAX_SERIES = MAX_COLORS * 2 + 1;

/* suffissi tipici di una scala, oltre ai numeri */
const SHADE_WORDS = 'x*(?:light|dark)(?:er|est)?|base|default|main|medium|mid|low(?:er|est)?|high(?:er|est)?|soft|strong|pale|deep';
const NUMERIC_NAME = /^(.*?[^\d_-])[-_]*(\d+)$/;
const WORD_NAME = new RegExp(`^(.+?)[-_]+(${SHADE_WORDS})$`, 'i');
const CAMEL_NAME = /^(.*[a-z\d])(X*(?:Light|Dark)(?:er|est)?|Base|Default|Main|Medium)$/;
const BASE_WORDS = /^(base|default|main|medium|mid)$/i;

/** valore assegnato alle custom properties non risolvibili: non è un colore valido */
const INVALID = 'invalid';

/**
 * @typedef {Object} ColorSeries
 * @property {number} baseIndex - indice del colore base proposto
 * @property {{hex: string, name: string}[]} colors - dal più chiaro al più scuro
 * @property {number} inherited - solo per il tema scuro: colori rimasti uguali al tema chiaro
 * @property {boolean} isDark - true per le serie ricomposte per il tema scuro
 * @property {boolean} isUncertain - true se i suffissi non sono quelli tipici di una scala
 * @property {string} name
 */

// =>> lettura del css

const GLOBAL_SELECTOR = /^(?:&|\*|html|body|:root|:host|:(?:where|is)\(\s*(?:html|body|:root)\s*\))$/i;

/*
  Tema e portata dei blocchi che racchiudono una dichiarazione, `null` se va ignorata
  (es. `@media print`, media query sulle dimensioni, `@keyframes`)
*/
function getContext(stack) {
  let isDark = false, isGlobal = true;

  for (const prelude of stack) {
    if (/^@media\b/i.test(prelude)) {
      if (/prefers-color-scheme/i.test(prelude)) {
        isDark ||= /:\s*dark/i.test(prelude) && !/\bnot\b/i.test(prelude);
      } else if (!/^@media\s+(only\s+)?(screen|all)$/i.test(prelude)) {
        return null;
      }
    } else if (prelude.startsWith('@')) {
      if (!/^@(layer|theme|supports(?!\s+not\b))\b/i.test(prelude)) {
        return null;
      }
    } else {
      const selectors = prelude.replace(/:not\([^()]*\)/gi, '').split(',').map(item => item.trim());
      if (selectors.every(item => /dark/i.test(item))) {
        isDark = true;
        // `.dark .card` ridefinisce solo un componente, `.dark` o `html .dark` tutto il tema
        isGlobal &&= selectors.some(item => /dark[^\s>+~]*$/i.test(item));
      } else {
        isGlobal &&= selectors.some(item => GLOBAL_SELECTOR.test(item) || /light[^\s>+~]*$/i.test(item));
      }
    }
  }
  return { isDark, isGlobal };
}

/**
 * Custom properties definite in un css, divise per tema. A parità di nome prevale l'ultima, ma quelle
 * definite per tutta la pagina prevalgono su quelle dei singoli componenti.
 * @param {string} css
 * @returns {{dark: Map<string, string>, light: Map<string, string>}} nomi senza `--`
 */
export function parseCustomProperties(css) {
  const found = { dark: new Map(), light: new Map() };
  const stack = [];
  let buffer = '', depth = 0;

  const flush = () => {
    const match = /^--([^\s:]+)\s*:\s*([\s\S]+)$/.exec(buffer.trim());
    const context = match && getContext(stack);
    if (context) {
      const target = found[context.isDark ? 'dark' : 'light'];
      if (context.isGlobal || !target.get(match[1])?.isGlobal) {
        target.set(match[1], {
          isGlobal: context.isGlobal,
          value: match[2].replace(/\s*!important\s*$/i, '').trim()
        });
      }
    }
    buffer = '';
  };

  // commenti, stringhe e sequenze di escape vanno letti in blocco: possono contenere qualsiasi carattere
  const tokens = css.matchAll(/\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|[\s\S]/g);
  for (const [token] of tokens) {
    if (token.startsWith('/*')) {
      buffer += ' ';
    } else if (token === '{') {
      stack.push(buffer.trim());
      buffer = '';
      depth = 0;
    } else if (token === '}') {
      flush();
      stack.pop();
      depth = 0;
    } else if (token === ';' && depth === 0) {
      flush();
    } else {
      depth = Math.max(0, depth + (token === '(' ? 1 : 0) - (token === ')' ? 1 : 0));
      buffer += token;
    }
  }
  flush();

  // un valore scuro limitato a un componente non sostituisce quello di tutta la pagina
  for (const [name, { isGlobal }] of found.dark) {
    if (!isGlobal && found.light.get(name)?.isGlobal) {
      found.dark.delete(name);
    }
  }

  const toValues = map => new Map([...map].map(([name, { value }]) => [name, value]));
  return { dark: toValues(found.dark), light: toValues(found.light) };
}

// =>> valori

/* sostituisce le chiamate a una funzione css, anche annidate in altre; `replace` riceve gli argomenti */
function replaceFunction(value, name, replace) {
  const match = new RegExp(`(?<![\\w-])${name}\\(`, 'i').exec(value);
  if (!match) {
    return value;
  }
  const start = match.index + match[0].length;
  const args = [''];
  let depth = 1, end = start;
  for (; end < value.length; end++) {
    const char = value[end];
    depth += char === '(' ? 1 : (char === ')' ? -1 : 0);
    if (depth === 0) {
      break;
    }
    if (char === ',' && depth === 1) {
      args.push('');
    } else {
      args[args.length - 1] += char;
    }
  }
  return value.slice(0, match.index)
    + replace(args.map(arg => arg.trim()))
    + replaceFunction(value.slice(end + 1), name, replace);
}

/* restituisce una funzione che risolve `var()` e `light-dark()` per un tema */
function createResolver(properties, isDark) {
  const cache = new Map();

  const resolveValue = value => {
    const themed = replaceFunction(value, 'light-dark', args => resolveValue(args[isDark ? 1 : 0] ?? INVALID));
    const result = replaceFunction(themed, 'var', ([name, ...fallback]) => {
      const resolved = resolveName(name.replace(/^--/, ''));
      return resolved === INVALID && fallback.length ? resolveValue(fallback.join(',')) : resolved;
    });
    return result.length > 500 ? INVALID : result.trim();
  };

  const resolveName = name => {
    if (!cache.has(name)) {
      cache.set(name, INVALID); // interrompe i riferimenti circolari
      cache.set(name, properties.has(name) ? resolveValue(properties.get(name)) : INVALID);
    }
    return cache.get(name);
  };
  return resolveName;
}

/* numeri e parole chiave che non sono colori, ma che la conversione accetterebbe (es. `600` come `#600`) */
const isColorLike = value => !/^([\da-f]+|currentcolor|inherit|initial|unset|revert|revert-layer)$/i.test(value);

// =>> serie

function splitName(name) {
  const [, prefix, shade] = NUMERIC_NAME.exec(name) ?? WORD_NAME.exec(name) ?? CAMEL_NAME.exec(name) ?? [];
  return prefix ? { prefix, shade } : null;
}

const lightness = hex => hexToOklch(hex).l;

function sortColors(colors) {
  if (!colors.every(({ name }) => /^\d+$/.test(name))) {
    return colors.toSorted((a, b) => lightness(b.hex) - lightness(a.hex));
  }
  // con nomi numerici vale il loro ordine, nel verso che porta dal chiaro allo scuro
  const sorted = colors.toSorted((a, b) => Number(a.name) - Number(b.name));
  return lightness(sorted[0].hex) < lightness(sorted.at(-1).hex) ? sorted.reverse() : sorted;
}

/* colore senza suffisso (`--primary`): si aggiunge alla serie solo se non ripete un altro colore */
function addBareColor(colors, hex) {
  if (colors.some(color => color.hex === hex)) {
    return colors;
  }
  const name = ['base', 'default', 'main'].find(item => !colors.some(color => color.name === item));
  const index = colors.findIndex(color => lightness(color.hex) < lightness(hex));
  return colors.toSpliced(index < 0 ? colors.length : index, 0, { hex, name });
}

function getBaseIndex(colors, bareHex) {
  const byName = name => colors.findIndex(color => color.name === name);
  const lowerThan100 = colors.filter(({ name }) => /^\d+$/.test(name) && Number(name) < 100).length;
  const chromas = colors.map(({ hex }) => hexToOklch(hex).c);

  return [
    bareHex ? colors.findIndex(({ hex }) => hex === bareHex) : -1,
    colors.findIndex(({ name }) => BASE_WORDS.test(name)),
    lowerThan100 > 1 ? byName('100') : -1,
    byName('500'),
    byName('100'),
    chromas.indexOf(Math.max(...chromas))
  ].find(index => index >= 0);
}

/* serie presenti in un tema, per prefisso */
function getThemeSeries(properties, isDark, parseColor) {
  const resolve = createResolver(properties, isDark);
  const colors = new Map();
  for (const name of properties.keys()) {
    const value = resolve(name);
    const hex = isColorLike(value) ? parseColor(value) : null;
    if (hex) {
      colors.set(name, hex);
    }
  }

  const shades = new Map(), others = new Map();
  const add = (map, prefix, color) => map.set(prefix, [...(map.get(prefix) ?? []), color]);
  for (const [name, hex] of colors) {
    const parts = splitName(name);
    if (parts) {
      add(shades, parts.prefix, { hex, name: parts.shade });
    }
  }

  const result = new Map();
  for (const [prefix, items] of shades) {
    const bareHex = colors.get(prefix);
    const sorted = sortColors(items);
    const complete = (bareHex ? addBareColor(sorted, bareHex) : sorted).slice(0, MAX_SERIES);
    if (complete.length > 1) {
      result.set(prefix, { baseIndex: getBaseIndex(complete, bareHex), colors: complete, isUncertain: false });
    }
  }

  // gruppi con suffissi generici (es. `--status-success`, `--status-error`), esclusi i semplici rimandi
  for (const [name, hex] of colors) {
    const [, prefix, suffix] = /^(.+)[-_]+([^-_]+)$/.exec(name) ?? [];
    if (prefix && !splitName(name) && !result.has(name) && !/^var\(/i.test(properties.get(name))) {
      add(others, prefix, { hex, name: suffix });
    }
  }
  for (const [prefix, items] of others) {
    if (items.length > 1 && !result.has(prefix)) {
      const sorted = sortColors(items).slice(0, MAX_SERIES);
      result.set(prefix, { baseIndex: getBaseIndex(sorted), colors: sorted, isUncertain: true });
    }
  }
  return result;
}

/**
 * Serie di colori definite in un css. Per ogni serie modificata nel tema scuro ne viene aggiunta una
 * seconda, con `-dark` nel nome: i colori non ridefiniti sono quelli del tema chiaro.
 * @param {string} css
 * @param {(value: string) => string | null} parseColor - converte un colore css in `#rrggbb`, `null` se
 *   non è valido o non è opaco
 * @returns {ColorSeries[]}
 */
export function findColorSeries(css, parseColor) {
  const { dark, light } = parseCustomProperties(css);
  const lightSeries = getThemeSeries(light, false, parseColor);
  const darkSeries = getThemeSeries(new Map([...light, ...dark]), true, parseColor);
  const usedNames = new Set([...lightSeries.keys()]);

  return [...new Set([...lightSeries.keys(), ...darkSeries.keys()])].flatMap(prefix => {
    const lightItem = lightSeries.get(prefix);
    const darkItem = darkSeries.get(prefix);
    const result = lightItem ? [{ ...lightItem, inherited: 0, isDark: false, name: prefix }] : [];

    const inherited = darkItem?.colors.filter(({ hex, name }) =>
      lightItem?.colors.some(color => color.name === name && color.hex === hex)
    ).length;
    if (darkItem && inherited < darkItem.colors.length) {
      let name = `${prefix}-dark`;
      for (let i = 2; usedNames.has(name); i++) {
        name = `${prefix}-dark-${i}`;
      }
      usedNames.add(name);
      // una serie ridefinita solo in parte mantiene l'ordine di quella chiara, per poterle confrontare
      const lightNames = lightItem?.colors.map(color => color.name) ?? [];
      const colors = inherited && darkItem.colors.every(color => lightNames.includes(color.name))
        ? darkItem.colors.toSorted((a, b) => lightNames.indexOf(a.name) - lightNames.indexOf(b.name))
        : darkItem.colors;
      // stesso colore base nei due temi, se è presente in entrambi
      const baseName = lightItem?.colors[lightItem.baseIndex].name;
      const baseIndex = [baseName, darkItem.colors[darkItem.baseIndex].name]
        .map(item => colors.findIndex(color => color.name === item))
        .find(index => index >= 0);
      result.push({ ...darkItem, baseIndex, colors, inherited, isDark: true, name });
    }
    return result;
  });
}

/**
 * Indici dei colori di una serie utilizzabili come base, dati i limiti di colori chiari e scuri di un set.
 * @param {ColorSeries} series
 * @returns {number[]}
 */
export const getBaseOptions = ({ colors }) =>
  [...colors.keys()].filter(index => index <= MAX_COLORS && colors.length - 1 - index <= MAX_COLORS);

/**
 * Trasforma una serie in un set. I colori mantengono il valore originale (`hex` in `tweaks`); luminosità
 * e valori per i nomi sono ricavati dalla serie, per avere una scala simile se si passa ai colori calcolati.
 * @param {ColorSeries} series
 * @param {number} [baseIndex=series.baseIndex] (default: series.baseIndex)
 * @returns {Object} set normalizzato
 */
export function seriesToSet(series, baseIndex = series.baseIndex) {
  const { colors, name } = series;
  const options = getBaseOptions(series);
  const index = Math.min(Math.max(baseIndex, options[0]), options.at(-1));
  const base = colors[index];
  const baseL = lightness(base.hex);

  const getStep = neighbor => Math.abs(Number(neighbor?.name) - Number(base.name)) || undefined;
  // nelle serie in ordine inverso (nomi crescenti verso i chiari) resta il valore predefinito
  const getLastName = () => index && Number(colors[0].name) < Number(base.name) ? Number(colors[0].name) : undefined;
  const getLum = (last, range) => range > .001
    ? Math.round(Math.min(1, Math.abs(lightness(last.hex) - baseL) / range) * 100)
    : 0;

  const set = normalizeSet({
    base: base.hex,
    baseName: base.name,
    dark: { count: colors.length - 1 - index, lum: getLum(colors.at(-1), baseL), step: getStep(colors[index + 1]) },
    light: { count: index, last: getLastName(), lum: getLum(colors[0], 1 - baseL) },
    name,
    tweaks: Object.fromEntries(colors.map(({ hex }, i) => [i - index, { hex }]))
  });

  // il nome va indicato solo dove quello automatico è diverso
  buildScale(set).forEach(({ autoName, pos }) => {
    const color = colors[pos + index];
    if (pos !== 0 && autoName !== color.name) {
      set.tweaks[pos].name = color.name;
    }
  });
  return set;
}

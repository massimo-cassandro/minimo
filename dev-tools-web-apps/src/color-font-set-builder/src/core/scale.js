import { hexToOklch, maxChroma, mixColors, oklchToHex } from './color-utils.js';

/*
  Ogni colore di un set è identificato dalla sua posizione rispetto al colore base:
  0 = base, -1, -2, ... = chiari, 1, 2, ... = scuri. I colori intermedi hanno una posizione
  frazionaria, a metà tra i due colori adiacenti al momento dell'inserimento (es. 1.5).
*/

/** profondità massima degli inserimenti successivi tra due stessi colori (1/16 di passo) */
const MIN_GAP = 1 / 16;

/**
 * @typedef {Object} ScaleColor
 * @property {string} autoName - nome proposto automaticamente
 * @property {string} hex
 * @property {boolean} isFixed - true se il colore ha un valore proprio (importato o modificato), non calcolato
 * @property {boolean} isMid - true per i colori intermedi
 * @property {boolean} isTuned - true se il colore ha una regolazione propria
 * @property {string} name - nome effettivo
 * @property {number} pos - posizione rispetto al colore base
 */

/** incremento dei nomi dei colori chiari, se il nome del colore base non è un numero */
const LIGHT_NAME_STEP = 10;

const isNumeric = name => /^\d+$/.test(name);

/* regolazione del singolo colore */
function applyTweak({ l, c, h }, { h: hue = 0, l: lum = 0, s: sat = 0 } = {}) {
  return { l: l + lum / 100, c: c * (1 + sat / 100), h: h + hue };
}

const isTweaked = tweak => Boolean(tweak && (tweak.h || tweak.s || tweak.l));

/* un valore proprio resta identico, senza passare dalle conversioni, finché non viene regolato */
function getHex(color, tweak) {
  if (tweak?.hex && !isTweaked(tweak)) {
    return tweak.hex;
  }
  const start = tweak?.hex ? hexToOklch(tweak.hex) : color;
  return oklchToHex(isTweaked(tweak) ? applyTweak(start, tweak) : start);
}

/*
  Colore di una scala. `t` va da 0 (base, escluso) a 1 (ultimo colore): le variazioni di tinta e
  saturazione sono progressive, così la scala resta continua rispetto al colore base.
  Il croma mantiene la stessa proporzione del colore base rispetto al massimo rappresentabile,
  senza mai superare quello di partenza: evita chiari troppo saturi e scuri spenti.
*/
function getSideColor(base, side, { hue, lum, sat }, t) {
  const amount = lum / 100 * t;
  const l = side === 'light' ? base.l + (1 - base.l) * amount : base.l * (1 - amount);
  const h = base.h + hue * t;
  const baseMax = maxChroma(base.l, base.h);
  const ratio = baseMax > .001 ? Math.min(1, base.c / baseMax) : 0;
  // attenuazione progressiva dei chiari: a parità di croma, su luminosità alte appaiono più accesi
  const fade = side === 'light' ? 1 - .35 * t : 1;
  const c = Math.min(base.c, ratio * maxChroma(l, h)) * fade * (1 + sat / 100 * t);
  return { l, c, h };
}

/**
 * Nomi automatici dei colori chiari, dal più vicino al colore base all'ultimo. Se il nome del colore
 * base è un numero, sono equidistanti tra questo e l'ultimo e arrotondati a multipli di 5, o all'unità
 * se i colori sono troppi per avere nomi tutti diversi.
 * @param {string} baseName
 * @param {{count: number, last: number}} light
 * @returns {string[]}
 */
export function getLightNames(baseName, { count, last }) {
  const positions = Array.from({ length: count }, (_, i) => i + 1);
  if (!isNumeric(baseName)) {
    return positions.map(i => `light-${LIGHT_NAME_STEP * i}`);
  }
  const base = Number(baseName);
  const getNumbers = unit => positions.map(i =>
    i === count ? last : Math.round((base + (last - base) * i / count) / unit) * unit
  );
  const rounded = getNumbers(5);
  const isValid = new Set([base, ...rounded]).size > count && rounded.every(number => number > 0);
  return (isValid ? rounded : getNumbers(1)).map(String);
}

function getDarkName({ baseName, dark }, pos) {
  const offset = dark.step * pos;
  return isNumeric(baseName) ? String(Number(baseName) + offset) : `dark-${offset}`;
}

function getMidName(before, after) {
  if (isNumeric(before.name) && isNumeric(after.name)) {
    const name = String(Math.round((Number(before.name) + Number(after.name)) / 2));
    if (name !== before.name && name !== after.name) {
      return name;
    }
  }
  return `${before.name}-${after.name}`;
}

/**
 * Colori di un set, dal più chiaro al più scuro.
 * @param {Object} set - set normalizzato (vedi project.js)
 * @returns {ScaleColor[]}
 */
export function buildScale(set) {
  const base = hexToOklch(set.base);
  /** @type {ScaleColor[]} */
  const colors = [];
  const lightNames = getLightNames(set.baseName, set.light);

  const getItem = (pos, color, autoName, isMid = false) => {
    const tweak = set.tweaks[pos];
    return {
      autoName,
      hex: getHex(color, tweak),
      isFixed: Boolean(tweak?.hex),
      isMid,
      isTuned: isTweaked(tweak),
      name: tweak?.name || autoName,
      pos
    };
  };

  for (let i = set.light.count; i > 0; i--) {
    colors.push(getItem(-i, getSideColor(base, 'light', set.light, i / set.light.count), lightNames[i - 1]));
  }

  // il colore base resta identico a quello indicato dall'utente, senza passare dalle conversioni
  colors.push({ autoName: set.baseName, hex: set.base, isFixed: false, isMid: false, isTuned: false, name: set.baseName, pos: 0 });

  for (let i = 1; i <= set.dark.count; i++) {
    colors.push(getItem(i, getSideColor(base, 'dark', set.dark, i / set.dark.count), getDarkName(set, i)));
  }

  /*
    Intermedi, nell'ordine di inserimento: ognuno dipende dai due colori che lo racchiudono in quel
    momento, quindi segue le loro regolazioni e resta valido anche se uno dei due viene rimosso.
    Quelli fuori dalla scala (numero di colori ridotto) sono ignorati ma non eliminati
  */
  set.mids.forEach(pos => {
    const afterIndex = colors.findIndex(color => color.pos > pos);
    if (afterIndex < 1) {
      return;
    }
    const before = colors[afterIndex - 1];
    const after = colors[afterIndex];
    const fraction = (pos - before.pos) / (after.pos - before.pos);
    colors.splice(afterIndex, 0, getItem(
      pos, mixColors(before.hex, after.hex, fraction), getMidName(before, after), true
    ));
  });

  return colors;
}

/**
 * Posizione di un nuovo colore intermedio tra due colori adiacenti.
 * @param {number} posA
 * @param {number} posB
 * @returns {number | null} `null` se tra i due colori non c'è più spazio
 */
export const getMidPosition = (posA, posB) =>
  Math.abs(posA - posB) / 2 < MIN_GAP ? null : (posA + posB) / 2;

/**
 * Problemi nei nomi dei colori di un set.
 * @param {ScaleColor[]} colors
 * @param {Object} set - set normalizzato
 * @returns {string[]}
 */
export function getNameWarnings(colors, { baseName, light }) {
  const names = colors.map(color => color.name);
  const duplicates = [...new Set(names.filter((name, i) => names.indexOf(name) !== i))];
  const negatives = names.filter(name => /^-?\d+$/.test(name) && Number(name) <= 0);
  // non riguarda le serie importate in ordine inverso, i cui nomi non sono automatici
  const isLastInvalid = isNumeric(baseName) && light.last >= Number(baseName)
    && colors.some(({ autoName, isMid, name, pos }) => pos < 0 && !isMid && name === autoName);

  return [
    ...(isLastInvalid
      ? [`Il nome dell'ultimo colore chiaro (${light.last}) deve essere minore di quello del colore base (${baseName}).`]
      : []),
    ...(duplicates.length
      ? [`Nomi ripetuti: ${duplicates.join(', ')}. Nell'esportazione viene aggiunto un suffisso numerico.`]
      : []),
    ...(negatives.length
      ? [`Nomi pari a zero o negativi: ${negatives.join(', ')}. Modificare i nomi indicati.`]
      : [])
  ];
}

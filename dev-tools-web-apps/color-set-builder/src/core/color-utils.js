/*
  Conversioni e calcoli sui colori, senza dipendenze dal DOM.
  I calcoli delle scale avvengono in OKLCH (uniforme dal punto di vista percettivo);
  il risultato è sempre riportato nel gamut sRGB riducendo il croma.
  Formule OKLab: https://bottosson.github.io/posts/oklab/
*/

/** @typedef {{l: number, c: number, h: number}} Oklch - l: 0-1, c: 0-~0.37, h: gradi */

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toLinear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const toGamma = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;

/**
 * Normalizza un colore esadecimale a 3 o 6 cifre, con o senza `#`.
 * @param {*} value
 * @returns {string | null} `#rrggbb` minuscolo, oppure `null` se non valido
 */
export function normalizeHex(value) {
  const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(value ?? '').trim());
  if (!match) {
    return null;
  }
  const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${digits.toLowerCase()}`;
}

/**
 * @param {string} hex - colore nel formato `#rrggbb`
 * @returns {number[]} canali r, g, b (0-1)
 */
const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

const rgbToHex = rgb => '#' + rgb
  .map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'))
  .join('');

/**
 * @param {string} hex
 * @returns {number[]} coordinate OKLab [L, a, b]
 */
export function hexToOklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);

  return [
    .2104542553 * l + .793617785 * m - .0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
    .0259040371 * l + .7827717662 * m - .808675766 * s
  ];
}

/**
 * @param {number[]} lab
 * @returns {Oklch}
 */
export const oklabToOklch = ([l, a, b]) => ({
  l,
  c: Math.hypot(a, b),
  h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360
});

/**
 * @param {string} hex
 * @returns {Oklch}
 */
export const hexToOklch = hex => oklabToOklch(hexToOklab(hex));

/* canali sRGB lineari, non limitati a 0-1 */
function oklchToLinearRgb({ l: L, c, h }) {
  const a = c * Math.cos(h * Math.PI / 180);
  const b = c * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s
  ];
}

const isInGamut = color => oklchToLinearRgb(color).every(v => v >= -.0001 && v <= 1.0001);

/**
 * Croma massimo rappresentabile in sRGB per una data luminosità e tinta.
 * @param {number} l
 * @param {number} h
 * @returns {number}
 */
export function maxChroma(l, h) {
  let min = 0, max = .4;
  for (let i = 0; i < 20; i++) {
    const c = (min + max) / 2;
    if (isInGamut({ l, c, h })) {
      min = c;
    } else {
      max = c;
    }
  }
  return min;
}

/**
 * Converte in esadecimale, riducendo il croma se il colore è fuori dal gamut sRGB.
 * @param {Oklch} color
 * @returns {string}
 */
export function oklchToHex({ l, c, h }) {
  const color = { l: clamp(l, 0, 1), c: Math.max(0, c), h };
  if (!isInGamut(color)) {
    color.c = maxChroma(color.l, h);
  }
  return rgbToHex(oklchToLinearRgb(color).map(v => toGamma(clamp(v, 0, 1))));
}

/**
 * Colore intermedio tra due colori, calcolato in OKLab.
 * @param {string} hexA
 * @param {string} hexB
 * @param {number} [fraction=.5] - posizione tra i due colori, 0-1 (default: .5)
 * @returns {Oklch}
 */
export function mixColors(hexA, hexB, fraction = .5) {
  const labB = hexToOklab(hexB);
  return oklabToOklch(hexToOklab(hexA).map((v, i) => v + (labB[i] - v) * fraction));
}

/**
 * Rapporto di contrasto WCAG 2.
 * @param {string} hexA
 * @param {string} hexB
 * @returns {number} da 1 a 21
 */
export function wcagContrast(hexA, hexB) {
  const [a, b] = [hexA, hexB].map(hex => {
    const [r, g, bl] = hexToRgb(hex).map(toLinear);
    return .2126 * r + .7152 * g + .0722 * bl;
  });
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

/**
 * Esito WCAG 2 di un rapporto di contrasto.
 * @param {number} ratio
 * @returns {{key: 'aaa'|'aa'|'large'|'fail', label: string, description: string}}
 */
export function wcagLevel(ratio) {
  if (ratio >= 7) {
    return { key: 'aaa', label: 'AAA', description: 'AAA per ogni testo' };
  }
  if (ratio >= 4.5) {
    return { key: 'aa', label: 'AA', description: 'AA per ogni testo, AAA per testo grande' };
  }
  if (ratio >= 3) {
    return { key: 'large', label: 'AA gr.', description: 'AA solo per testo grande, icone e bordi' };
  }
  return { key: 'fail', label: 'No', description: 'contrasto insufficiente' };
}

/**
 * Il rapporto è troncato (non arrotondato) a due decimali: 4,499 non deve apparire come 4,5.
 * @param {number} ratio
 * @returns {string}
 */
export const formatRatio = ratio => (Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2);

/**
 * Contrasto APCA (Lc), algoritmo 0.0.98G-4g: https://github.com/Myndex/apca-w3
 * È un'indicazione sperimentale e non sostituisce la verifica WCAG 2.
 * @param {string} textHex
 * @param {string} backgroundHex
 * @returns {number} positivo con testo scuro su fondo chiaro, negativo al contrario
 */
export function apcaContrast(textHex, backgroundHex) {
  const [text, background] = [textHex, backgroundHex].map(hex => {
    const [r, g, b] = hexToRgb(hex).map(v => v ** 2.4);
    const y = .2126729 * r + .7151522 * g + .072175 * b;
    return y < .022 ? y + (.022 - y) ** 1.414 : y;
  });

  if (Math.abs(background - text) < .0005) {
    return 0;
  }
  const isDarkOnLight = background > text;
  const contrast = 1.14 * (isDarkOnLight
    ? background ** .56 - text ** .57
    : background ** .65 - text ** .62);

  if (Math.abs(contrast) < .1) {
    return 0;
  }
  return (contrast - Math.sign(contrast) * .027) * 100;
}

/**
 * Colore del testo con il contrasto WCAG 2 maggiore sullo sfondo indicato.
 * @param {string} backgroundHex
 * @param {string[]} [textColors=['#ffffff', '#000000']] - colori tra cui scegliere, in esadecimale;
 *   se l'elenco è vuoto si usano bianco e nero (default: ['#ffffff', '#000000'])
 * @returns {string}
 */
export const readableColor = (backgroundHex, textColors = []) =>
  (textColors.length ? textColors : ['#ffffff', '#000000']).reduce((best, color) =>
    wcagContrast(backgroundHex, color) > wcagContrast(backgroundHex, best) ? color : best
  );

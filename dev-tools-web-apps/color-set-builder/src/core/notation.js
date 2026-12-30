import { hexToOklab, oklabToOklch } from './color-utils.js';

/*
  Notazioni css dei colori. I dati del progetto sono sempre in esadecimale: la notazione riguarda solo
  i valori mostrati ed esportati. I decimali sono quelli necessari per riottenere lo stesso esadecimale.
*/

const round = (value, decimals) => Number(value.toFixed(decimals)) + 0; // + 0: evita `-0`

const toRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

function toHsl(hex) {
  const [r, g, b] = toRgb(hex).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (delta) {
    h = max === r ? (g - b) / delta : (max === g ? (b - r) / delta + 2 : (r - g) / delta + 4);
  }
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;
  return `hsl(${round((h * 60 + 360) % 360, 1)} ${round(s * 100, 1)}% ${round(l * 100, 1)}%)`;
}

function toOklab(hex) {
  const [l, a, b] = hexToOklab(hex);
  return `oklab(${round(l * 100, 3)}% ${round(a, 5)} ${round(b, 5)})`;
}

function toOklch(hex) {
  const { l, c, h } = oklabToOklch(hexToOklab(hex));
  const chroma = round(c, 5);
  // nei grigi la tinta è priva di significato
  return `oklch(${round(l * 100, 3)}% ${chroma} ${chroma ? round(h, 2) : 0})`;
}

/** notazioni disponibili, la prima è quella predefinita */
export const NOTATIONS = [
  { key: 'hex', label: 'HEX', format: hex => hex },
  { key: 'rgb', label: 'RGB', format: hex => `rgb(${toRgb(hex).join(' ')})` },
  { key: 'hsl', label: 'HSL', format: toHsl },
  { key: 'oklab', label: 'OKLab', format: toOklab },
  { key: 'oklch', label: 'OKLCH', format: toOklch }
];

/**
 * Funzione che scrive un colore `#rrggbb` in una notazione.
 * @param {string} key - chiave di `NOTATIONS`
 * @returns {(hex: string) => string}
 */
export const getFormatter = key => (NOTATIONS.find(item => item.key === key) ?? NOTATIONS[0]).format;

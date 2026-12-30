import { randomId } from '../../../../src/utilities/random-id.js';
import { clamp, normalizeHex } from './color-utils.js';
import { NOTATIONS } from './notation.js';

/** identifica i file di configurazione dell'applicazione */
export const APP_ID = 'minimo-color-set-builder';
/** versione della struttura dei dati salvati */
const DATA_VERSION = 1;

/** nome dei progetti non ancora salvati */
export const DEFAULT_NAME = 'Progetto senza nome';

export const MAX_COLORS = 20;
/** numero massimo di colori di sfondo (almeno uno è sempre presente) */
export const MAX_BACKGROUNDS = 2;

const DEFAULT_LIGHT = { count: 6, hue: 0, lum: 92, sat: 0, step: 10 };
const DEFAULT_DARK = { count: 4, hue: 0, lum: 70, sat: 0, step: 50 };

const number = (value, min, max, fallback) => {
  const parsed = typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
  return Number.isFinite(parsed) ? clamp(parsed, min, max) : fallback;
};

const text = (value, fallback = '', maxLength = 100) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) || fallback : fallback;

const date = value => {
  const parsed = new Date(typeof value === 'string' ? value : NaN);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
};

const id = value => typeof value === 'string' && /^\w{8,40}$/.test(value) ? value : randomId();

const list = value => Array.isArray(value) ? value : [];

const normalizeSide = (side, defaults) => ({
  count: Math.round(number(side?.count, 0, MAX_COLORS, defaults.count)),
  hue: number(side?.hue, -180, 180, defaults.hue),
  lum: number(side?.lum, 0, 100, defaults.lum),
  sat: number(side?.sat, -100, 100, defaults.sat),
  step: Math.round(number(side?.step, 1, 1000, defaults.step))
});

/**
 * @param {Object} tweak - regolazione di un colore
 * @returns {boolean} false se è vuota e si può eliminare
 */
export const hasTweak = ({ h, hex, l, name, s }) => Boolean(h || hex || l || name || s);

function normalizeTweaks(tweaks) {
  const result = {};
  Object.entries(tweaks && typeof tweaks === 'object' ? tweaks : {}).forEach(([key, tweak]) => {
    const pos = Number(key);
    if (!Number.isFinite(pos) || pos === 0 || Math.abs(pos) > MAX_COLORS) {
      return;
    }
    const item = {
      h: number(tweak?.h, -180, 180, 0),
      // valore proprio di un colore (importato o modificato dall'utente), al posto di quello calcolato
      hex: tweak?.hex ? normalizeHex(tweak.hex) : null,
      l: number(tweak?.l, -50, 50, 0),
      name: text(tweak?.name, '', 40),
      s: number(tweak?.s, -100, 100, 0)
    };
    if (hasTweak(item)) {
      result[pos] = item;
    }
  });
  return result;
}

/**
 * Set di colori completo e valido, a partire da dati parziali o provenienti dall'esterno.
 * @param {Object} [set={}] (default: {})
 * @returns {Object}
 */
export const normalizeSet = (set = {}) => ({
  base: normalizeHex(set?.base) ?? '#2f6fde',
  baseName: text(set?.baseName, '100', 40),
  dark: normalizeSide(set?.dark, DEFAULT_DARK),
  id: id(set?.id),
  light: normalizeSide(set?.light, DEFAULT_LIGHT),
  mids: [...new Set(list(set?.mids))].filter(pos =>
    typeof pos === 'number' && Number.isFinite(pos) && !Number.isInteger(pos) && Math.abs(pos) < MAX_COLORS
  ),
  name: text(set?.name, 'primary'),
  tweaks: normalizeTweaks(set?.tweaks)
});

/**
 * Progetto completo e valido, a partire da dati parziali o provenienti dall'esterno
 * (storage, file json).
 * @param {Object} [project={}] (default: {})
 * @returns {Object}
 */
export function normalizeProject(project = {}) {
  const sets = list(project.sets).map(normalizeSet);
  const compare = [...new Set(list(project.compare).map(normalizeHex).filter(Boolean))];
  const backgrounds = list(project.backgrounds).map(normalizeHex).filter(Boolean).slice(0, MAX_BACKGROUNDS);
  const setIds = new Set();

  sets.forEach(set => {
    if (setIds.has(set.id)) {
      set.id = randomId();
    }
    setIds.add(set.id);
  });

  return {
    app: APP_ID,
    version: DATA_VERSION,
    id: id(project.id),
    name: text(project.name, DEFAULT_NAME),
    description: text(project.description, '', 1000),
    createdAt: date(project.createdAt),
    updatedAt: date(project.updatedAt),
    autosave: project.autosave !== false,
    notation: (NOTATIONS.find(({ key }) => key === project.notation) ?? NOTATIONS[0]).key,
    backgrounds: backgrounds.length ? backgrounds : ['#ffffff'],
    compare: Array.isArray(project.compare) ? compare : ['#ffffff', '#000000'],
    sets: sets.length ? sets : [normalizeSet()]
  };
}

/**
 * Legge il contenuto di un file di configurazione.
 * @param {string} content
 * @returns {Object} progetto normalizzato
 * @throws {Error} se il file non è una configurazione valida
 */
export function parseProjectFile(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    throw new Error('Il file non contiene un JSON valido.');
  }
  if (data?.app !== APP_ID || !Array.isArray(data.sets)) {
    throw new Error('Il file non è una configurazione di Color Set Builder.');
  }
  if (data.version > DATA_VERSION) {
    throw new Error('Il file è stato creato con una versione più recente dell\'applicazione.');
  }
  return normalizeProject(data);
}

import { defaults, POSITIONS, attrParams } from './defaults.js';
import { consoleOnce, isDevEnv, warnUnknown } from '../../../components-utilities/check-params.js';

/** @typedef {import('./defaults.js').HScrollIndicatorParams} HScrollIndicatorParams */

/** Prefisso dei messaggi in console */
export const PREFIX = 'h-scroll-indicator';

/** Prefisso degli attributi di configurazione */
export const ATTR_PREFIX = 'data-hsi';


/**
 * Indica se `value` è un oggetto semplice (non null, non un array, non un nodo DOM).
 * @param {*} value
 * @returns {value is Object<string, *>}
 */
export function isPlainObject(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Node);
}


/**
 * Converte un nome kebab-case in camelCase (`class-name` → `className`).
 * @param {string} str
 * @returns {string}
 */
const kebabToCamel = str => str.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/**
 * Converte un nome camelCase in kebab-case (`className` → `class-name`).
 * @param {string} str
 * @returns {string}
 */
const camelToKebab = str => str.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);


/**
 * Legge gli attributi `data-hsi-*` del contenitore.
 *
 * @param {HTMLElement} el - Il contenitore che scorre
 * @returns {{ params: Partial<HScrollIndicatorParams>, unknown: string[] }} Parametri letti e nomi degli attributi non riconosciuti
 *
 * @example
 * // <div class="table-responsive h-scroll-indicator" data-hsi-position="both" data-hsi-sticky>
 * readAttrs(div); // → { params: { position: 'both', sticky: true }, unknown: [] }
 */
export function readAttrs(el) {

  /** @type {Object<string, *>} */
  const params = {};
  /** @type {string[]} */
  const unknown = [];

  el.getAttributeNames().forEach(attr => {

    if (!attr.startsWith(`${ATTR_PREFIX}-`)) {
      return;
    }

    const name = kebabToCamel(attr.slice(ATTR_PREFIX.length + 1));
    if (!(name in attrParams)) {
      unknown.push(attr);
      return;
    }

    const value = (el.getAttribute(attr) ?? '').trim();
    if (attrParams[name] === 'boolean') {
      // attributo presente senza valore → true (come gli attributi booleani HTML)
      params[name] = !['false', '0'].includes(value.toLowerCase());
    } else if (value !== '') {
      params[name] = value;
    }
  });

  return { params, unknown };
}


/**
 * Segnala in console le chiavi non riconosciute di un oggetto di configurazione.
 *
 * @param {Object<string, *>|null|undefined} source - Oggetto da verificare
 * @param {string} where - Nome della sorgente, per il messaggio
 * @param {Element|null} el - Elemento mostrato in console
 * @returns {void}
 */
export function checkObject(source, where, el) {

  if (!isPlainObject(source)) {
    return;
  }

  const known = Object.keys(defaults);
  Object.keys(source).forEach(name => {
    if (!known.includes(name)) {
      warnUnknown(PREFIX, where, name, known, el);
    }
  });
}


/**
 * Verifica i valori dei parametri risolti: i valori non validi vengono segnalati con `console.error` e sostituiti
 * dal default.
 *
 * @param {Object<string, *>} params - Parametri risolti (modificato)
 * @param {HTMLElement} el - Contenitore, mostrato in console
 * @returns {void}
 */
function validate(params, el) {

  /**
   * @param {string} name
   * @param {string} detail
   */
  const invalid = (name, detail) => {
    consoleOnce('error', `[${PREFIX}] \`${name}\`: ${detail}, viene usato il default`, el);
    params[name] = defaults[/** @type {keyof HScrollIndicatorParams} */ (name)];
  };

  if (!POSITIONS.includes(params.position)) {
    invalid('position', `valore non valido (${params.position}); ammessi: ${POSITIONS.join(', ')}`);
  }

  if (typeof params.sticky !== 'boolean') {
    invalid('sticky', `valore non valido (${params.sticky}); ammessi: true, false`);
  }

  if (params.className !== null && typeof params.className !== 'string') {
    invalid('className', 'deve essere una stringa o null');
  }

  if (params.sticky && params.position === 'bottom') {
    consoleOnce('warn', `[${PREFIX}] \`sticky\` riguarda solo l'indicatore superiore: con \`position: 'bottom'\` viene ignorato`, el);
  }
}


/**
 * Risolve i parametri per un contenitore, unendo le sorgenti. Precedenza (dalla più alta):
 *
 * 1. `options` – opzioni passate a `hScrollIndicator()`
 * 2. attributi `data-hsi-*` del contenitore
 * 3. `base` – opzioni comuni passate a `hScrollIndicator.autoInit()`
 * 4. default predefiniti (`defaults`)
 *
 * I valori non validi vengono segnalati e sostituiti dal default. I parametri e gli attributi non riconosciuti
 * vengono segnalati con `console.warn` solo in sviluppo o con `debug: true`.
 *
 * @param {HTMLElement} el - Il contenitore che scorre (sorgente degli attributi)
 * @param {Partial<HScrollIndicatorParams>} options - Opzioni dell'istanza
 * @param {Partial<HScrollIndicatorParams>} [base={}] - Opzioni comuni, meno prioritarie degli attributi (default: {})
 * @returns {HScrollIndicatorParams} I parametri risolti
 *
 * @example
 * // <div class="table-responsive" data-hsi-position="bottom">
 * resolveParams(div, { sticky: false }); // → { position: 'bottom', sticky: false, className: null, debug: false }
 */
export function resolveParams(el, options, base = {}) {

  const { params: attrs, unknown } = readAttrs(el);

  /** @type {Object<string, *>} */
  const params = { ...defaults };
  [base, attrs, options].forEach(source => {
    if (isPlainObject(source)) {
      Object.entries(source).forEach(([key, value]) => {
        if (value !== undefined) {
          params[key] = value;
        }
      });
    }
  });

  validate(params, el);

  if (isDevEnv() || params.debug) {
    checkObject(base, 'autoInit()', el);
    checkObject(options, 'opzioni', el);
    unknown.forEach(attr => warnUnknown(
      PREFIX, 'attributo HTML', attr, Object.keys(attrParams).map(n => `${ATTR_PREFIX}-${camelToKebab(n)}`), el
    ));
  }

  return /** @type {HScrollIndicatorParams} */ (params);
}

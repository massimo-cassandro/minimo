import { defaults, typePresets, TYPES, TRIGGERS, PLACEMENTS, mergedParams, attrParams } from './defaults.js';
import { consoleOnce, isDevEnv, warnUnknown } from '../../../components-utilities/check-params.js';

/** @typedef {import('./defaults.js').PopoverParams} PopoverParams */
/** @typedef {import('./defaults.js').PopoverType} PopoverType */

/** Prefisso dei messaggi in console */
export const PREFIX = 'popover';

/** Prefisso degli attributi di configurazione */
export const ATTR_PREFIX = 'data-minimo-popover';

/** Valori ammessi per `haspopup` (vedi `aria-haspopup`) */
const HASPOPUP_VALUES = ['true', 'menu', 'listbox', 'tree', 'grid', 'dialog'];

/** Callback del ciclo di vita */
const CALLBACKS = /** @type {(keyof PopoverParams)[]} */ (['onShow', 'onShown', 'onHide', 'onHidden']);


/**
 * Indica se `value` è un oggetto semplice (non null, non un array, non un nodo DOM).
 * @param {*} value
 * @returns {value is Object<string, *>}
 */
export function isPlainObject(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Node);
}


/**
 * Converte un nome kebab-case in camelCase (`focus-content` → `focusContent`).
 * @param {string} str
 * @returns {string}
 */
const kebabToCamel = str => str.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/**
 * Converte un nome camelCase in kebab-case (`focusContent` → `focus-content`).
 * @param {string} str
 * @returns {string}
 */
const camelToKebab = str => str.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);


/**
 * Converte il valore di un attributo nel tipo del parametro.
 *
 * @param {string} name - Nome del parametro
 * @param {string} raw - Valore dell'attributo
 * @param {HTMLElement} trigger - Trigger, mostrato in console in caso di errore
 * @returns {*} Il valore convertito, o `undefined` se non valido (viene usato il default)
 */
function convertAttr(name, raw, trigger) {

  const value = raw.trim();

  switch (attrParams[name]) {

    case 'boolean': {
      // attributo presente senza valore → true (come gli attributi booleani HTML)
      const lower = value.toLowerCase();
      return lower !== 'false' && lower !== '0';
    }

    case 'length':
      // numero → px, altrimenti stringa CSS (es. "30ch")
      return value === '' ? undefined : (Number.isNaN(Number(value)) ? value : Number(value));

    case 'delay': {
      const parts = value.split(',').map(v => Number(v.trim()));
      if (value === '' || parts.length > 2 || parts.some(n => Number.isNaN(n))) {
        consoleOnce('error', `[${PREFIX}] attributo \`${ATTR_PREFIX}-delay\`: valore non valido (${raw}), viene usato il default`, trigger);
        return undefined;
      }
      return parts.length === 1 ? parts[0] : parts;
    }

    case 'fallbacks':
      return ['flip', 'none'].includes(value) ? value : value.split(',').map(v => v.trim()).filter(Boolean);

    default:
      return raw;
  }
}


/**
 * Legge gli attributi `data-minimo-popover-*` del trigger.
 *
 * L'attributo `data-minimo-popover` (senza suffisso), se ha un valore, equivale a `data-minimo-popover-content`
 * (che, se presente, ha la precedenza).
 *
 * @param {HTMLElement} trigger - L'elemento trigger
 * @returns {{ params: Partial<PopoverParams>, unknown: string[] }} Parametri letti e nomi degli attributi non riconosciuti
 *
 * @example
 * // <button data-minimo-popover="Testo" data-minimo-popover-type="tooltip" data-minimo-popover-delay="0,100">
 * readAttrs(btn); // → { params: { content: 'Testo', type: 'tooltip', delay: [0, 100] }, unknown: [] }
 */
export function readAttrs(trigger) {

  /** @type {Object<string, *>} */
  const params = {};
  /** @type {string[]} */
  const unknown = [];

  trigger.getAttributeNames().forEach(attr => {

    if (attr === ATTR_PREFIX) {
      const value = trigger.getAttribute(attr) ?? '';
      if (value.trim() !== '' && !trigger.hasAttribute(`${ATTR_PREFIX}-content`)) {
        params.content = value;
      }
      return;
    }

    if (!attr.startsWith(`${ATTR_PREFIX}-`)) {
      return;
    }

    const name = kebabToCamel(attr.slice(ATTR_PREFIX.length + 1));
    if (!(name in attrParams)) {
      unknown.push(attr);
      return;
    }

    const value = convertAttr(name, trigger.getAttribute(attr) ?? '', trigger);
    if (value !== undefined) {
      params[name] = value;
    }
  });

  return { params, unknown };
}


/**
 * Segnala in console le chiavi non riconosciute di un oggetto di configurazione (comprese quelle di `classes` e
 * `labels`).
 *
 * @param {Object<string, *>|null|undefined} source - Oggetto da verificare
 * @param {string} where - Nome della sorgente, per il messaggio
 * @param {Element|null} el - Elemento mostrato in console
 * @param {string[]} [extraKeys=[]] - Chiavi ammesse oltre ai parametri (default: [])
 * @returns {void}
 */
export function checkObject(source, where, el, extraKeys = []) {

  if (!isPlainObject(source)) {
    return;
  }

  const known = [...Object.keys(defaults), ...extraKeys];

  Object.keys(source).forEach(name => {
    if (!known.includes(name)) {
      warnUnknown(PREFIX, where, name, known, el);

    } else if (mergedParams.includes(/** @type {keyof PopoverParams} */ (name)) && isPlainObject(source[name])) {
      const nestedKnown = Object.keys(/** @type {Object<string, *>} */ (defaults[/** @type {keyof PopoverParams} */ (name)]));
      Object.keys(source[name]).forEach(key => {
        if (!nestedKnown.includes(key)) {
          warnUnknown(PREFIX, `${where} → ${name}`, key, nestedKnown, el);
        }
      });
    }
  });
}


/**
 * Unisce le sorgenti di configurazione. I parametri oggetto (`classes`, `labels`) vengono uniti in modo superficiale,
 * gli altri sostituiti; le chiavi con valore `undefined` vengono ignorate.
 *
 * @param {...(Object<string, *>|null|undefined)} sources - Sorgenti, dalla meno prioritaria alla più prioritaria
 * @returns {Object<string, *>}
 */
function mergeSources(...sources) {

  /** @type {Object<string, *>} */
  const result = {};

  sources.forEach(source => {
    if (!isPlainObject(source)) {
      return;
    }
    Object.entries(source).forEach(([key, value]) => {
      if (value === undefined || key === 'tooltip' || key === 'popup') {
        return;
      }
      result[key] = mergedParams.includes(/** @type {keyof PopoverParams} */ (key)) && isPlainObject(value)
        ? { ...result[key], ...value }
        : value;
    });
  });

  return result;
}


/**
 * Verifica i valori dei parametri risolti: i valori non validi vengono segnalati con `console.error` e sostituiti
 * dal default (preset del tipo o default comune).
 *
 * @param {Object<string, *>} params - Parametri risolti (modificato)
 * @param {Partial<PopoverParams>} fallback - Valori da usare al posto di quelli non validi
 * @param {HTMLElement} trigger - Trigger, mostrato in console
 * @returns {void}
 */
function validate(params, fallback, trigger) {

  /**
   * @param {string} name
   * @param {string} detail
   */
  const invalid = (name, detail) => {
    consoleOnce('error', `[${PREFIX}] \`${name}\`: ${detail}, viene usato il default`, trigger);
    params[name] = fallback[/** @type {keyof PopoverParams} */ (name)];
  };

  if (!TRIGGERS.includes(params.trigger)) {
    invalid('trigger', `valore non valido (${params.trigger}); ammessi: ${TRIGGERS.join(', ')}`);
  }

  if (!PLACEMENTS.includes(params.placement)) {
    invalid('placement', `valore non valido (${params.placement}); ammessi: ${PLACEMENTS.join(', ')}`);
  }

  if (Array.isArray(params.fallbacks)) {
    const wrong = params.fallbacks.filter(/** @param {string} p */ p => !PLACEMENTS.includes(/** @type {*} */ (p)));
    if (wrong.length) {
      consoleOnce('error', `[${PREFIX}] \`fallbacks\`: posizioni non valide (${wrong.join(', ')}), ignorate`, trigger);
      params.fallbacks = params.fallbacks.filter(/** @param {string} p */ p => !wrong.includes(p));
    }
  } else if (!['flip', 'none'].includes(params.fallbacks)) {
    invalid('fallbacks', `valore non valido (${params.fallbacks}); ammessi: 'flip', 'none' o un array di posizioni`);
  }

  const delays = Array.isArray(params.delay) ? params.delay : [params.delay];
  if (delays.length > 2 || delays.some(d => typeof d !== 'number' || Number.isNaN(d) || d < 0)) {
    invalid('delay', `valore non valido (${JSON.stringify(params.delay)}); ammessi: numero o [apertura, chiusura] in ms`);
  }

  ['offset', 'maxWidth'].forEach(name => {
    const v = params[name];
    if (v !== null && typeof v !== 'number' && (typeof v !== 'string' || v.trim() === '')) {
      invalid(name, `valore non valido (${v}); ammessi: numero (px) o lunghezza CSS`);
    }
  });

  if (params.template !== null && typeof params.template !== 'string' && !(params.template instanceof HTMLElement)) {
    invalid('template', 'deve essere un id o un elemento');
  }

  if (params.haspopup !== null && !HASPOPUP_VALUES.includes(String(params.haspopup))) {
    invalid('haspopup', `valore non valido (${params.haspopup}); ammessi: ${HASPOPUP_VALUES.join(', ')}`);
  }

  CALLBACKS.forEach(name => {
    if (params[name] !== null && typeof params[name] !== 'function') {
      invalid(name, 'deve essere una funzione');
    }
  });
}


/**
 * Risolve i parametri per un trigger, unendo le sorgenti. Precedenza (dalla più alta):
 *
 * 1. `options` – opzioni passate a `mPopover()` / `mPopover.delegate()`
 * 2. attributi `data-minimo-popover-*` del trigger
 * 3. `projectDefaults[type]` – chiavi del tipo in `mPopover.setDefaults()` (es. `{ tooltip: { delay: 0 } }`)
 * 4. `projectDefaults` – chiavi generiche in `mPopover.setDefaults()`
 * 5. preset predefinito del tipo (`typePresets`)
 * 6. default predefiniti comuni (`defaults`)
 *
 * `type` è obbligatorio (da `options` o dall'attributo): se manca o non è valido viene emesso un `console.error`
 * e la funzione restituisce `null` (il popover non viene aperto). Gli altri valori non validi vengono segnalati e
 * sostituiti dal default. I parametri e gli attributi non riconosciuti vengono segnalati con `console.warn` solo in
 * sviluppo o con `debug: true`.
 *
 * @param {HTMLElement} trigger - L'elemento trigger (sorgente degli attributi)
 * @param {Partial<PopoverParams>} options - Opzioni dell'istanza
 * @param {Object<string, *>} projectDefaults - Default di progetto
 * @returns {PopoverParams|null} I parametri risolti, oppure null se `type` manca o non è valido
 *
 * @example
 * // <button data-minimo-popover="Testo" data-minimo-popover-type="tooltip">
 * resolveParams(btn, {}, {});
 * // → { type: 'tooltip', trigger: 'hover', content: 'Testo', placement: 'top', delay: [200, 100], ... }
 */
export function resolveParams(trigger, options, projectDefaults) {

  const { params: attrs, unknown } = readAttrs(trigger);
  const type = options.type ?? attrs.type ?? null;

  if (type === null) {
    consoleOnce('error', `[${PREFIX}] \`type\` mancante: indicare 'tooltip' o 'popup' nelle opzioni o con l'attributo \`${ATTR_PREFIX}-type\``, trigger);
    return null;
  }
  if (!TYPES.includes(type)) {
    consoleOnce('error', `[${PREFIX}] \`type\` non valido (${type}): ammessi ${TYPES.join(', ')}`, trigger);
    return null;
  }

  const fallback = mergeSources(defaults, typePresets[/** @type {PopoverType} */ (type)]);
  const params = mergeSources(
    fallback,
    projectDefaults,
    projectDefaults[type],
    attrs,
    options
  );
  params.type = type;

  validate(params, /** @type {Partial<PopoverParams>} */ (fallback), trigger);

  if (isDevEnv() || params.debug) {
    checkObject(options, 'opzioni', trigger);
    unknown.forEach(attr => warnUnknown(
      PREFIX, 'attributo HTML', attr, Object.keys(attrParams).map(n => `${ATTR_PREFIX}-${camelToKebab(n)}`), trigger
    ));
  }

  return /** @type {PopoverParams} */ (params);
}

import { defaults, mergedParams } from './defaults.js';
import { colDefaults } from './parse-cols.js';
import { mustacheKeys } from './content-utils.js';
import { consoleOnce, isDevEnv, warnUnknown as sharedWarnUnknown, suggest } from '../../../components-utilities/check-params.js';

/** @typedef {import('./defaults.js').JsonTableParams} JsonTableParams */

/*
  Segnalazione in console (solo in sviluppo, o con `debug: true`) dei parametri non riconosciuti: chiavi sconosciute
  passate a `init()`/`reload()` o a `JsonTable.setDefaults()`, attributi HTML che non corrispondono a nessun
  parametro, chiavi sconosciute di `classes`, `labels`, `serverParams` e delle definizioni delle colonne (`cols`).
  Utile soprattutto per gli errori di digitazione: quando possibile viene suggerito il nome corretto.
  Le chiavi dell'oggetto `hScrollIndicator` sono verificate dal componente h-scroll-indicator (prefisso
  `[h-scroll-indicator]` nei messaggi), con le stesse regole (`debug` di json-table viene passato al componente).
*/

/**
 * Attributi HTML globali (o comunque legittimi su `<json-table>`) da non segnalare, oltre a `data-*`, `aria-*` e
 * agli event handler `on*`.
 */
const globalAttrs = new Set([
  'id', 'class', 'style', 'hidden', 'title', 'lang', 'dir', 'tabindex', 'role', 'slot', 'is', 'part', 'exportparts',
  'inert', 'nonce', 'popover', 'autofocus', 'draggable', 'contenteditable', 'spellcheck', 'translate', 'accesskey',
  'enterkeyhint', 'inputmode', 'autocapitalize', 'itemscope', 'itemtype', 'itemprop', 'itemid', 'itemref'
]);

/** Parametri oggetto le cui chiavi sono verificate (`dataTypes` è libero: le chiavi sono i nomi dei tipi) */
const checkedObjects = mergedParams.filter(name => name !== 'dataTypes');

/** Chiavi ammesse nelle definizioni delle colonne */
const colKeys = new Set([...Object.keys(colDefaults), 'type', 'sortValue', 'searchValue']);

/** Prefisso dei messaggi in console */
const PREFIX = 'json-table';


/**
 * Emette (una sola volta per messaggio) l'avviso per una chiave non riconosciuta.
 *
 * @param {string} where - Dove si trova la chiave (es. "init()", "attributo HTML", "labels")
 * @param {string} name - Chiave non riconosciuta
 * @param {Iterable<string>} known - Chiavi ammesse, per il suggerimento
 * @param {HTMLElement} el - L'elemento `<json-table>`, mostrato in console
 * @returns {void}
 */
function warnUnknown(where, name, known, el) {
  sharedWarnUnknown(PREFIX, where, name, known, el);
}


/**
 * Verifica le chiavi di un oggetto di configurazione (`init()`/`reload()` o `setDefaults()`), comprese quelle dei
 * parametri oggetto `classes`, `labels` e `serverParams`.
 *
 * @param {Object<string, *>|null|undefined} source - Oggetto da verificare
 * @param {string} where - Nome della sorgente, per il messaggio
 * @param {HTMLElement} el - L'elemento `<json-table>`
 * @returns {void}
 */
function checkObject(source, where, el) {

  if (!source || typeof source !== 'object') {
    return;
  }

  const known = Object.keys(defaults);

  Object.keys(source).forEach(name => {
    if (!(name in defaults)) {
      warnUnknown(where, name, known, el);
    } else if (checkedObjects.includes(name)) {
      checkNested(source[name], `${where} → ${name}`, name, el);
    }
  });
}


/**
 * Verifica le chiavi di un parametro oggetto (`classes`, `labels`, `serverParams`) rispetto ai default.
 *
 * @param {*} value - Valore del parametro
 * @param {string} where - Nome della sorgente, per il messaggio
 * @param {string} name - Nome del parametro
 * @param {HTMLElement} el - L'elemento `<json-table>`
 * @returns {void}
 */
function checkNested(value, where, name, el) {

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return;
  }

  const builtIn = /** @type {Object<string, *>} */ (defaults[/** @type {keyof JsonTableParams} */ (name)]);
  const known = Object.keys(builtIn);

  Object.keys(value).forEach(key => {
    if (!(key in builtIn)) {
      warnUnknown(where, key, known, el);
    }
  });
}


/**
 * Verifica gli attributi HTML dell'elemento: ogni attributo non globale deve corrispondere (senza distinzione tra
 * maiuscole e minuscole) a un parametro. Per i parametri oggetto passati come JSON vengono verificate anche le chiavi.
 *
 * @param {HTMLElement} el - L'elemento `<json-table>`
 * @returns {void}
 */
function checkAttributes(el) {

  /** @type {Map<string, string>} nome minuscolo → nome del parametro */
  const byLower = new Map(Object.keys(defaults).map(name => [name.toLowerCase(), name]));

  el.getAttributeNames().forEach(attr => {

    if (globalAttrs.has(attr) || attr.startsWith('data-') || attr.startsWith('aria-') || attr.startsWith('on')) {
      return;
    }

    const name = byLower.get(attr);
    if (!name) {
      warnUnknown('attributo HTML', attr, byLower.keys(), el);
      return;
    }

    if (checkedObjects.includes(name)) {
      const raw = (el.getAttribute(attr) ?? '').trim();
      if (raw.startsWith('{')) {
        try {
          checkNested(JSON.parse(raw), `attributo HTML ${attr}`, name, el);
        } catch {
          // JSON non valido: già segnalato da `readAttr()`
        }
      }
    }
  });
}


/**
 * Verifica le chiavi delle definizioni delle colonne (`params.cols` risolto).
 *
 * @param {*} cols - Il parametro `cols` risolto
 * @param {HTMLElement} el - L'elemento `<json-table>`
 * @returns {void}
 */
function checkCols(cols, el) {

  if (!Array.isArray(cols)) {
    return;
  }

  cols.forEach((col, idx) => {
    if (!col || typeof col !== 'object') {
      return;
    }
    Object.keys(col).forEach(key => {
      if (!colKeys.has(key)) {
        warnUnknown(`cols[${idx}]${col.key ? ` (${col.key})` : ''}`, key, colKeys, el);
      }
    });
  });
}


/**
 * Segnala in console (`console.warn`, una sola volta per messaggio) i parametri non riconosciuti, suggerendo
 * il nome corretto quando sembra un errore di digitazione. Controlla:
 * - le chiavi passate a `init()`/`reload()` e a `JsonTable.setDefaults()`
 * - gli attributi HTML dell'elemento (esclusi gli attributi globali, `data-*`, `aria-*` e `on*`)
 * - le chiavi di `classes`, `labels` e `serverParams`, da qualunque sorgente
 * - le chiavi delle definizioni delle colonne (`cols`)
 *
 * Non fa nulla in produzione: viene eseguito solo quando `process.env.NODE_ENV === 'development'` oppure con `debug: true`.
 *
 * @param {HTMLElement} el - L'elemento `<json-table>`
 * @param {JsonTableParams} params - Parametri risolti
 * @param {Partial<JsonTableParams>|null} config - Configurazione passata tramite `init()`/`reload()`
 * @param {Partial<JsonTableParams>} projectDefaults - Default di progetto (`JsonTable.setDefaults()`)
 * @returns {void}
 *
 * @example
 * checkUnknownParams(el, params, { perpage: 10, labels: { serachPlaceholder: 'Cerca' } }, {});
 * // [json-table] init(): `perpage` non riconosciuto, ignorato (forse `perPage`?)
 * // [json-table] init() → labels: `serachPlaceholder` non riconosciuto, ignorato (forse `searchPlaceholder`?)
 */
export function checkUnknownParams(el, params, config, projectDefaults) {

  if (!isDevEnv() && !params.debug) {
    return;
  }

  checkObject(config, 'init()', el);
  checkObject(projectDefaults, 'JsonTable.setDefaults()', el);
  checkAttributes(el);
  checkCols(params.cols, el);
}


/**
 * Stato di un percorso (chiave o percorso separato da punti) in un oggetto:
 * - `'found'`: il percorso esiste, anche con valore `null`/`undefined`
 * - `'nullParent'`: un livello intermedio è `null` (es. `owner.name` con `owner: null`), quindi non si può stabilire
 *   se il campo esiste
 * - `'missing'`: il percorso non esiste
 *
 * @param {Object|null|undefined} obj - Oggetto sorgente
 * @param {string} path - Chiave o percorso separato da punti
 * @returns {'found'|'nullParent'|'missing'}
 *
 * @example
 * pathStatus({ owner: { name: null } }, 'owner.name'); // → 'found'
 * pathStatus({ owner: null }, 'owner.name');           // → 'nullParent'
 * pathStatus({ owner: {} }, 'owner.name');             // → 'missing'
 */
function pathStatus(obj, path) {
  let acc = /** @type {*} */ (obj);
  for (const [i, key] of path.split('.').entries()) {
    if (acc === null && i > 0) {
      return 'nullParent';
    }
    if (acc == null || typeof acc !== 'object' || !Object.hasOwn(acc, key)) {
      return 'missing';
    }
    acc = acc[key];
  }
  return 'found';
}


/**
 * True se, nell'oggetto, il livello superiore del percorso è un oggetto (per una chiave non annidata: l'oggetto stesso).
 *
 * @param {Object} obj - Oggetto sorgente
 * @param {string} path - Chiave o percorso separato da punti
 * @returns {boolean}
 *
 * @example
 * parentIsObject({ owner: {} }, 'owner.name');   // → true
 * parentIsObject({ owner: null }, 'owner.name'); // → false
 */
function parentIsObject(obj, path) {
  const parent = path.split('.').slice(0, -1).reduce((acc, key) => acc?.[key], /** @type {*} */ (obj));
  return parent != null && typeof parent === 'object';
}


/**
 * Suggerimento per un percorso assente: il campo più simile tra quelli dello stesso livello, nella prima riga in cui
 * il livello superiore è un oggetto. Restituisce il percorso completo corretto, o null.
 *
 * @param {Array<Object>} rows - Righe di dati grezze
 * @param {string} path - Chiave o percorso separato da punti non trovato
 * @returns {string|null}
 *
 * @example
 * suggestPath([{ owner: { name: 'Mario' } }], 'owner.nmae'); // → 'owner.name'
 */
function suggestPath(rows, path) {
  const parentPath = path.split('.');
  const last = /** @type {string} */ (parentPath.pop());

  const row = rows.find(item => parentIsObject(item, path));
  if (!row) {
    return null;
  }
  const parent = parentPath.reduce((acc, key) => acc[key], /** @type {*} */ (row));
  const hint = suggest(last, Object.keys(parent));
  return hint ? [...parentPath, hint].join('.') : null;
}


/**
 * True se la colonna è virtuale, cioè la sua `key` è solo un identificatore e non un campo dei dati:
 * `virtual: true`, oppure `virtual` non impostato e `key` che inizia con `_`. `virtual: false` rende reale anche una
 * `key` con `_` iniziale.
 *
 * @param {{key: string, virtual?: boolean|null}} col - Colonna analizzata
 * @returns {boolean}
 *
 * @example
 * isVirtualCol({ key: 'actions', virtual: true });  // → true
 * isVirtualCol({ key: '_actions' });                // → true
 * isVirtualCol({ key: '_id', virtual: false });     // → false
 * isVirtualCol({ key: 'name' });                    // → false
 */
function isVirtualCol(col) {
  return col.virtual ?? col.key.startsWith('_');
}


/**
 * Segnala in console (`console.error`, una sola volta per messaggio) le chiavi delle colonne che non corrispondono a
 * nessun campo dei dati: senza segnalazione la cella risulterebbe semplicemente vuota (o nulla, ad es. nelle colonne
 * `bool`) e l'errore di digitazione passerebbe inosservato. Quando possibile suggerisce il campo corretto.
 *
 * Vengono controllate:
 * - la `key` della colonna, escluse le colonne con `parse`, in cui la `key` può essere un semplice identificatore
 *   (vedi la documentazione di `parse`), e le colonne virtuali (vedi `isVirtualCol`);
 * - le chiavi usate nel `render` stringa (template mustache, vedi `mustacheKeys`), in tutte le colonne, comprese
 *   quelle virtuali o con `parse`: il template legge sempre i campi della riga.
 *
 * Una chiave viene segnalata solo se manca in **tutte** le righe ricevute (un campo assente solo in alcune righe è
 * considerato un dato opzionale). Una chiave annidata il cui livello superiore è `null` in tutte le righe non viene
 * segnalata, perché non si può stabilire se il campo esiste. Senza righe il controllo non viene eseguito.
 *
 * Non fa nulla in produzione: viene eseguito solo quando `process.env.NODE_ENV === 'development'` oppure con `debug: true`.
 *
 * @param {Array<Object>} rows - Righe di dati grezze
 * @param {import('./parse-cols.js').ParsedCol[]} cols - Colonne analizzate
 * @param {JsonTableParams} params - Parametri risolti
 * @param {HTMLElement} el - L'elemento `<json-table>`, mostrato in console
 * @returns {void}
 *
 * @example
 * checkMissingKeys([{ id: 1, name: 'Mario', active: true }], [
 *   { key: 'activ', dataType: 'bool', ... },
 *   { key: 'name', render: '<a href="/u/[[idd]]">[[name]]</a>', ... }
 * ], params, el);
 * // [json-table] cols: la chiave `activ` non è presente nei dati (forse `active`?)
 * // [json-table] cols (render di `name`): la chiave `idd` del template non è presente nei dati (forse `id`?)
 */
export function checkMissingKeys(rows, cols, params, el) {

  if ((!isDevEnv() && !params.debug) || !rows?.length) {
    return;
  }

  /**
   * @param {string} key - Chiave da verificare
   * @param {(key: string) => string} describe - Descrizione della chiave per il messaggio
   */
  const check = (key, describe) => {
    const statuses = new Set(rows.map(row => pathStatus(row, key)));
    if (statuses.has('found')) {
      return;
    }
    // livelli intermedi sempre `null`: impossibile stabilire se il campo esiste. Se invece in almeno una riga il livello
    // superiore è un oggetto senza il campo, la chiave è segnalata anche se in altre righe è `null`
    if (statuses.has('nullParent') && !rows.some(row => parentIsObject(row, key))) {
      return;
    }
    const hint = suggestPath(rows, key);
    consoleOnce('error', `[${PREFIX}] ${describe(key)} non è presente nei dati${hint ? ` (forse \`${hint}\`?)` : ''}`, el);
  };

  cols.forEach(col => {
    if (col.key && !col.parse && !isVirtualCol(col)) {
      check(col.key, key => `cols: la chiave \`${key}\``);
    }

    if (typeof col.render === 'string') {
      mustacheKeys(col.render).forEach(key => {
        check(key, k => `cols (render di \`${col.key}\`): la chiave \`${k}\` del template`);
      });
    }
  });
}

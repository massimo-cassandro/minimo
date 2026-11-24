/*
  Utility ad uso interno dei componenti di minimo (non esportata da `src/index.js`, né documentata come API pubblica).

  Segnalazione in console dei parametri non riconosciuti, con suggerimento del nome corretto quando la chiave
  sembra un errore di digitazione. Usata da json-table e da popover.
*/

/**
 * True in ambiente di sviluppo (`process.env.NODE_ENV === 'development'`, sostituito da webpack in build).
 * Il try/catch evita il ReferenceError se `process` non è definito (es. script usato senza bundler).
 * @returns {boolean}
 */
export function isDevEnv() {
  try {
    // eslint-disable-next-line no-undef
    return process.env.NODE_ENV === 'development';
  } catch {
    return false;
  }
}


/**
 * Distanza di Levenshtein tra due stringhe (senza distinzione tra maiuscole e minuscole).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function distance(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = curr;
  }
  return prev[b.length];
}


/**
 * Nome più simile a `name` tra quelli ammessi, se abbastanza vicino da essere un probabile errore di digitazione.
 *
 * @param {string} name - Nome non riconosciuto
 * @param {Iterable<string>} known - Nomi ammessi
 * @returns {string|null}
 *
 * @example
 * suggest('perpage', ['perPage', 'search']);    // → 'perPage'
 * suggest('serach', ['perPage', 'search']);     // → 'search'
 * suggest('foo', ['perPage', 'search']);        // → null
 */
export function suggest(name, known) {
  let best = null;
  let bestDist = Infinity;
  for (const candidate of known) {
    const d = distance(name, candidate);
    if (d < bestDist) {
      best = candidate;
      bestDist = d;
    }
  }
  const maxDist = name.length <= 4 ? 1 : 2;
  return bestDist <= maxDist ? best : null;
}


/** Messaggi già emessi, per non ripeterli (condiviso da tutti i componenti: i messaggi hanno il prefisso del componente) */
const emitted = new Set();


/**
 * Emette un messaggio in console una sola volta (i messaggi identici successivi vengono ignorati).
 *
 * @param {'warn'|'error'} level - Livello del messaggio
 * @param {string} message - Testo del messaggio
 * @param {...*} extra - Argomenti aggiuntivi per la console (es. l'elemento interessato)
 * @returns {void}
 *
 * @example
 * consoleOnce('error', '[popover] `type` mancante', trigger);
 */
export function consoleOnce(level, message, ...extra) {
  if (emitted.has(message)) {
    return;
  }
  emitted.add(message);
  // eslint-disable-next-line no-console
  console[level](message, ...extra);
}


/**
 * Emette (una sola volta per messaggio) l'avviso per una chiave non riconosciuta, con l'eventuale suggerimento.
 *
 * @param {string} prefix - Prefisso del componente (es. "json-table", "popover"), mostrato tra parentesi quadre
 * @param {string} where - Dove si trova la chiave (es. "init()", "attributo HTML", "labels")
 * @param {string} name - Chiave non riconosciuta
 * @param {Iterable<string>} known - Chiavi ammesse, per il suggerimento
 * @param {Element|null} [el=null] - Elemento mostrato in console (default: null)
 * @returns {void}
 *
 * @example
 * warnUnknown('json-table', 'init()', 'perpage', ['perPage'], el);
 * // [json-table] init(): `perpage` non riconosciuto, ignorato (forse `perPage`?)
 */
export function warnUnknown(prefix, where, name, known, el = null) {
  const hint = suggest(name, known);
  const message = `[${prefix}] ${where}: \`${name}\` non riconosciuto, ignorato${hint ? ` (forse \`${hint}\`?)` : ''}`;
  consoleOnce('warn', message, ...(el ? [el] : []));
}

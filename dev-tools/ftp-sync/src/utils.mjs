/*
  Funzioni di supporto condivise dai moduli di ftp-sync.
*/

import process from 'node:process';
import * as os from 'node:os';
import * as path from 'node:path';
import { styleText } from 'node:util';


/** File ignorati sempre, aggiunti a quelli indicati in `ignore` */
export const DEFAULT_IGNORE = ['.DS_Store', 'Thumbs.db'];


/**
 * Sostituisce `~` iniziale con la home dell'utente.
 * @param {string} p - Percorso
 * @returns {string}
 */
export function expandHome(p) {
  if (p === '~') {
    return os.homedir();
  }
  if (p.startsWith('~/')) {
    return path.join(os.homedir(), p.slice(2));
  }
  return p;
}


/**
 * Sostituisce la home dell'utente con `~`, per messaggi più leggibili.
 * @param {string} p - Percorso assoluto
 * @returns {string}
 */
export function shortenHome(p) {
  const home = os.homedir();
  return p === home || p.startsWith(home + path.sep) ? '~' + p.slice(home.length) : p;
}


/**
 * Verifica se un percorso relativo corrisponde a uno dei pattern di `ignore`.
 * Le stringhe corrispondono al nome esatto di un file o di una dir in qualsiasi punto del percorso
 * (o al percorso relativo completo), le RegExp vengono testate sul percorso relativo.
 *
 * @param {string} rel - Percorso relativo con separatore `/`
 * @param {Array<string|RegExp>} patterns - Pattern da verificare
 * @returns {boolean}
 */
export function matchesIgnore(rel, patterns) {
  const segments = rel.split('/');
  return patterns.some(p => {
    if (p instanceof RegExp) {
      p.lastIndex = 0;
      return p.test(rel);
    }
    return rel === p || segments.includes(p);
  });
}


/**
 * Verifica se un percorso relativo corrisponde a uno dei pattern di `alwaysLoad`.
 * Le stringhe corrispondono al nome del file o al percorso relativo completo, le RegExp vengono testate
 * sul percorso relativo.
 *
 * @param {string} rel - Percorso relativo con separatore `/`
 * @param {Array<string|RegExp>} patterns - Pattern da verificare
 * @returns {boolean}
 */
export function matchesAlwaysLoad(rel, patterns) {
  const basename = rel.split('/').pop();
  return patterns.some(p => {
    if (p instanceof RegExp) {
      p.lastIndex = 0;
      return p.test(rel);
    }
    return rel === p || basename === p;
  });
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
 * @param {string} name - Nome non riconosciuto
 * @param {Iterable<string>} known - Nomi ammessi
 * @returns {string|null}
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
  return bestDist <= (name.length <= 4 ? 1 : 2) ? best : null;
}


/** Funzioni di output colorate */
export const color = {
  red: s => styleText('red', s),
  yellow: s => styleText('yellow', s),
  green: s => styleText('green', s),
  cyan: s => styleText('cyan', s),
  dim: s => styleText('dim', s),
  bold: s => styleText('bold', s),
};


/**
 * Logger predefinito su console (sostituibile nei test).
 * @type {{info: Function, warn: Function, error: Function, progress: Function, wait?: Function}}
 */
export const consoleLogger = {
  /* eslint-disable no-console */
  info: (...args) => console.log(...args),
  warn: msg => console.warn(color.yellow(msg)),
  error: msg => console.error(color.red(msg)),
  /* eslint-enable no-console */

  /**
   * Riga di avanzamento sovrascritta (solo con TTY; senza TTY non viene mostrata).
   * Con `null` cancella la riga.
   * @param {string|null} msg
   */
  progress: msg => {
    if (!process.stdout.isTTY) {
      return;
    }
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    if (msg !== null) {
      process.stdout.write(msg.slice(0, (process.stdout.columns || 80) - 1));
    }
  },

  /**
   * Messaggio di attesa per le operazioni lunghe (lettura di dir, calcolo degli hash), con un indicatore
   * animato in fondo alla riga. Con TTY la riga viene cancellata al termine; senza TTY il messaggio
   * viene scritto una sola volta, senza animazione.
   * @param {string} msg - Testo del messaggio
   * @returns {() => void} Funzione da chiamare al termine dell'operazione
   */
  wait: msg => {
    const text = `${msg}. Attendi...`;
    if (!process.stdout.isTTY) {
      // eslint-disable-next-line no-console
      console.log(text);
      return () => {};
    }
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    const columns = (process.stdout.columns || 80) - 3;
    // percorsi lunghi accorciati all'inizio, così l'indicatore resta visibile
    const line = text.length > columns ? '…' + text.slice(text.length - columns + 1) : text;
    let i = 0;
    const draw = () => {
      process.stdout.clearLine(0);
      process.stdout.cursorTo(0);
      process.stdout.write(`${line} ${color.cyan(frames[i++ % frames.length])}`);
    };
    draw();
    const timer = setInterval(draw, 80);
    return () => {
      clearInterval(timer);
      process.stdout.clearLine(0);
      process.stdout.cursorTo(0);
    };
  },
};

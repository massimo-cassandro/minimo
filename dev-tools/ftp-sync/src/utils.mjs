/*
  Funzioni di supporto condivise dai moduli di ftp-sync.
*/

import process from 'node:process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify, styleText, stripVTControlCharacters } from 'node:util';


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
 * Accorcia un percorso nella parte centrale, così da restare entro `max` caratteri lasciando visibili
 * l'inizio e il nome del file. Passi successivi, fino a quando il percorso non rientra nel limite:
 * 1. l'hash nel nome del file (sequenza esadecimale di almeno 8 caratteri tra due punti) viene sostituito da `…`
 *    (`dashboard.335a8e13e5e4e2676b13.js` → `dashboard.….js`);
 * 2. le dir intermedie vengono sostituite da `…`, a partire da quelle più vicine alla prima
 *    (`public/a/b/c/file.js` → `public/…/c/file.js` → `public/…/file.js`);
 * 3. viene tolta anche la prima dir (`…/file.js`);
 * 4. il nome del file viene accorciato al centro, mantenendo inizio ed estensione.
 *
 * @param {string} p - Percorso con separatore `/`
 * @param {number} max - Lunghezza massima
 * @returns {string}
 */
export function shortenMiddle(p, max) {
  if (p.length <= max) {
    return p;
  }

  // 1. hash nel nome del file
  const segments = p.split('/');
  segments[segments.length - 1] = segments.at(-1).replace(/\.[0-9a-f]{8,}(?=\.)/gi, '.…');
  let result = segments.join('/');
  if (result.length <= max) {
    return result;
  }

  // 2. dir intermedie
  const filename = segments.pop();
  if (segments.length > 1) {
    const first = segments.shift();
    while (segments.length) {
      segments.shift();
      result = [first, '…', ...segments, filename].join('/');
      if (result.length <= max) {
        return result;
      }
    }
  }

  // 3. anche la prima dir
  if (segments.length || result !== filename) {
    result = `…/${filename}`;
    if (result.length <= max) {
      return result;
    }
  }

  // 4. nome del file accorciato al centro
  const prefix = result.length > filename.length ? '…/' : '';
  const room = Math.max(max - prefix.length - 1, 2);
  const tail = Math.ceil(room / 2);
  return prefix + filename.slice(0, room - tail) + '…' + filename.slice(-tail);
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
   * Con `null` cancella la riga. Se la riga è più larga del terminale, il percorso `filePath` viene
   * accorciato nella parte centrale (vedi `shortenMiddle`).
   * @param {string|null} msg - Testo iniziale della riga (può contenere colori)
   * @param {string} [filePath] - Percorso del file, aggiunto dopo `msg` (default: '')
   */
  progress: (msg, filePath = '') => {
    if (!process.stdout.isTTY) {
      return;
    }
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    if (msg !== null) {
      const columns = (process.stdout.columns || 80) - 1;
      const room = columns - stripVTControlCharacters(msg).length - (filePath ? 1 : 0);
      const line = filePath ? `${msg} ${shortenMiddle(filePath, room)}` : msg;
      // ulteriore taglio di sicurezza se anche `msg` da solo eccede la larghezza
      process.stdout.write(stripVTControlCharacters(line).length > columns ? stripVTControlCharacters(line).slice(0, columns) : line);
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
    const text = `${msg}...`;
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


const execFileAsync = promisify(execFile);

/**
 * Sposta file nel cestino di sistema, senza dipendenze esterne:
 * - macOS: comando `trash` (macOS 14 e successivi), in alternativa Finder via `osascript` (i file restano ripristinabili)
 * - Linux: `gio trash`
 * - Windows: `Microsoft.VisualBasic.FileIO.FileSystem` via PowerShell
 * In caso di errore viene generata un'eccezione e i file restano al loro posto.
 * @param {string[]} files - Percorsi assoluti
 * @returns {Promise<void>}
 */
export async function moveToTrash(files) {
  if (!files.length) {
    return;
  }
  switch (process.platform) {
    case 'darwin':
      if (fs.existsSync('/usr/bin/trash')) {
        await execFileAsync('/usr/bin/trash', files);
      } else {
        const list = files.map(f => `POSIX file ${JSON.stringify(f)}`).join(', ');
        await execFileAsync('osascript', ['-e', `tell application "Finder" to delete {${list}}`]);
      }
      return;
    case 'linux':
      await execFileAsync('gio', ['trash', '--', ...files]);
      return;
    case 'win32': {
      // percorsi passati come variabile d'ambiente, così non vanno inseriti (ed eventualmente escapati) nello script
      const script = 'Add-Type -AssemblyName Microsoft.VisualBasic; '
        + '$env:FTP_SYNC_TRASH -split "`n" | ForEach-Object { '
        + '[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($_, \'OnlyErrorDialogs\', \'SendToRecycleBin\') }';
      await execFileAsync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], {
        env: { ...process.env, FTP_SYNC_TRASH: files.join('\n') },
      });
      return;
    }
    default:
      throw new Error(`cestino non supportato su ${process.platform}`);
  }
}

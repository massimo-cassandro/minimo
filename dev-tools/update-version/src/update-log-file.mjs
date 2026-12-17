import * as fs from 'fs';
import { params } from './params.mjs';

// prima riga di una voce del log: `* 1.2 (...)` (markdown) o `timestamp | version | ...` (txt)
const logEntryRegExp = /^(?:[*-] \d|\d{4}-\d{2}-\d{2}T[^|\n]*\|)/m;

// numero di versione della voce, in entrambi i formati
const getEntryVersion = entry =>
  entry.match(/^(?:[*-] |[^|\n]*\|\s*)(\d+(?:\.\d+)*)/)?.[1].split('.').map(Number) ?? [];

const compareVersions = (a, b) => {
  for(let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if(diff !== 0) { return diff; }
  }
  return 0;
};

/**
 * Inverte le voci dei log scritti dalle versioni precedenti dello strumento,
 * che aggiungevano le nuove righe in fondo (dalla più vecchia alla più recente).
 *
 * Il contenuto resta inalterato se la prima voce non è più vecchia dell'ultima, o se tra
 * le voci c'è altro testo (es. titoli di sezione), che l'inversione metterebbe fuori posto
 *
 * @param {string} content - Contenuto attuale del file di log
 * @returns {string} Contenuto con le voci dalla più recente alla più vecchia
 */
export function normalizeLogOrder(content) {
  const firstEntryIdx = content.search(logEntryRegExp);
  if(firstEntryIdx === -1) { return content; }

  const lines = content.slice(firstEntryIdx).trimEnd().split('\n'),
    entries = [];

  for(const line of lines) {
    if(logEntryRegExp.test(line)) {
      entries.push(line);

    } else if(line.trim() === '' || /^\s/.test(line)) {
      // righe vuote o rientrate: fanno parte della voce precedente
      entries[entries.length - 1] += '\n' + line;

    } else {
      return content;
    }
  }

  if(compareVersions(getEntryVersion(entries[0]), getEntryVersion(entries.at(-1))) >= 0) {
    return content;
  }

  return content.slice(0, firstEntryIdx) +
    entries.reverse().map(entry => entry.trimEnd()).join('\n') + '\n';
}

/**
 * Inserisce una nuova riga prima delle voci già presenti nel log, conservando
 * tutto ciò che le precede (titolo ed eventuale testo introduttivo)
 *
 * @param {string} content - Contenuto attuale del file di log
 * @param {string} row - Riga da inserire, senza a capo finale
 * @returns {string} Contenuto aggiornato
 */
export function insertLogRow(content, row) {
  const firstEntryIdx = content.search(logEntryRegExp);

  if(firstEntryIdx !== -1) {
    return content.slice(0, firstEntryIdx) + row + '\n' + content.slice(firstEntryIdx);
  }

  // nessuna voce presente: la riga va dopo il titolo, se c'è
  const header = content.trimEnd();
  return (header ? header + '\n\n' : '') + row + '\n';
}

export function updateLogFile() {

  if(params.logRow.fullText) {

    const content = fs.existsSync(params.logFile)
      ? fs.readFileSync(params.logFile, 'utf8')
      : (params.markdownLog ? '# Changelog\n' : '');

    fs.writeFileSync(params.logFile, insertLogRow(normalizeLogOrder(content), params.logRow.fullText));
  }
}

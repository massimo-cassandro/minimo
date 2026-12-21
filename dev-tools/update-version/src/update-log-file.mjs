import * as fs from 'fs';
import { params } from './params.mjs';

// prima riga di una voce del log, con il numero di versione nel primo gruppo valorizzato:
// `* 1.2 (...)` (markdown) o `timestamp | version | ...` (txt)
const logEntryRegExp = /^(?:[*-] (\d+(?:\.\d+)+)\S* \(|\d{4}-\d{2}-\d{2}T[^|]*\|\s*(\d+(?:\.\d+)*))/;

// riga che apre o chiude un blocco di testo (`---`)
const blockDelimiterRegExp = /^-{3,}\s*$/;

const isEntry = line => logEntryRegExp.test(line);
const isDelimiter = line => blockDelimiterRegExp.test(line);

const getEntryVersion = entry => {
  const [, mdVersion, txtVersion] = entry.match(logEntryRegExp);
  return (mdVersion ?? txtVersion).split('.').map(Number);
};

const compareVersions = (a, b) => {
  for(let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if(diff !== 0) { return diff; }
  }
  return 0;
};

/**
 * Cerca la fine del blocco di testo delimitato da `---` che inizia alla riga indicata.
 * Serve solo per il testo prima della prima voce, dove i `---` distinguono un blocco
 * dal testo introduttivo
 *
 * @param {string[]} lines - Righe del log
 * @param {number} startIdx - Indice della riga da esaminare
 * @returns {number} Indice della riga `---` di chiusura, -1 se alla riga indicata non inizia
 *   un blocco (un `---` seguito da una voce del log è un semplice separatore)
 */
function findBlockEnd(lines, startIdx) {
  if(!isDelimiter(lines[startIdx])) { return -1; }

  const endIdx = lines.findIndex((line, i) => i > startIdx && (isDelimiter(line) || isEntry(line)));
  return endIdx !== -1 && isDelimiter(lines[endIdx]) ? endIdx : -1;
}

/**
 * Cerca l'inizio dell'elenco, cioè la prima voce o il primo blocco delimitato da `---` dopo il titolo
 *
 * @param {string[]} lines - Righe del log
 * @returns {number} Indice della riga, -1 se non ci sono né voci né blocchi
 */
function findListStart(lines) {
  const firstEntryIdx = lines.findIndex(isEntry),
    titleIdx = lines.findIndex(line => /^# /.test(line)),
    searchFrom = firstEntryIdx !== -1 && titleIdx > firstEntryIdx ? 0 : titleIdx + 1;

  return lines.findIndex((line, i) => i >= searchFrom && (isEntry(line) || findBlockEnd(lines, i) !== -1));
}

/**
 * Inserisce una nuova riga prima delle voci già presenti nel log (e degli eventuali blocchi `---` in cima),
 * conservando tutto ciò che le precede (titolo ed eventuale testo introduttivo)
 *
 * @param {string} content - Contenuto attuale del file di log
 * @param {string} row - Riga da inserire, senza a capo finale
 * @returns {string} Contenuto aggiornato
 */
export function insertLogRow(content, row) {
  const lines = content.split('\n'),
    listStartIdx = findListStart(lines);

  if(listStartIdx !== -1) {
    // riga vuota prima di un blocco: senza, `---` renderebbe la voce un titolo markdown
    const newLines = isDelimiter(lines[listStartIdx]) ? [row, ''] : [row];
    return lines.toSpliced(listStartIdx, 0, ...newLines).join('\n');
  }

  // nessuna voce presente: la riga va dopo il titolo, se c'è
  const header = content.trimEnd();
  return (header ? header + '\n\n' : '') + row + '\n';
}

/**
 * Inverte le voci dei log scritti dalle versioni precedenti dello strumento,
 * che aggiungevano le nuove righe in fondo (dalla più vecchia alla più recente).
 *
 * Il testo tra una voce e la successiva è un blocco unico, che viene spostato per intero
 * e resta tra le stesse due voci. Fanno invece parte della voce le righe che la seguono
 * senza righe vuote in mezzo e quelle rientrate.
 *
 * Il contenuto resta inalterato se la prima voce non è più vecchia dell'ultima.
 * Ciò che precede la prima voce non viene mai spostato.
 *
 * @param {string} content - Contenuto attuale del file di log
 * @returns {string} Contenuto con le voci dalla più recente alla più vecchia
 */
export function normalizeLogOrder(content) {
  const lines = content.split('\n'),
    entries = lines.filter(isEntry);

  if(
    entries.length < 2 ||
    compareVersions(getEntryVersion(entries[0]), getEntryVersion(entries.at(-1))) >= 0
  ) {
    return content;
  }

  const firstEntryIdx = lines.findIndex(isEntry),
    items = []; // voci e blocchi, ciascuno con le proprie righe

  for(let i = firstEntryIdx; i < lines.length; i++) {
    const line = lines[i],
      lastItem = items.at(-1);

    if(isEntry(line)) {
      items.push({ isBlock: false, text: line });

    } else if(
      lastItem.isBlock ||
      line.trim() === '' ||
      /^\s/.test(line) ||
      (lines[i - 1].trim() !== '' && !isDelimiter(line))
    ) {
      lastItem.text += '\n' + line;

    } else {
      items.push({ isBlock: true, text: line });
    }
  }

  const list = items.reverse().reduce((text, item, i) => {
    const separator = i === 0 ? '' : (item.isBlock || items[i - 1].isBlock ? '\n\n' : '\n');
    return text + separator + item.text.trimEnd();
  }, '');

  return [...lines.slice(0, firstEntryIdx), list].join('\n') + '\n';
}

export function updateLogFile() {

  if(params.logRow.fullText) {

    const content = fs.existsSync(params.logFile)
      ? fs.readFileSync(params.logFile, 'utf8')
      : (params.markdownLog ? '# Changelog\n' : '');

    fs.writeFileSync(params.logFile, insertLogRow(normalizeLogOrder(content), params.logRow.fullText));
  }
}

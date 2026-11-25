/*
  File di stato: per ogni dir remota sincronizzata con `uniqueName: false`, registra hash e dimensione dei file
  caricati, per confrontarli al sync successivo.

  I file di stato sono salvati in `.ftp-sync-state/`, accanto al file di configurazione, uno per ogni
  combinazione host + dir remota.
*/

import * as fs from 'node:fs';
import * as path from 'node:path';


/** Nome della dir dei file di stato, creata accanto al file di configurazione */
export const STATE_DIRNAME = '.ftp-sync-state';


/**
 * Percorso del file di stato per una dir remota.
 * @param {string} stateDir - Dir dei file di stato
 * @param {string} host - Host remoto
 * @param {string} remoteAbs - Dir remota assoluta
 * @returns {string}
 */
export function stateFilePath(stateDir, host, remoteAbs) {
  const slug = `${host}${remoteAbs}`.replace(/[^\w.-]+/g, '_').replace(/_+$/, '');
  return path.join(stateDir, `${slug}.json`);
}


/**
 * Legge il file di stato. Restituisce null se non esiste o non è leggibile.
 * @param {string} file - Percorso del file di stato
 * @returns {Object<string, {hash: string, size: number}>|null}
 */
export function readState(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).files ?? null;
  } catch {
    return null;
  }
}


/**
 * Scrive il file di stato.
 * @param {string} file - Percorso del file di stato
 * @param {Object} meta - Dati descrittivi (host, remote)
 * @param {Object<string, {hash: string, size: number}>} files - Stato dei file
 * @returns {void}
 */
export function writeState(file, meta, files) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(file, JSON.stringify({ ...meta, updated: new Date().toISOString(), files: sorted }, null, 2));
}

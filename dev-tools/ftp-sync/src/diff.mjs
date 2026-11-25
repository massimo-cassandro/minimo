/*
  Calcolo delle differenze tra file locali e remoti di una dir.
*/

import * as path from 'node:path';

import { matchesAlwaysLoad } from './utils.mjs';


/**
 * @typedef {Object} Diff
 * @property {string[]} upload - File nuovi o modificati, da caricare per primi
 * @property {string[]} uploadLast - File `alwaysLoad`, da caricare dopo tutti gli altri
 * @property {string[]} unchanged - File invariati
 * @property {string[]} remove - File remoti non più presenti in locale, da cancellare alla fine
 * @property {string[]} createDirs - Dir remote da creare prima del caricamento (dalla meno profonda)
 * @property {string[]} removeDirs - Dir remote da rimuovere dopo le cancellazioni (dalla più profonda)
 * @property {Object<string, string>} reasons - Motivo del caricamento di ogni file di `upload` e `uploadLast`
 */


/**
 * Profondità di un percorso relativo.
 * @param {string} rel
 * @returns {number}
 */
const depth = rel => rel.split('/').length;


/**
 * Calcola le operazioni necessarie per allineare il remoto al locale.
 *
 * Con `uniqueName: true` si confrontano solo i nomi. Con `uniqueName: false` si confronta l'hash del file
 * locale con quello registrato nel file di stato all'ultimo caricamento, e la dimensione locale con quella
 * remota; in assenza di una voce nel file di stato si confronta solo la dimensione.
 *
 * @param {Object} params
 * @param {import('./local-files.mjs').LocalScan} params.local - File locali (con hash se `uniqueName: false`)
 * @param {import('./remote-files.mjs').RemoteScan} params.remote - File remoti
 * @param {Object<string, {hash: string, size: number}>|null} params.state - File di stato (default: null)
 * @param {boolean} params.uniqueName - Ogni file ha un hash nel nome (default: false)
 * @param {Array<string|RegExp>} params.alwaysLoad - File da caricare sempre (default: [])
 * @param {boolean} params.deleteRemote - Cancella i file remoti non presenti in locale (default: true)
 * @param {boolean} params.full - Ricarica tutto (default: false)
 * @returns {Diff}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * computeDiff({
 *   local: localScan, // file locali, OBBL
 *   remote: remoteScan, // file remoti, OBBL
 *   state: null, // file di stato, FAC
 *   uniqueName: false, // confronto solo per nome, FAC
 *   alwaysLoad: [], // file da caricare sempre, FAC
 *   deleteRemote: true, // cancellazione dei file remoti obsoleti, FAC
 *   full: false, // ricarica tutto, FAC
 * });
 */
export function computeDiff({
  local,
  remote,
  state = null,
  uniqueName = false,
  alwaysLoad = [],
  deleteRemote = true,
  full = false,
}) {
  const upload = [];
  const uploadLast = [];
  const unchanged = [];
  const remove = [];
  const reasons = {};

  for (const [rel, localFile] of local.files) {
    if (matchesAlwaysLoad(rel, alwaysLoad)) {
      uploadLast.push(rel);
      reasons[rel] = 'alwaysLoad';
      continue;
    }

    const remoteFile = remote.files.get(rel);
    let reason = null;

    if (!remoteFile) {
      reason = 'nuovo';
    } else if (full) {
      reason = 'ricarica completa (--full)';
    } else if (!uniqueName) {
      const saved = state?.[rel];
      if (remoteFile.size !== localFile.size) {
        reason = `dimensione diversa (locale ${localFile.size}, remoto ${remoteFile.size})`;
      } else if (saved && saved.hash !== localFile.hash) {
        reason = 'contenuto modificato';
      }
    }

    if (reason) {
      upload.push(rel);
      reasons[rel] = reason;
    } else {
      unchanged.push(rel);
    }
  }

  if (deleteRemote) {
    for (const rel of remote.files.keys()) {
      if (!local.files.has(rel)) {
        remove.push(rel);
      }
    }
  }

  // dir remote da creare: tutte le dir intermedie dei file da caricare non presenti sul remoto
  const createSet = new Set();
  for (const rel of [...upload, ...uploadLast]) {
    let dir = path.posix.dirname(rel);
    while (dir !== '.' && !remote.dirs.has(dir)) {
      createSet.add(dir);
      dir = path.posix.dirname(dir);
    }
  }
  const createDirs = [...createSet].sort((a, b) => depth(a) - depth(b));

  // dir remote da rimuovere: non presenti in locale e che, dopo le cancellazioni, restano vuote
  const removeDirs = [];
  if (deleteRemote) {
    const removing = new Set(remove);
    const remaining = [
      ...[...remote.files.keys()].filter(rel => !removing.has(rel)),
      ...remote.ignoredPaths,
    ];
    for (const dir of remote.dirs) {
      if (local.dirs.has(dir) || remaining.some(rel => rel.startsWith(dir + '/'))) {
        continue;
      }
      removeDirs.push(dir);
    }
    removeDirs.sort((a, b) => depth(b) - depth(a));
  }

  return { upload, uploadLast, unchanged, remove, createDirs, removeDirs, reasons };
}

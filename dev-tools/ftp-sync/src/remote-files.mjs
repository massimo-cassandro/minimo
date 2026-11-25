/*
  Elenco ricorsivo dei file remoti, tramite il trasporto in uso.
*/

import { matchesIgnore } from './utils.mjs';


/**
 * @typedef {Object} RemoteScan
 * @property {Map<string, {size: number}>} files - File, indicizzati per percorso relativo (separatore `/`)
 * @property {Set<string>} dirs - Sottodirectory (percorsi relativi)
 * @property {string[]} ignoredPaths - Elementi remoti ignorati (non vengono mai cancellati)
 */


/**
 * Elenco ricorsivo di file e dir remoti sotto `rootAbs`, esclusi quelli che corrispondono a `ignore`.
 * I link simbolici remoti non vengono considerati.
 *
 * @param {import('./transports/index.mjs').Transport} transport - Trasporto connesso
 * @param {string} rootAbs - Dir remota assoluta
 * @param {Array<string|RegExp>} ignore - Pattern da ignorare
 * @returns {Promise<RemoteScan>}
 */
export async function scanRemote(transport, rootAbs, ignore) {
  const files = new Map();
  const dirs = new Set();
  const ignoredPaths = [];

  async function walk(absDir, relDir) {
    const entries = await transport.list(absDir);

    for (const entry of entries) {
      if (entry.name === '.' || entry.name === '..') {
        continue;
      }
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (matchesIgnore(rel, ignore)) {
        ignoredPaths.push(rel);
        continue;
      }
      if (entry.type === 'dir') {
        dirs.add(rel);
        await walk(`${absDir}/${entry.name}`, rel);
      } else if (entry.type === 'file') {
        files.set(rel, { size: entry.size });
      }
    }
  }

  await walk(rootAbs.replace(/\/+$/, ''), '');
  return { files, dirs, ignoredPaths };
}


/**
 * Scansione vuota, per le dir remote che non esistono ancora (`createRemote: true`).
 * @returns {RemoteScan}
 */
export function emptyRemoteScan() {
  return { files: new Map(), dirs: new Set(), ignoredPaths: [] };
}

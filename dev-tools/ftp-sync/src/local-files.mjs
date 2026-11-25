/*
  Elenco dei file locali e calcolo degli hash.
*/

import * as fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import * as path from 'node:path';

import { matchesIgnore } from './utils.mjs';


/**
 * @typedef {Object} LocalFile
 * @property {string} abs - Percorso assoluto
 * @property {number} size - Dimensione in byte
 * @property {string} [hash] - sha256 del contenuto (solo per le dir con `uniqueName: false`)
 */

/**
 * @typedef {Object} LocalScan
 * @property {Map<string, LocalFile>} files - File, indicizzati per percorso relativo (separatore `/`)
 * @property {Set<string>} dirs - Sottodirectory (percorsi relativi)
 * @property {number} ignored - Numero di elementi ignorati (una dir ignorata conta uno)
 * @property {string[]} ignoredPaths - Elementi ignorati (percorsi relativi)
 */


/**
 * Elenco ricorsivo di file e dir sotto `rootDir`, esclusi quelli che corrispondono a `ignore`.
 * I link simbolici vengono seguiti; quelli non risolvibili vengono ignorati.
 *
 * @param {string} rootDir - Dir locale assoluta
 * @param {Array<string|RegExp>} ignore - Pattern da ignorare
 * @returns {Promise<LocalScan>}
 */
export async function scanLocal(rootDir, ignore) {
  const files = new Map();
  const dirs = new Set();
  const ignoredPaths = [];

  async function walk(absDir, relDir) {
    const entries = await fs.readdir(absDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (matchesIgnore(rel, ignore)) {
        ignoredPaths.push(rel);
        continue;
      }

      const abs = path.join(absDir, entry.name);
      let isDir = entry.isDirectory();
      let isFile = entry.isFile();

      if (entry.isSymbolicLink()) {
        const stat = await fs.stat(abs).catch(() => null);
        if (!stat) {
          ignoredPaths.push(rel);
          continue;
        }
        isDir = stat.isDirectory();
        isFile = stat.isFile();
      }

      if (isDir) {
        dirs.add(rel);
        await walk(abs, rel);
      } else if (isFile) {
        const stat = await fs.stat(abs);
        files.set(rel, { abs, size: stat.size });
      }
    }
  }

  await walk(rootDir, '');
  return { files, dirs, ignored: ignoredPaths.length, ignoredPaths };
}


/**
 * sha256 del contenuto di un file.
 * @param {string} abs - Percorso assoluto
 * @returns {Promise<string>}
 */
export function hashFile(abs) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    createReadStream(abs)
      .on('error', reject)
      .on('data', chunk => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')));
  });
}


/**
 * Calcola e assegna l'hash a tutti i file dell'elenco.
 * @param {Map<string, LocalFile>} files
 * @returns {Promise<void>}
 */
export async function hashAll(files) {
  for (const file of files.values()) {
    file.hash = await hashFile(file.abs);
  }
}

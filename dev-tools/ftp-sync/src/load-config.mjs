/*
  Caricamento, validazione e risoluzione del file di configurazione.
*/

import process from 'node:process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

import { DEFAULT_IGNORE, expandHome, suggest } from './utils.mjs';


/**
 * @typedef {Object} ResolvedPath
 * @property {string} name - Nome per log e messaggi
 * @property {string} label - Nome per i messaggi di avanzamento: `name` se indicato in configurazione, altrimenti `remote`
 * @property {string} local - Percorso locale, come indicato in configurazione
 * @property {string} localAbs - Percorso locale assoluto
 * @property {string} remote - Percorso remoto relativo a `remotePath`
 * @property {string} remoteJoined - `remotePath` + `remote` (assoluto solo se `remotePath` lo è)
 * @property {boolean} uniqueName - Ogni file ha un hash nel nome
 * @property {Array<string|RegExp>} alwaysLoad - File da caricare sempre
 * @property {Array<string|RegExp>} ignore - Pattern da ignorare (inclusi quelli predefiniti)
 * @property {boolean} deleteRemote - Cancella i file remoti non presenti in locale
 * @property {boolean} createRemote - Crea la dir remota se non esiste
 */

/**
 * @typedef {Object} FtpSyncResolvedConfig
 * @property {'ftp'|'ftps'|'sftp'} protocol
 * @property {string} host
 * @property {number} port
 * @property {string} user
 * @property {string} [password]
 * @property {string} [privateKey] - Percorso assoluto
 * @property {string} [passphrase]
 * @property {boolean|'implicit'} secure
 * @property {Object} [secureOptions]
 * @property {string} remotePath
 * @property {string} projectRoot - Percorso assoluto
 * @property {string} ftpSyncDir - Dir di lavoro di ftp-sync (file di stato, log), percorso assoluto
 * @property {number} timeout
 * @property {number} maxLogFiles - Numero di log delle esecuzioni reali da conservare (0 = tutti)
 * @property {boolean} dryRun - Simulazione
 * @property {boolean} confirm - Chiede la scelta delle dir e la conferma finale prima del caricamento
 * @property {import('./typedefs.mjs').FtpSyncHook} [preSync] - Eseguita prima della connessione
 * @property {import('./typedefs.mjs').FtpSyncHook} [postSync] - Eseguita al termine, anche in caso di errore
 * @property {ResolvedPath[]} paths
 */


const PROTOCOLS = ['ftp', 'ftps', 'sftp'];

/** Dir di lavoro di ftp-sync (file di stato, log e, se non indicato altrimenti, file di configurazione), relativa a projectRoot */
export const DEFAULT_FTP_SYNC_DIR = '_private/ftp-sync';

const ROOT_KEYS = [
  'protocol', 'host', 'port', 'user', 'password', 'privateKey', 'passphrase', 'secure', 'secureOptions',
  'remotePath', 'projectRoot', 'ftpSyncDir', 'alwaysLoad', 'ignore', 'deleteRemote', 'createRemote', 'timeout', 'maxLogFiles', 'dryRun', 'confirm', 'preSync', 'postSync', 'paths',
];

const PATH_KEYS = ['name', 'local', 'remote', 'uniqueName', 'alwaysLoad', 'ignore', 'deleteRemote', 'createRemote'];


/**
 * Messaggio per una chiave non riconosciuta, con l'eventuale suggerimento.
 * @param {string} where
 * @param {string} key
 * @param {string[]} known
 * @returns {string}
 */
function unknownKey(where, key, known) {
  const hint = suggest(key, known);
  return `${where}: chiave '${key}' non riconosciuta${hint ? ` (forse '${hint}'?)` : ''}`;
}


/**
 * true se il valore è un array di stringhe e/o RegExp.
 * @param {*} value
 * @returns {boolean}
 */
const isPatternList = value => Array.isArray(value) && value.every(v => typeof v === 'string' || v instanceof RegExp);


/**
 * Risale da `dir` fino alla prima dir che contiene `package.json`.
 * @param {string} dir - Dir di partenza (assoluta)
 * @returns {string|null}
 */
function findPackageRoot(dir) {
  let current = dir;
  while (true) {
    if (fs.existsSync(path.join(current, 'package.json'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
}


/**
 * Valida e risolve la configurazione grezza.
 *
 * @param {Object} raw - Oggetto esportato dal file di configurazione
 * @param {string} configPath - Percorso assoluto del file di configurazione
 * @returns {{config: FtpSyncResolvedConfig|null, errors: string[]}}
 */
export function resolveConfig(raw, configPath) {
  const errors = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { config: null, errors: ['il file di configurazione deve esportare (export default) un oggetto'] };
  }

  for (const key of Object.keys(raw)) {
    if (!ROOT_KEYS.includes(key)) {
      errors.push(unknownKey('configurazione', key, ROOT_KEYS));
    }
  }

  // connessione
  const protocol = raw.protocol;
  if (!PROTOCOLS.includes(protocol)) {
    errors.push(`'protocol' mancante o non valido (valori ammessi: ${PROTOCOLS.map(p => `'${p}'`).join(', ')})`);
  }

  for (const key of ['host', 'user', 'remotePath']) {
    if (typeof raw[key] !== 'string' || !raw[key].trim()) {
      errors.push(`'${key}' mancante o non valido (stringa obbligatoria)`);
    }
  }

  for (const key of ['password', 'privateKey', 'passphrase', 'projectRoot', 'ftpSyncDir']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') {
      errors.push(`'${key}' deve essere una stringa`);
    }
  }

  if (raw.port !== undefined && !(Number.isInteger(raw.port) && raw.port > 0)) {
    errors.push('\'port\' deve essere un numero intero positivo');
  }

  if (raw.timeout !== undefined && !(typeof raw.timeout === 'number' && raw.timeout > 0)) {
    errors.push('\'timeout\' deve essere un numero positivo (millisecondi)');
  }

  if (raw.maxLogFiles !== undefined && !(Number.isInteger(raw.maxLogFiles) && raw.maxLogFiles >= 0)) {
    errors.push('\'maxLogFiles\' deve essere un numero intero positivo (0 = nessuna eliminazione)');
  }

  let privateKey;
  if (protocol === 'sftp') {
    if (raw.privateKey) {
      privateKey = path.resolve(path.dirname(configPath), expandHome(raw.privateKey));
      if (!fs.existsSync(privateKey)) {
        errors.push(`'privateKey': file non trovato (${privateKey})`);
      }
    }
    if (!raw.password && !raw.privateKey && !process.env.SSH_AUTH_SOCK) {
      errors.push('sftp: serve \'password\' o \'privateKey\' (oppure un agent SSH attivo, SSH_AUTH_SOCK)');
    }
    if (raw.secure !== undefined || raw.secureOptions !== undefined) {
      errors.push('\'secure\' e \'secureOptions\' valgono solo per ftps');
    }
  } else if (PROTOCOLS.includes(protocol)) {
    if (typeof raw.password !== 'string' || !raw.password) {
      errors.push(`'password' obbligatoria con ${protocol} (se letta da process.env, verifica che la variabile sia impostata)`);
    }
    if (raw.privateKey !== undefined || raw.passphrase !== undefined) {
      errors.push('\'privateKey\' e \'passphrase\' valgono solo per sftp');
    }
    if (protocol === 'ftp' && (raw.secure !== undefined || raw.secureOptions !== undefined)) {
      errors.push('\'secure\' e \'secureOptions\' valgono solo per ftps (con ftp la connessione non è cifrata)');
    }
    if (raw.secure !== undefined && raw.secure !== true && raw.secure !== 'implicit') {
      errors.push('\'secure\' deve essere true o \'implicit\'');
    }
  }

  // opzioni comuni
  for (const key of ['alwaysLoad', 'ignore']) {
    if (raw[key] !== undefined && !isPatternList(raw[key])) {
      errors.push(`'${key}' deve essere un array di stringhe e/o RegExp`);
    }
  }
  for (const key of ['deleteRemote', 'createRemote', 'dryRun', 'confirm']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'boolean') {
      errors.push(`'${key}' deve essere true o false`);
    }
  }

  for (const key of ['preSync', 'postSync']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'function') {
      errors.push(`'${key}' deve essere una funzione (anche async)`);
    }
  }

  // root del progetto
  let projectRoot = null;
  if (typeof raw.projectRoot === 'string') {
    projectRoot = path.resolve(path.dirname(configPath), expandHome(raw.projectRoot));
    if (!fs.existsSync(projectRoot)) {
      errors.push(`'projectRoot': dir non trovata (${projectRoot})`);
    }
  } else if (raw.projectRoot === undefined) {
    projectRoot = findPackageRoot(path.dirname(configPath));
    if (!projectRoot) {
      errors.push('\'projectRoot\' non indicato e nessun package.json trovato risalendo dalla dir del file di configurazione');
    }
  }

  // dir di lavoro di ftp-sync
  if (typeof raw.ftpSyncDir === 'string' && !raw.ftpSyncDir.trim()) {
    errors.push('\'ftpSyncDir\' non può essere vuoto');
  }
  const ftpSyncDir = projectRoot
    ? path.resolve(projectRoot, expandHome(typeof raw.ftpSyncDir === 'string' && raw.ftpSyncDir.trim() ? raw.ftpSyncDir : DEFAULT_FTP_SYNC_DIR))
    : '';

  const defaults = {
    alwaysLoad: isPatternList(raw.alwaysLoad) ? raw.alwaysLoad : [],
    ignore: isPatternList(raw.ignore) ? raw.ignore : [],
    deleteRemote: raw.deleteRemote ?? true,
    createRemote: raw.createRemote ?? true,
  };

  // paths
  const paths = [];
  if (!Array.isArray(raw.paths) || !raw.paths.length) {
    errors.push('\'paths\' mancante o vuoto (array di oggetti { local, remote, ... })');

  } else {
    const names = new Set();

    raw.paths.forEach((item, idx) => {
      const where = `paths[${idx}]`;

      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${where}: deve essere un oggetto`);
        return;
      }

      for (const key of Object.keys(item)) {
        if (!PATH_KEYS.includes(key)) {
          errors.push(unknownKey(where, key, PATH_KEYS));
        }
      }

      if (typeof item.local !== 'string' || !item.local.trim()) {
        errors.push(`${where}: 'local' mancante o non valido (stringa obbligatoria)`);
        return;
      }
      for (const key of ['name', 'remote']) {
        if (item[key] !== undefined && typeof item[key] !== 'string') {
          errors.push(`${where}: '${key}' deve essere una stringa`);
        }
      }
      for (const key of ['uniqueName', 'deleteRemote', 'createRemote']) {
        if (item[key] !== undefined && typeof item[key] !== 'boolean') {
          errors.push(`${where}: '${key}' deve essere true o false`);
        }
      }
      for (const key of ['alwaysLoad', 'ignore']) {
        if (item[key] !== undefined && !isPatternList(item[key])) {
          errors.push(`${where}: '${key}' deve essere un array di stringhe e/o RegExp`);
        }
      }

      const name = typeof item.name === 'string' && item.name ? item.name : item.local;
      if (names.has(name)) {
        errors.push(`${where}: nome '${name}' duplicato (usa 'name' per distinguere le dir)`);
      }
      names.add(name);

      const remote = typeof item.remote === 'string' ? item.remote : item.local.split(path.sep).join('/');
      const remoteJoined = path.posix.normalize(path.posix.join(raw.remotePath ?? '', remote)).replace(/\/+$/, '');

      if (['', '.', '/', '..'].includes(remoteJoined) || remoteJoined.startsWith('../')) {
        errors.push(`${where}: la dir remota risultante ('${remoteJoined || '/'}') non è ammessa: deve essere una sottodir, non la root`);
      }

      paths.push({
        name,
        label: typeof item.name === 'string' && item.name ? item.name : remote,
        local: item.local,
        localAbs: projectRoot ? path.resolve(projectRoot, expandHome(item.local)) : '',
        remote,
        remoteJoined,
        uniqueName: item.uniqueName ?? false,
        alwaysLoad: isPatternList(item.alwaysLoad) ? item.alwaysLoad : defaults.alwaysLoad,
        ignore: [...DEFAULT_IGNORE, ...(isPatternList(item.ignore) ? item.ignore : defaults.ignore)],
        deleteRemote: item.deleteRemote ?? defaults.deleteRemote,
        createRemote: item.createRemote ?? defaults.createRemote,
      });
    });
  }

  if (errors.length) {
    return { config: null, errors };
  }

  return {
    config: {
      protocol,
      host: raw.host,
      port: raw.port ?? (protocol === 'sftp' ? 22 : 21),
      user: raw.user,
      password: raw.password,
      privateKey,
      passphrase: raw.passphrase,
      secure: protocol === 'ftps' ? (raw.secure ?? true) : false,
      secureOptions: raw.secureOptions,
      remotePath: raw.remotePath,
      projectRoot,
      ftpSyncDir,
      timeout: raw.timeout ?? 30000,
      maxLogFiles: raw.maxLogFiles ?? 5,
      dryRun: raw.dryRun ?? false,
      confirm: raw.confirm ?? true,
      preSync: raw.preSync,
      postSync: raw.postSync,
      paths,
    },
    errors,
  };
}


/**
 * Importa e risolve il file di configurazione.
 * @param {string} configPath - Percorso assoluto del file di configurazione
 * @returns {Promise<{config: FtpSyncResolvedConfig|null, errors: string[]}>}
 */
export async function loadConfig(configPath) {
  let mod;
  try {
    mod = await import(pathToFileURL(configPath).href);
  } catch (err) {
    return { config: null, errors: [`errore nel caricamento del file di configurazione: ${err.message}`] };
  }
  return resolveConfig(mod.default, configPath);
}

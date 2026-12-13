/*
  Caricamento del trasporto in base al protocollo.

  I pacchetti esterni (`basic-ftp`, `ssh2-sftp-client`) sono dipendenze di minimo, installate insieme al pacchetto:
  vengono importati solo quando servono, in base al protocollo.
*/

/**
 * @typedef {Object} RemoteEntry
 * @property {string} name - Nome del file o della dir
 * @property {'file'|'dir'|'other'} type - Tipo
 * @property {number} size - Dimensione in byte
 */

/**
 * Interfaccia comune dei trasporti. Tutti i percorsi remoti sono assoluti.
 * @typedef {Object} Transport
 * @property {() => Promise<void>} connect - Apre la connessione
 * @property {() => Promise<string>} home - Dir remota di partenza dopo il login
 * @property {(dir: string) => Promise<boolean>} isDir - true se la dir remota esiste
 * @property {(dir: string) => Promise<RemoteEntry[]>} list - Contenuto di una dir remota
 * @property {(dir: string) => Promise<void>} ensureDir - Crea la dir remota (e le intermedie) se non esiste
 * @property {(local: string, remote: string) => Promise<void>} upload - Carica un file
 * @property {(remote: string) => Promise<void>} remove - Cancella un file
 * @property {(dir: string) => Promise<void>} removeEmptyDir - Rimuove una dir vuota
 * @property {() => Promise<void>} close - Chiude la connessione
 */


/** Pacchetto richiesto per ogni protocollo */
const PACKAGES = {
  ftp: 'basic-ftp',
  ftps: 'basic-ftp',
  sftp: 'ssh2-sftp-client',
};


/**
 * Crea il trasporto per il protocollo indicato in configurazione.
 * @param {import('../load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @returns {Promise<Transport>}
 * @throws {Error} Se il pacchetto richiesto non è stato trovato
 */
export async function createTransport(config) {
  const pkg = PACKAGES[config.protocol];
  let lib;
  try {
    lib = await import(pkg);
  } catch (err) {
    if (err.code === 'ERR_MODULE_NOT_FOUND' && err.message.includes(pkg)) {
      throw new Error(`Il protocollo '${config.protocol}' richiede il pacchetto '${pkg}', non trovato.\n  È una dipendenza di @massimo-cassandro/minimo: prova a reinstallare i pacchetti (npm i)`, { cause: err });
    }
    throw err;
  }

  if (config.protocol === 'sftp') {
    const { sftpTransport } = await import('./sftp.mjs');
    return sftpTransport(lib.default, config);
  }

  const { ftpTransport } = await import('./ftp.mjs');
  return ftpTransport(lib, config);
}

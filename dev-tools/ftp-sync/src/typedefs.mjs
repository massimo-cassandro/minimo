/*
  Tipi JSDoc del file di configurazione di ftp-sync, per l'autocompletamento in VSCode:

  /** @type {import('@massimo-cassandro/minimo/dev-tools/ftp-sync/src/typedefs.mjs').FtpSyncConfig} *\/
  export default { ... };
*/

/**
 * Dir da sincronizzare.
 * @typedef {Object} FtpSyncPath
 * @property {string} local - Percorso locale, relativo a `projectRoot`
 * @property {string} [name] - Nome per log e messaggi (default: local)
 * @property {string} [remote] - Percorso remoto, relativo a `remotePath` (default: uguale a local)
 * @property {boolean} [uniqueName] - Ogni file ha un hash nel nome: si confrontano solo i nomi (default: false)
 * @property {Array<string|RegExp>} [alwaysLoad] - Ridefinisce `alwaysLoad` per questa dir
 * @property {Array<string|RegExp>} [ignore] - Ridefinisce `ignore` per questa dir
 * @property {boolean} [deleteRemote] - Ridefinisce `deleteRemote` per questa dir
 * @property {boolean} [createRemote] - Ridefinisce `createRemote` per questa dir
 */

/**
 * Funzione eseguita prima (`preSync`) o dopo (`postSync`) la sincronizzazione, anche async.
 * Un errore generato da `preSync` ferma la sincronizzazione; un errore di `postSync` viene segnalato
 * e rende non nullo il codice di uscita.
 * @callback FtpSyncHook
 * @param {Object} ctx
 * @param {import('./load-config.mjs').FtpSyncResolvedConfig} ctx.config - Configurazione risolta
 * @param {boolean} ctx.dryRun - Simulazione
 * @param {number} [ctx.exitCode] - Solo postSync: codice di uscita della sincronizzazione (0 = riuscita)
 * @param {{info: Function, warn: Function, error: Function}} ctx.logger - Output
 * @returns {void|Promise<void>}
 */

/**
 * Configurazione di ftp-sync.
 * @typedef {Object} FtpSyncConfig
 * @property {'ftp'|'ftps'|'sftp'} protocol - Protocollo
 * @property {string} host - Host remoto
 * @property {number} [port] - Porta (default: 21 per ftp/ftps, 22 per sftp)
 * @property {string} user - Utente
 * @property {string} [password] - Password (obbligatoria con ftp/ftps)
 * @property {string} [privateKey] - Solo sftp: percorso della chiave privata, `~` ammesso
 * @property {string} [passphrase] - Solo sftp: passphrase della chiave privata
 * @property {true|'implicit'} [secure] - Solo ftps: FTPS esplicito o implicito (default: true)
 * @property {import('node:tls').ConnectionOptions} [secureOptions] - Solo ftps: opzioni TLS
 * @property {string} remotePath - Dir remota di base
 * @property {string} [projectRoot] - Root del progetto, `~` ammesso (default: prima dir con package.json risalendo dal file di configurazione)
 * @property {string} [ftpSyncDir] - Dir in cui vengono salvati file di stato e log, relativa a projectRoot, `~` ammesso; è anche la dir in cui viene cercato il file di configurazione se non indicato con `--config` (default: '_private/ftp-sync')
 * @property {Array<string|RegExp>} [alwaysLoad] - File caricati sempre, dopo tutti gli altri (default: [])
 * @property {Array<string|RegExp>} [ignore] - File/dir da ignorare, oltre a .DS_Store e Thumbs.db (default: [])
 * @property {boolean} [deleteRemote] - Cancella i file remoti non presenti in locale (default: true)
 * @property {boolean} [createRemote] - Crea le dir remote mancanti invece di fermarsi con errore (default: true)
 * @property {number} [timeout] - Timeout in ms (default: 30000)
 * @property {number} [maxLogFiles] - Numero di log delle esecuzioni reali da conservare (sottodir `log/` di ftpSyncDir): i più vecchi vengono spostati nel cestino; 0 = nessuna eliminazione (default: 5)
 * @property {boolean} [dryRun] - Simulazione: nessuna modifica sul remoto, dettaglio delle operazioni in ftp-sync-dry-run.log.md (in ftpSyncDir); `--dry-run` / `--no-dry-run` da riga di comando hanno la precedenza (default: false)
 * @property {boolean} [confirm] - Chiede la scelta delle dir e la conferma finale prima del caricamento; con `false` le operazioni vengono eseguite subito, come con `--yes` (anche in simulazione) (default: true)
 * @property {FtpSyncHook} [preSync] - Eseguita subito prima della connessione, dopo la scelta delle dir e le verifiche locali (es. attivazione di una VPN); non eseguita se l'operazione viene annullata prima
 * @property {FtpSyncHook} [postSync] - Eseguita al termine, se è stato raggiunto il punto di esecuzione di preSync, anche in caso di errore, interruzione o simulazione (es. disattivazione della VPN)
 * @property {FtpSyncPath[]} paths - Dir da sincronizzare
 */

export {};

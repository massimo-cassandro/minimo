/*
  Template del file di configurazione, creato con `npx ftp-sync init` o quando il file non viene trovato.
*/

export const configTemplate = `// Configurazione di ftp-sync (https://github.com/massimo-cassandro/minimo/tree/main/dev-tools/ftp-sync)
// ATTENZIONE: questo file contiene credenziali, la sua dir deve essere esclusa da git (.gitignore)

/** @type {import('@massimo-cassandro/minimo/dev-tools/ftp-sync/src/typedefs.mjs').FtpSyncConfig} */
export default {
  protocol: 'sftp', // 'ftp' | 'ftps' | 'sftp'
  host: 'ftp.example.com',
  // port: 21, // default: 21 (ftp/ftps), 22 (sftp)
  user: 'utente',
  password: '', // oppure process.env.FTP_PASSWORD
  // privateKey: '~/.ssh/id_ed25519', // solo sftp, in alternativa alla password
  // passphrase: '', // solo sftp, passphrase della chiave privata
  // secure: true, // solo ftps: true (FTPS esplicito, default) | 'implicit'
  // secureOptions: { rejectUnauthorized: false }, // solo ftps: opzioni TLS (es. certificato non valido per l'host)

  remotePath: '/public_html', // dir remota di base
  // projectRoot: '~/Sites/progetto', // default: prima dir con package.json risalendo da questo file
  // ftpSyncDir: '_private/ftp-sync', // dir per file di stato e log, relativa a projectRoot (default: '_private/ftp-sync')

  alwaysLoad: ['manifest.json', /\\.html$/], // file caricati sempre, dopo tutti gli altri
  ignore: [/\\.map$/], // nomi esatti di file/dir o RegExp sul percorso relativo (.DS_Store e Thumbs.db sono sempre ignorati)
  deleteRemote: true, // cancella i file remoti non presenti in locale
  createRemote: true, // crea le dir remote mancanti invece di fermarsi con errore
  // timeout: 30000, // ms
  // maxLogFiles: 5, // log delle esecuzioni reali da conservare, i più vecchi vanno nel cestino (0 = tutti) (default: 5)
  // confirm: true, // false: nessuna conferma prima del caricamento, come con --yes (default: true)
  dryRun: true, // simulazione: nessuna modifica sul remoto, dettaglio in ftp-sync-dry-run.log.md, in ftpSyncDir (togliere dopo le verifiche)

  // preSync / postSync: funzioni (anche async) eseguite prima della connessione e al termine (anche in caso
  // di errore), es. per attivare e disattivare una VPN. Ricevono { config, dryRun, logger } (postSync anche exitCode)
  // preSync: async () => { execFileSync('scutil', ['--nc', 'start', 'VPN']); },
  // postSync: async () => { execFileSync('scutil', ['--nc', 'stop', 'VPN']); },

  paths: [
    {
      name: 'build', // nome per log e messaggi (default: local)
      local: 'public/build', // relativo a projectRoot
      remote: 'build', // relativo a remotePath (default: uguale a local)
      uniqueName: true, // ogni file ha un hash nel nome: si confrontano solo i nomi (default: false)
      // alwaysLoad, ignore, deleteRemote, createRemote: ridefinibili per singola dir
    },
  ],
};
`;

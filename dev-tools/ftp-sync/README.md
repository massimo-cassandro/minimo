# ftp-sync

Sincronizza una o più dir del progetto con un server remoto via FTP, FTPS o SFTP: carica i file nuovi o modificati, cancella dal remoto quelli non più presenti in locale, e alla fine mostra un report per ogni dir.

## Installazione

ftp-sync fa parte di `@massimo-cassandro/minimo` e non richiede installazioni aggiuntive: i pacchetti usati per il trasporto (`basic-ftp` per ftp e ftps, `ssh2-sftp-client` per sftp) sono dipendenze di minimo e vengono installati insieme al pacchetto.

## Utilizzo

```bash
npx ftp-sync init                       # crea il file di configurazione di esempio
npx ftp-sync                            # usa ./_private/ftp-sync/ftp-config.mjs
npx ftp-sync --config path/to/config.mjs
```

Lo script si lancia normalmente dalla root del progetto.

`init` senza `--config` crea il file di configurazione in `./_private/ftp-sync/ftp-config.mjs` se esiste la dir `_private/` (la dir `ftp-sync/` viene creata se manca); se `_private/` non esiste, mostra un avviso e crea il file nella root del progetto (`./ftp-config.mjs`), che andrà poi indicato con `--config`. Con `--config` il file viene creato nel percorso indicato. In ogni caso, se il file esiste già lo script si ferma con un errore.

| Opzione | Descrizione |
|---|---|
| `--config <path>` | File di configurazione (default: `./_private/ftp-sync/ftp-config.mjs`) |
| `--dry-run` | Simulazione: mostra le operazioni senza eseguirle e ne scrive il dettaglio in `ftp-sync-dry-run.log.md` |
| `--no-dry-run` | Esecuzione reale anche con `dryRun: true` nel file di configurazione |
| `--only <nomi>` | Sincronizza solo le dir indicate (valori di `name`, separati da virgola) |
| `--full` | Ignora il file di stato e ricarica tutti i file |
| `-y`, `--yes` | Nessuna conferma, anche in simulazione; necessario senza terminale interattivo (es. script, CI). Stesso effetto di `confirm: false` nel file di configurazione |
| `-v`, `--verbose` | Elenca ogni file |
| `-h`, `--help` | Aiuto |

Da aggiungere eventualmente agli script di `package.json`:

```json
{
  "scripts": {
    "deploy": "npx ftp-sync",
    "deploy (simulazione)": "npx ftp-sync --dry-run"
  }
}
```

## Funzionamento

1. Viene caricato e validato il file di configurazione. Se non esiste, lo script propone di crearne uno di esempio. Tutti gli errori (parametri mancanti, tipi errati, chiavi non riconosciute, con il suggerimento del nome corretto) vengono mostrati insieme.
2. Con più dir in `paths` viene chiesto, per ciascuna, se sincronizzarla (anche in simulazione), **prima** di qualsiasi lettura locale o remota: le dir escluse non vengono analizzate, così da non perdere tempo con il loro listing. `Invio`/`y`/`Y` conferma, `n`/`N` salta la dir, `ESC` annulla tutto, `CTRL-C` interrompe. La domanda non viene posta con `--yes` (o `confirm: false`), con `--only` (le dir sono già scelte) o se `paths` contiene una sola dir.
3. Controlli preliminari su **tutte** le dir selezionate, prima di qualsiasi modifica:
   - le dir locali e remote devono esistere (le remote mancanti vengono create, salvo `createRemote: false`);
   - la dir remota risultante non può essere la root (`/`);
   - una dir locale vuota (o con soli file ignorati) blocca lo script se `deleteRemote` è attivo: il sync cancellerebbe tutto il contenuto remoto (caso tipico: build fallita o non eseguita).
4. Per ogni dir viene mostrato il riepilogo delle operazioni previste (dir da creare, file da caricare, file e dir da cancellare, ignorati, invariati), poi viene chiesta un'unica conferma finale (anche in simulazione, salvo `--yes` o `confirm: false`): `Invio`/`y`/`Y` procede, `n`/`N` o `ESC` annullano tutto senza modifiche. Se nessuna dir ha modifiche, la conferma non viene chiesta.
5. Esecuzione, nello stesso ordine per tutte le dir selezionate:
   1. creazione delle dir remote mancanti;
   2. caricamento dei file nuovi o modificati;
   3. caricamento dei file `alwaysLoad` (`manifest.json`, `index.html`, …), che fanno riferimento ai file appena caricati;
   4. cancellazione dei file remoti obsoleti e delle dir rimaste vuote. Le cancellazioni di una dir vengono saltate se il caricamento ha prodotto errori.
6. Elenco dei file effettivamente caricati e, di seguito, di quelli cancellati (con le dir cancellate, indicate con `/` finale), con il percorso preceduto dal nome della dir; poi il report finale per dir. Il codice di uscita è diverso da zero se c'è almeno un errore.

Durante le operazioni più lunghe (connessione, lettura del contenuto delle dir locali e remote, calcolo degli hash) viene mostrato un messaggio di attesa con un indicatore animato.

`CTRL-C` durante l'esecuzione completa l'operazione in corso, salva i file di stato e chiude la connessione; un secondo `CTRL-C` esce subito.

### Confronto dei file

La data di modifica non viene usata: webpack rigenera tutti i file a ogni build.

- **`uniqueName: true`** (per le dir con un hash nel nome dei file, es. build di webpack): si confrontano solo i nomi. Vengono caricati i file locali assenti sul remoto e cancellati i file remoti assenti in locale. I file senza hash eventualmente presenti nella dir (es. `manifest.json`) vanno indicati in `alwaysLoad`.
- **`uniqueName: false`** (default): ftp-sync tiene un **file di stato** con hash sha256 e dimensione dei file caricati. Un file viene caricato se è nuovo, se ha un hash diverso da quello registrato, o se la dimensione locale è diversa da quella remota (questo copre anche le modifiche manuali sul server). Al primo sync, senza file di stato, si confrontano solo le dimensioni; con `--full` si ricarica tutto.

I file di stato si trovano in `ftp-sync-state/`, all'interno di `ftpSyncDir`, uno per ogni combinazione host + dir remota. Non vanno modificati a mano; cancellarli equivale a un primo sync. Lo stato vale per la postazione su cui si trova: se il deploy avviene anche da altre macchine, il controllo sulla dimensione resta l'unica garanzia (in caso di dubbio, `--full`).

### Simulazione

Con `dryRun: true` nel file di configurazione o con `--dry-run`, il remoto viene letto ma non modificato, e i file di stato non vengono aggiornati. La scelta delle dir e la conferma finale vengono chieste come nell'esecuzione reale (salvo `--yes` o `confirm: false`), così da verificare l'intero flusso; le dir saltate sono indicate nel riepilogo e nel log (senza dettaglio, dato che non vengono analizzate). Il riepilogo è mostrato a video e il dettaglio completo viene scritto in `ftp-sync-dry-run.log.md`, all'interno di `ftpSyncDir`, sovrascritto a ogni simulazione. Il log è in markdown: dopo l'elenco delle dir analizzate (o saltate), le operazioni sono raggruppate prima per tipo e poi per dir, nelle sezioni 1. file da caricare (con il motivo; i file `alwaysLoad` sono indicati come tali), 2. file da cancellare, 3. dir da creare e da cancellare, 4. file ignorati, 5. file invariati. I percorsi dei file locali sono link relativi al file di log, cliccabili nell'editor (es. CMD+click in VSCode) o nell'anteprima markdown; i file e le dir remoti da cancellare sono indicati con il percorso relativo alla dir remota.

Utile soprattutto all'inizio di un nuovo setup: `dryRun: true` nel file di configurazione finché il log non conferma le operazioni attese, poi si toglie (o si usa `--no-dry-run`).

### Log dell'esecuzione reale

Al termine di ogni esecuzione reale (anche se interrotta) viene scritto nella sottodir `log/` di `ftpSyncDir` un nuovo file `ftp-sync.AAAA-MM-GG-HH-mm-ss.log.md`, con data e ora dell'esecuzione nel nome e nell'intestazione. Vengono conservati solo gli ultimi `maxLogFiles` log (default: 5): quelli più vecchi, individuati dalla data nel nome, vengono spostati nel cestino di sistema (così restano recuperabili) e alla fine dell'output viene indicato quanti ne sono stati spostati; con `maxLogFiles: 0` non viene eliminato nulla. Se lo spostamento non riesce (es. sistema senza cestino accessibile da riga di comando) viene mostrato un avviso e i file restano al loro posto. Il cestino è gestito senza dipendenze: su macOS con il comando `trash` (macOS 14 e successivi) o, in alternativa, tramite Finder; su Linux con `gio trash`; su Windows tramite PowerShell. Il log contiene solo le operazioni effettivamente riuscite, raggruppate prima per tipo e poi per dir: 1. file caricati (con il motivo), 2. file cancellati, 3. dir create e cancellate; seguono gli eventuali errori. I file invariati e ignorati non sono riportati.

## File di configurazione

Il file (`.mjs`, export default) contiene credenziali: la sua dir deve essere esclusa da git. Lo script controlla con `git check-ignore` e mostra un avviso se il file non è ignorato. La password può essere letta da una variabile d'ambiente (`password: process.env.FTP_PASSWORD`).

```javascript
/** @type {import('@massimo-cassandro/minimo/dev-tools/ftp-sync/src/typedefs.mjs').FtpSyncConfig} */
export default {
  protocol: 'ftps', // 'ftp' | 'ftps' | 'sftp', OBBL
  host: 'ftp.example.com', // OBBL
  port: 21, // default: 21 (ftp/ftps), 22 (sftp), FAC
  user: 'utente', // OBBL
  password: process.env.FTP_PASSWORD, // obbligatoria con ftp/ftps, FAC con sftp
  privateKey: '~/.ssh/id_ed25519', // solo sftp, in alternativa alla password, FAC
  passphrase: '', // solo sftp, passphrase della chiave privata, FAC
  secure: true, // solo ftps: true (FTPS esplicito) | 'implicit' (default: true), FAC
  secureOptions: { rejectUnauthorized: false }, // solo ftps: opzioni TLS di node, FAC

  remotePath: '/public_html', // dir remota di base, OBBL
  projectRoot: '~/Sites/progetto', // default: prima dir con package.json risalendo dal file di configurazione, FAC
  ftpSyncDir: '_private/ftp-sync', // dir per file di stato e log, relativa a projectRoot (default: '_private/ftp-sync'), FAC

  alwaysLoad: ['manifest.json', /\.html$/], // file caricati sempre, dopo tutti gli altri (default: []), FAC
  ignore: [/\.map$/], // file/dir da ignorare, oltre a .DS_Store e Thumbs.db (default: []), FAC
  deleteRemote: true, // cancella i file remoti non presenti in locale (default: true), FAC
  createRemote: true, // crea le dir remote mancanti invece di fermarsi con errore (default: true), FAC
  timeout: 30000, // ms (default: 30000), FAC
  maxLogFiles: 5, // log delle esecuzioni reali da conservare, i più vecchi vanno nel cestino; 0 = tutti (default: 5), FAC
  confirm: true, // false: nessuna conferma prima del caricamento, come con --yes (default: true), FAC
  dryRun: false, // simulazione (default: false), FAC
  preSync: async ({ config, dryRun, logger }) => {}, // eseguita prima della connessione, FAC
  postSync: async ({ config, dryRun, logger, exitCode }) => {}, // eseguita al termine, anche in caso di errore, FAC

  paths: [ // OBBL
    {
      name: 'build', // nome per log e messaggi (default: local), FAC
      local: 'public/build', // relativo a projectRoot, OBBL
      remote: 'build', // relativo a remotePath (default: uguale a local), FAC
      uniqueName: true, // ogni file ha un hash nel nome (default: false), FAC
      // alwaysLoad, ignore, deleteRemote, createRemote: ridefinibili per singola dir, FAC
    },
  ],
};
```

Note:

- **Autenticazione SFTP**: password, chiave privata (con eventuale `passphrase`) o, in assenza di entrambe, l'agent SSH (`SSH_AUTH_SOCK`).
- **FTP semplice** trasmette la password in chiaro: se il server lo supporta, preferire `ftps` o `sftp`. Con certificati non validi per l'host (frequente negli hosting condivisi) usare `secureOptions: { rejectUnauthorized: false }`.
- **`ftpSyncDir`**: dir di lavoro di ftp-sync, relativa a `projectRoot` (`~` ammesso): contiene i file di stato (`ftp-sync-state/`), il log della simulazione (`ftp-sync-dry-run.log.md`) e, nella sottodir `log/`, i log delle esecuzioni reali (`ftp-sync.AAAA-MM-GG-HH-mm-ss.log.md`). È anche la dir in cui viene cercato il file di configurazione (`ftp-config.mjs`) se non indicato con `--config`: se si usa un `ftpSyncDir` diverso dal default, il config va indicato con `--config`. Come il file di configurazione, va esclusa da git.
- **`remotePath` relativo** (senza `/` iniziale): viene risolto rispetto alla dir di login.
- **`ignore`**: le stringhe corrispondono al nome esatto di un file o di una dir in qualsiasi punto del percorso; le RegExp vengono testate sul percorso relativo alla dir (es. `js/app.js.map`). Valgono anche per i file remoti: un file remoto ignorato (es. `.htaccess`) non viene mai cancellato.
- **`alwaysLoad`**: le stringhe corrispondono al nome del file o al percorso relativo completo; le RegExp vengono testate sul percorso relativo.
- **`confirm: false`**: salta la scelta delle dir e la conferma finale, eseguendo subito le operazioni (come `--yes`, anche in simulazione). Utile per i progetti con deploy ripetuti dopo che la configurazione è stata verificata; i controlli preliminari (dir locali vuote, dir remote, root) restano attivi.
- **`preSync` / `postSync`**: funzioni (anche async) per operazioni da eseguire prima e dopo la sincronizzazione, ad esempio attivare e disattivare una VPN. `preSync` viene eseguita subito prima della connessione, dopo la scelta delle dir e le verifiche locali (se l'operazione viene annullata prima, nessuna delle due viene eseguita); se genera un errore la sincronizzazione si ferma. `postSync` viene eseguita al termine in ogni caso (errori, compreso quello di `preSync`, interruzione con Ctrl+C, simulazione) e riceve anche `exitCode` (0 = sincronizzazione riuscita); un suo errore viene segnalato e rende non nullo il codice di uscita. Entrambe ricevono `{ config, dryRun, logger }`. Esempio con una VPN configurata in macOS (IKEv2, L2TP, ecc.; il nome è quello mostrato da `scutil --nc list`). Non funziona con le VPN gestite da app esterne come FortiClient, il cui servizio compare in `scutil --nc list` ma non si connette senza l'app:

  ```javascript
  import { execFileSync } from 'node:child_process';
  import { setTimeout as sleep } from 'node:timers/promises';

  const vpnStatus = () => execFileSync('scutil', ['--nc', 'status', 'VPN'], { encoding: 'utf8' }).split('\n')[0];

  export default {
    // ...
    preSync: async () => {
      execFileSync('scutil', ['--nc', 'start', 'VPN']);
      for (let i = 0; i < 30 && vpnStatus() !== 'Connected'; i++) {
        await sleep(1000);
      }
      if (vpnStatus() !== 'Connected') {
        throw new Error('VPN non connessa');
      }
    },
    postSync: () => execFileSync('scutil', ['--nc', 'stop', 'VPN']),
  };
  ```

  Per lanciare comandi AppleScript: `execFileSync('osascript', ['-e', 'tell application "…" to …'])`.
- **Override per dir**: `alwaysLoad`, `ignore`, `deleteRemote` e `createRemote` sono globali ma ridefinibili per ogni dir in `paths` (un `ignore` per dir sostituisce quello globale); `uniqueName` esiste solo a livello di dir.

## Struttura

```txt
ftp-sync/
├── index.mjs               # entry point (bin): opzioni, config, conferme
└── src/
    ├── load-config.mjs     # caricamento, validazione e risoluzione della configurazione
    ├── config-template.mjs # template per init / config assente
    ├── typedefs.mjs        # tipi JSDoc della configurazione
    ├── prompt.mjs          # conferme a tasto singolo
    ├── local-files.mjs     # elenco dei file locali e hash
    ├── remote-files.mjs    # elenco dei file remoti
    ├── diff.mjs            # calcolo delle operazioni
    ├── state-file.mjs      # file di stato
    ├── sync.mjs            # motore di sincronizzazione
    ├── sync-log.mjs        # log della simulazione e dell'esecuzione reale
    ├── report.mjs          # report finale
    └── transports/         # adattatori per basic-ftp (ftp, ftps) e ssh2-sftp-client (sftp)
```

Test: `test/ftp-sync.test.mjs` (trasporto finto in memoria).

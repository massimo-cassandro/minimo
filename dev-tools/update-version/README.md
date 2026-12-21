# Update Version

Legge la versione memorizzata in `package.json`, la aggiorna e mantiene un file di log.

Ogni aggiornamento aggiunge una riga al file `changelog.md` presente nella root del progetto, prima delle voci già presenti e dopo il titolo (la più recente è quindi sempre in cima). Ogni riga contiene la data, la versione aggiornata e, facoltativamente, un testo descrittivo.

Se le voci già presenti sono in ordine dalla più vecchia alla più recente (come nei log creati dalle versioni precedenti dello strumento), al primo aggiornamento vengono invertite. Il testo tra una voce e la successiva (es. un elenco di richieste) è considerato un blocco unico: viene spostato per intero e resta tra le stesse due voci. Le righe attaccate a una voce, senza righe vuote in mezzo, e quelle rientrate seguono invece la voce.

Il testo tra il titolo e la prima voce è considerato introduttivo e resta in cima. Per scrivervi un blocco da far finire sotto la prossima voce, delimitarlo con una riga `---` prima e una dopo.

Il numero di versione aggiornato e il testo descrittivo vengono copiati negli appunti per velocizzare la scrittura del messaggio dei commit successivi.

Utilizzo:

```bash
npx update-version <options>
```

Opzioni:

* `--pkg`: Percorso del file `package.json` relativo alla directory corrente (default: `./package.json`)
* `--log-file`: Percorso del file di log relativo alla directory corrente (default: `./changelog.md`). Se il nome del file termina con `.txt`, si assume il formato di log della versione precedente di `update-version`, in cui ogni riga ha la forma `timestamp | version | description`
* `--log-patch`: Se presente, vengono registrate nel log anche le modifiche di tipo patch, e la versione viene scritta nel log per intero (es. `1.3.1`). Se assente, nel log compaiono solo le prime due cifre (es. `1.3`).
* `--default-patch-log="testo"`: Testo di default usato per il log delle patch (default: `Fix / Upd`).
* `--no-log-v0`: Se `true` (default), il log non viene scritto quando la versione major è `0`, tranne per la voce iniziale creata alla prima inizializzazione del file changelog. Passare `--no-log-v0` per abilitarlo esplicitamente, oppure `--no-log-v0=false` per disabilitarlo da riga di comando.

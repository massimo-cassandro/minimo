# Aggiornamento della configurazione webpack

> **Devi creare una nuova versione del config o di un modulo?** Vedi [`in caso di aggiornamento versione config webpack.md`](<in caso di aggiornamento versione config webpack.md>). Vale qualunque sia il motivo: upgrade di una dipendenza, nuova procedura, nuova metodologia, fix. La guida spiega come valutare l'impatto su config, moduli e starter-kit, i criteri per la soluzione, come numerare le versioni, quali file aggiornare, come verificare e come scrivere il file `da vX.Y a vX.Y+1.md` corrispondente.

La versione della configurazione in uso è indicata dal commento `// v.N` alla riga 2 di `webpack.config.mjs` e di ogni file in `webpack-config-modules/`.

Dove non esiste il commento, si intende una configurazione v2 o precedente.

Le versioni precedenti del config sono conservate in `archived/archived-webpack-config/webpack-config-vX.Y/` del repository di minimo; i file di aggiornamento non più necessari vengono spostati in `archived/archived-webpack-config/upg/`.

> **Alternativa rapida:** rilanciare `starter-install.sh` (è idempotente): i file diversi dai sorgenti vengono rinominati `OLD-<nome>` e sostituiti dalla nuova versione. Poi si riportano nel nuovo `webpack.config.mjs` le personalizzazioni del progetto (entry, glob dei contenuti, safelist, template html, regole custom) copiandole da `OLD-webpack.config.mjs`. Le istruzioni seguenti servono per aggiornare a mano un progetto già esistente.

---

## Fix e upg da verificare e applicare a tutte le versioni
* WebpackManifestPlugin: impostare `removeKeyHash: /\?.*$/, // /([a-f0-9]{32}\.?)/gi, // /(\?as_asset)$/,`, sostituendo eventuali impostazione `removeKeyHash: true` se presente
* Impostare in `chromeProfile` il profilo Chrome previsto per il gruppo di progetti a cui appartiene questo progetto (nome della dir del profilo, es. `'Profile 1'`; per l'elenco dei profili vedi `da v3.3 a v3.4.md`). L'associazione tra gruppi di progetti e profili dipende dall'ambiente di lavoro e non è documentata qui


## Altri aggiornamenti
Aggiornamenti non relativi a Webpack ma da effettuare ugualmente.

### File `.code-workspace`
* Allineare l'oggetto `favorites.resources` includendo le voci presenti in `node_modules/@massimo-cassandro/minimo/dev-tools/starter-kit/source_files/root/__project__.code-workspace` non presenti nel file `.code-workspace` di questo progetto. Non eliminare nessuna delle voci esistenti. In caso di conflitto prevale sempre la voce presente nel file di questo progetto


### File `package.json`

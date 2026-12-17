# In caso di aggiornamento versione del config webpack

Cosa fare quando si rilascia una **nuova versione della configurazione webpack** (`webpack.config.mjs`) o di **uno o più moduli** in `webpack-config-modules/`.

Una nuova versione può nascere per diversi motivi:

- una nuova versione major di una dipendenza (plugin, loader, PostCSS, SVGO, …) che cambia il comportamento o le opzioni;
- una nuova procedura o metodologia (es. gestione dei css critical, custom properties, hash dei file con il dev server);
- una nuova funzionalità o un nuovo modulo;
- un fix o un refactoring che cambia l'interfaccia di un modulo o il modo di usarlo nel config.

Qualunque sia il motivo, il percorso è lo stesso: valutare l'impatto, applicare la modifica nel progetto e nello starter-kit, aggiornare le versioni, verificare e scrivere il file `da vX.Y a vX.Y+1.md` che permette di portare la modifica negli altri progetti.

Esempi: `da v3.4 a v3.5.md` (nuova procedura, solo config) e `da v3.5 a v3.6.md` (nuova major di una dipendenza, config e modulo).

---

## 1. Definire la modifica e valutarne l'impatto

Prima di modificare qualcosa, capire fin dove arriva la modifica:

| Ambito | Conseguenze |
|---|---|
| Solo config | Nuova versione del config. I moduli non cambiano |
| Uno o più moduli, con interfaccia invariata | Nuova versione dei moduli. Il config cambia solo se serve, ma la versione del config va comunque incrementata se l'upgrade richiede di sostituire i moduli |
| Moduli con interfaccia cambiata (parametri, valori restituiti, comportamento) | Nuova versione dei moduli e del config, che deve adeguare le chiamate |
| Requisiti (Node, dipendenze, peer dependency) | Documentarli nel file di upgrade, oltre alle modifiche al codice |

Se la modifica nata sul config si rivela coinvolgere anche i moduli, conviene **fermarsi e rivalutare**: l'intervento è più ampio del previsto e va pianificato su tutti i file coinvolti.

Cercare dove è usato ciò che si modifica, sia nel progetto sia nello starter-kit:

```bash
grep -rn '<nome/opzione/modulo>' webpack.config.mjs webpack-config-modules/ package.json
grep -rn '<nome/opzione/modulo>' <repo minimo>/dev-tools/starter-kit --exclude-dir=node_modules
```

Nello starter-kit i punti da controllare sono:

- `source_files/root/webpack.config-tpl.mjs`
- `source_files/root/webpack-config-modules/`, compreso il `README.md`
- `source_files/root/package-tpl.json`
- `starter-install.sh`, che installa i pacchetti, con o senza versione

Attenzione: una funzionalità disattivata nel progetto (es. una entry commentata) potrebbe essere attiva nel template, e viceversa. L'impatto va valutato su entrambi.

## 2. Caso particolare: nuova versione major di una dipendenza

Se la modifica nasce da un upgrade di una dipendenza:

- Leggere le release notes su GitHub (`https://api.github.com/repos/<owner>/<repo>/releases`) e il `CHANGELOG.md` del pacchetto. Nei monorepo (es. purgecss) ci sono note generali e un changelog per ogni pacchetto.
- Controllare i requisiti della nuova versione:

```bash
npm view <pacchetto>@<N> version engines peerDependencies dependencies --json
```

  Da controllare: versione minima di Node (`node -v`), nuove peer dependency (devono essere dipendenze dirette del progetto), dipendenze che a loro volta hanno fatto un salto major.

- **Confrontare il codice, non solo le note.** Per le opzioni usate davvero, confrontare il sorgente della versione installata con quello della nuova, scaricandola in una dir temporanea:

```bash
cd "$(mktemp -d)" && npm pack <pacchetto>@<N> && tar xzf *.tgz
grep -n -A8 '<opzione>' package/lib/*.js
```

  Esempio: la v9 di purgecss-webpack-plugin confronta `only` con il nome esatto del chunk invece che come sottostringa del path dell'asset. La build continuava a passare, ma il passaggio critical non elaborava più nulla.

- Se nessuna opzione usata è toccata, basta aggiornare la versione in `package.json` (e in `package-tpl.json`, se presente), **senza** nuova versione del config.
- La nuova versione della dipendenza va indicata come *richiesta* solo se il codice non funziona con la precedente, altrimenti come *consigliata*.

## 3. Criteri per la soluzione

- **Retrocompatibilità.** I progetti si aggiornano in momenti diversi: dove possibile, una nuova versione di un modulo dovrebbe funzionare anche con il config o con le dipendenze della versione precedente. Ad esempio, un nuovo parametro di un modulo dovrebbe avere un default che riproduce il comportamento precedente o che lo disattiva senza errori.
- **Evitare rami per versione.** Rilevare a runtime la versione di una dipendenza o del config si può fare, ma aggiunge codice da mantenere: va fatto solo se non esiste una soluzione comune.
- **Parametri espliciti.** Se un modulo ha bisogno di informazioni che stanno nel config (entry, path, opzioni), vanno passate come parametri invece di ricavarle con convenzioni sui nomi o letture indirette.
- **Moduli autonomi.** La logica sta nel modulo. Il config si limita a configurare: valori, elenchi, flag.
- **Attenzione ai fallimenti silenziosi.** Un'opzione che viene accettata ma non ha più effetto è peggio di un errore. Quando possibile, il modulo dovrebbe segnalare o gestire esplicitamente i casi vuoti o non validi.

## 4. Versioni

- `webpack.config.mjs` / `webpack.config-tpl.mjs`: commento `// v.X.Y` alla riga 2. Ogni nuova versione aumenta di 0.1 (3.5 → 3.6). Un salto del primo numero (v3 → v4) è riservato a ristrutturazioni profonde, come l'introduzione dei moduli in v3.
- Moduli in `webpack-config-modules/`: ognuno ha la sua versione `// v.N` alla riga 2, indipendente da quella del config, che aumenta di 1 quando il modulo cambia.
- Il file di upgrade prende il nome dalla versione del config (`da v3.5 a v3.6.md`), anche quando la modifica riguarda solo i moduli: dice quali moduli cambiano e a quale versione.
- Ogni modulo deve restare **identico** nel progetto e nello starter-kit. Al termine, verificare con `diff`.

## 5. Checklist dei file

1. Copia di archivio della versione che si sta sostituendo, **sempre**, prima di modificare qualcosa: `webpack.config-tpl.mjs` dello starter-kit in `archived/archived-webpack-config/webpack-config-vX.Y/webpack.config.mjs` (con X.Y la versione attuale, non la nuova), più i moduli che cambiano, nella sottodir `webpack-config-modules/`.
2. Moduli: codice, commento di intestazione e JSDoc (parametri, `@example`), versione.
3. `webpack.config.mjs` del progetto e `webpack.config-tpl.mjs` dello starter-kit: modifica e versione.
4. Dipendenze, se cambiano: `package.json` del progetto, poi `npm i` e verifica della versione installata (`grep '"version"' node_modules/<pacchetto>/package.json`). Nello starter-kit: `package-tpl.json` o `starter-install.sh`.
5. `webpack-config-modules/README.md` dello starter-kit, se cambia la descrizione di un modulo, una query o una convenzione sui nomi, o se si aggiunge un modulo.
6. Nuovo file `da vX.Y a vX.Y+1.md` (vedi sotto).
7. Se la modifica va applicata a tutti i progetti a prescindere dalla versione: `readme-tutte le versioni.md`, sezione *Fix e upg da verificare e applicare a tutte le versioni*.

## 6. Verificare

- Build di produzione del progetto e, se rilevante, build di sviluppo e dev server: devono terminare senza errori. Confrontare a occhio le dimensioni degli asset css/js prima e dopo.
- Se la funzionalità toccata non è attiva nel progetto, provarla con un **mini progetto di test in una dir temporanea**: un `wp.mjs` con due o tre entry e file minimi, che importa il modulo e i loader dal progetto tramite path assoluti (`resolveLoader.modules` verso il `node_modules` del progetto). Lanciarlo dalla dir del progetto con `npx webpack --config <tmp>/wp.mjs`.
- Usare le opzioni di debug dei moduli o dei plugin per controllare che facciano davvero qualcosa (es. `debug: true` in `createPurgeCSSPlugins`, che logga i selettori rimossi per ogni passaggio).
- Per le modifiche che dipendono da variabili d'ambiente (`NODE_ENV`, `WEBPACK_SERVE`), verificare il config risultante nelle diverse combinazioni (vedi l'esempio in `da v3.4 a v3.5.md`).

## 7. Documentare l'upgrade

Creare `da vX.Y a vX.Y+1.md` seguendo il formato dei file precedenti:

1. Titolo `# Da vX.Y a vX.Y+1`.
2. Paragrafo **Novità**: cosa cambia e perché. Se rilevante, quale versione di una dipendenza è richiesta o consigliata e i nuovi requisiti (Node, peer dependency).
3. Quali moduli cambiano e a quale versione, oppure "I moduli in `webpack-config-modules/` non cambiano".
4. Sezione **Prompt per aggiornare un progetto esistente**, con passi numerati e puntuali:
   - righe di versione da cambiare;
   - snippet da inserire o sostituire;
   - moduli da copiare dallo starter-kit (chiedendo di mostrare prima le eventuali modifiche locali);
   - dipendenze da aggiornare;
   - comando di verifica con l'output atteso.

   Chiudere con "Mostrami il diff prima di salvare".

Il prompt deve poter essere usato così com'è su un progetto alla versione precedente. Se un passo dipende da come è fatto il progetto (nomi diversi, parti commentate, varianti come il setup Symfony), va indicato come adeguarlo.

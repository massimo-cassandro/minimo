// Tutti i percorsi sono relativi a questo file di configurazione (non alla CWD).

const config = {

  // Percorso della config stylelint usata per il lint del file CSS generato
  stylelintConfigPath: '../stylelint.config.mjs',

  // Directory di output del file CSS generato da Style Dictionary
  buildPath: '../src',

  // Nome del file CSS generato
  destFile: 'custom-properties.css',

  /*
    File token sorgente — accetta percorsi, glob o una combinazione dei due.
    Formati supportati: .json, .jsonc, .mjs (deve esportare come default un oggetto conforme a DTCG)

    ATTENZIONE: non usare path.join() per costruire i pattern glob — può corrompere
    la sintassi del pattern. Usare i template literal:
      OK:  `${minimo_path}/**\/*.{json,mjs}`
      NO:  path.join(minimo_path, '/**\/*.{json,mjs}')
  */
  /*
    Suddivisione light/dark (al posto di `source`, che con sourceModes viene ignorato):
    i file `*.tokens-dark.mjs` (es. `form.minimo.tokens-dark.mjs`) contengono solo i token
    da ridefinire in dark mode, e non sono intercettati dal pattern `*.tokens.mjs` della
    modalità light. Le proprietà di colore presenti in entrambe le modalità vengono scritte
    con light-dark(), le altre in `@media (prefers-color-scheme: dark)`
    (vedi `useLightDarkFunc` in dev-tools/design-tokens-builder/tokens-config-sample.mjs).
  */
  sourceModes: {
    light: [
      './_src/**/*.tokens.mjs',
      // token dei componenti; s-datatable-component (deprecato) è escluso
      '../src/**/!(s-datatable-component)/*.tokens.mjs',
    ],
    dark: [
      './_src/**/*.tokens-dark.mjs',
      '../src/**/*.tokens-dark.mjs',
    ],
  },

  /*
    Se true (default), i valori dei token di tipo dimension espressi in px vengono convertiti
    in rem nel CSS generato. I valori in altre unità (em, %, vh, dvw, ...)
    non vengono mai toccati, indipendentemente da questa opzione.
  */
  pxToRem: false,

  /*
    Se true, le custom properties già presenti in `destFile` (se esiste)
    hanno la priorità su quelle generate dalla build corrente.
    Vengono mantenute anche le proprietà presenti solo nel file preesistente
    (non più generate). Utile per conservare, tra una build e l'altra, override/aggiunte
    manuali fatte direttamente nel CSS compilato. Ignorata alla prima
    build, quando destFile non esiste ancora. Default: false.
    I commenti a fine riga delle custom properties vengono conservati, quelli su riga intera vanno persi.
  */
  mergeCustomProps: false,


  // racchiude le custom properties generate in una regola at-rule css `@layer`
  // Impostare la proprietà a null, undefined o false per non usare alcun layer
  addLayer: false,

  /*
    Etichette dei commenti anchor (`/* =>> etichetta *\/`) anteposti a ogni blocco di
    custom properties, per navigare il file generato con l'estensione VSCode "Comment Anchors".
    Senza voci corrispondenti l'etichetta è quella dichiarata nel file sorgente con
    `tokenGroupLabel` (vedi sotto), altrimenti il primo segmento del nome (`--form-*` -> `=>> form`);
    i blocchi delle modalità diverse da quella base (es. dark) ricevono il suffisso ` (dark)`.
    Formati accettati:
      - oggetto `{ chiave: etichetta }`: la chiave è un prefisso del nome, confrontato per
        segmenti interi (`'inner-nav'` corrisponde a `--inner-nav-*`, non a `--inner-navbar-*`)
      - array di coppie `[chiave, etichetta]`: la chiave può essere una stringa (come sopra)
        o una RegExp, verificata sul nome completo della proprietà, senza `--` iniziale
    Vale la prima corrispondenza nell'ordine di elenco (le chiavi più specifiche vanno
    prima). Prefissi diversi con la stessa etichetta finiscono in un unico blocco.
    All'interno di ogni gruppo di customPropsGroups (e nel resto del file) i blocchi
    sono in ordine alfabetico di etichetta.

    anchorsTag: tag dei commenti anchor, da far corrispondere a uno dei tag configurati
    nell'estensione (`commentAnchors.tags.list`). false, null o stringa vuota disattivano
    i commenti anchor. Default: '=>>'.

    anchorsSectionTag: tag di sezione dell'estensione. Con i commenti anchor attivi, ogni
    gruppo di customPropsGroups è racchiuso tra `/* <tag> <nome> *\/` e `/* !<tag> *\/`,
    così nel pannello Comment Anchors gli anchor dei blocchi compaiono annidati sotto il
    gruppo. false, null o stringa vuota disattivano le sezioni (il gruppo è introdotto da
    un titolo). Default: 'SECTION'.

    Valori di default: comment-anchors-default.mjs (in dev-tools/design-tokens-builder/),
    applicati anche senza queste chiavi, che vanno impostate solo per cambiarli o
    disattivarli. La anchorsMap del progetto si aggiunge a quella di default: le sue voci
    vengono prima e sostituiscono quelle di default con la stessa chiave; un'etichetta null
    toglie la voce di default con la stessa chiave, es. `['z-index', null]`.

    tokenGroupLabel: un file sorgente può dichiarare l'etichetta di default dei blocchi
    delle proprietà che genera con un commento `/* tokenGroupLabel: etichetta *\/`
    (di norma alla prima riga, ad es. nei file token dei componenti). anchorsMap prevale
    sempre; il commento serve soprattutto per i componenti aggiunti in un secondo tempo.
  */
  // anchorsSectionTag: 'SECTION',
  // anchorsTag: '=>>',
  // anchorsMap: [],


  /*
    Gruppi nominati di custom properties. Le proprietà il cui primo segmento del nome
    (separato da trattini) corrisponde a uno dei `prefixes` di un gruppo vengono estratte,
    etichettate con il `name` del gruppo e collocate all'inizio del file CSS
    di output, nell'ordine in cui i gruppi sono elencati qui.
    Valori di default: comment-anchors-default.mjs (in dev-tools/design-tokens-builder/),
    applicati anche senza questa chiave. I gruppi del progetto si aggiungono ai default:
    vengono prima e sostituiscono il gruppo di default con lo stesso `name`;
    `prefixes: null` toglie il gruppo di default, es. `{ name: 'UI', prefixes: null }`.
  */
  // customPropsGroups: [],


  /*
    Ordinamento delle custom properties: oltre alle scale di taglia e di peso, i nomi che
    contengono una proprietà CSS (dal secondo segmento in poi) seguono l'ordine di
    stylelint-config-recess-order, es. `--x-width`, `--x-min-width`, `--x-max-width`,
    `--x-height`; i nomi con una proprietà precedono quelli senza (`--x-height` prima di
    `--x-header-*`). Vedi README del builder, "Ordine delle proprietà CSS".

    propsAlphabeticalOrder: true = ordine solo alfabetico (con le scale). Default: false.

    propsSortAliases: abbreviazioni usate nei nomi → proprietà CSS, es. `{ bg: 'background-color' }`
    (la chiave può essere composta da più segmenti). Si aggiungono a quelle di default
    (build-tokens-src/props-sort-order.mjs) e le sostituiscono a parità di chiave; un
    valore null toglie l'alias di default.
  */
  // propsAlphabeticalOrder: false,
  // propsSortAliases: {},



  // ---------------------------------------------------------------------------
  // OUTPUT JSON DEI TOKEN
  // ---------------------------------------------------------------------------
  /*
    Output opzionale dei design token, indipendente da qualsiasi strumento specifico
    Genera uno o più file json(c) in aggiunta al file CSS di output —
    utilizzabili in Penpot, Figma (tramite plugin), Token Studio, oppure in alternativa
    ai file sorgente .mjs
  */
  // ---------------------------------------------------------------------------

  /*
    Come gestire le espressioni matematiche nei $value dei token dimension (es. "{size.base} * .25"):
      'keep'    scrive l'espressione invariata
      'calc'    — la racchiude in calc() CSS: "calc({size.base} * .25)"
      'resolve' — (default) la valuta numericamente, ereditando l'unità dal primo token referenziato
                  es. {size.base} = 16px, "{size.base} * .25" -> "4px"
  */
  jsonExpression: 'resolve',

  /*
    Nome base (senza estensione) del file JSON aggregato di output.
    L'estensione viene aggiunta automaticamente in base a jsonFormat.
    Impostare a null (o omettere) per generare invece un file per ogni file sorgente .mjs
    (tutti nella stessa cartella jsonBuildPath, senza sottocartelle — vedi jsonBuildPath più sotto).
  */
  jsonDestFile: null,

  /*
    Formato di output dei file JSON dei token: 'jsonc' o 'json'
      'jsonc' -> aggiunge un'intestazione che segnala il file generato, usa l'estensione .jsonc
      'json'  -> JSON semplice, senza intestazione
  */
  jsonFormat: 'jsonc',

  /*
    Directory di output dei file JSON dei design token.
    Impostare a null (o omettere) per disattivare del tutto l'output json.
    In modalità multi-file (jsonDestFile: null), tutti i file vengono scritti nella stessa
    directory (senza sottocartelle che replicano l'albero dei sorgenti); la build
    fallisce con un errore se due file sorgente producono lo stesso nome file.
  */
  jsonBuildPath: './jsonc-build',



  // ---------------------------------------------------------------------------
  // IMPOSTAZIONI DI CONTROLLO CUSTOM PROPS NON RISOLTE E NON USATE
  // ---------------------------------------------------------------------------

  /*
    Se true, segnala anche le custom properties definite (in destFile o
    in una voce di extraCustomPropsFiles) ma mai referenziate tramite var() in nessun
    file CSS analizzato. Opt-in perché riesegue la pipeline di trasformazione
    di Style Dictionary sui sorgenti dei token per risalire, quando possibile, al
    file sorgente .mjs di ogni proprietà non usata. Default: false.
  */
  checkUnused: true,

  /*
    Quando checkUnused è true: se true (default), le custom properties provenienti
    da un file token sotto node_modules (es. un pacchetto di token di terze parti)
    non vengono mai segnalate come non usate — il progetto che le usa non è tenuto
    a ripulirle.
  */
  ignoreUnusedInNodeModules: true,

  // Directory che contiene i file CSS da analizzare per le custom properties non risolte
  dirToCheck: '../src',

  /*
    Espressioni regolari dei nomi di custom property da escludere dal controllo.
    Utile per le proprietà volutamente private/interne (es. con prefisso --_).
  */
  excludePattern: [
    /^--_/,
  ]
};

export default config;

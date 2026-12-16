# CLAUDE.md — @massimo-cassandro/minimo

## Contesto di dominio

Framework leggero JS + CSS (`@massimo-cassandro/minimo`) con componenti e utilità gestibili on-demand. Pubblicato su npm come pacchetto pubblico ES module.

Progettato per essere usato con **webpack** (configurazione starter inclusa in `dev-tools/starter-kit/`). Importazioni SVG e CSS modules dipendono dalla configurazione webpack fornita.

---

## Struttura del progetto

```
minimo/
├── _wrk/                           # repo vecchi in lavorazione, da integrare in minimo (non pubblicato)
│   ├── spinner/                    # componente spinner
│   ├── popup-page/                 # pagina popup
│   ├── alert-autoclose.js          # single-file utilities
│   ├── flash-alerts.js
│   ├── img-viewer-dom-builder.js
│   ├── create-blurhash-canvas.js
│   └── print-icon.js
├── src/
│   ├── index.js                    # entry point principale (export JS)
│   ├── minimo.css                  # entry point CSS principale
│   ├── custom-properties.css       # CSS custom properties
│   ├── custom-media.css            # media query custom (gestite da PostCSS)
│   ├── fonts.css
│   ├── css/                        # moduli CSS
│   │   ├── reset.css, layout-base.css, container.css
│   │   ├── forms/                  # form-control, label, select, form-check, fieldset, form-group, input-group, validation, ...
│   │   ├── buttons/                # buttons, status-buttons, btn-close, ...
│   │   ├── badge.css, text.css, anchors.css, headings.css, alerts.css
│   │   ├── icons.css, svg.css, table.css, flex.css, grid.css, details.css
│   │   ├── grid-responsive.css, grid-flex-responsive-utilities.css  # generati da scripts/build-*.mjs (npm run build-grid-responsive-css / build-grid-flex-responsive-utilities-css); il secondo contiene le utilità comuni a flex e grid (allineamenti, gap) con varianti per breakpoint
│   │   └── dimensions.css, display.css, margin-padding.css, overflow.css, position.css, visibility.css
│   ├── icons/                      # SVG (Phosphor icons)
│   ├── utilities/                  # utilità JS
│   │   ├── classnames.js
│   │   ├── dom-builder/            # dom-builder.js, parseDomString.js, domBuilderBasicSetup.js
│   │   ├── enable-submit-btns.js
│   │   ├── sentence-case.js, title-case.js
│   │   └── validation-error-class.js
│   ├── components-utilities/       # utilità ad uso interno dei componenti (non esportate né documentate come API): check-params.js (avvisi per parametri non riconosciuti, usato da json-table e popover)
│   ├── components/                 # componenti JS (+CSS)
│   │   ├── autocomplete/           # versione transitoria: wrapper di @tarekraafat/autocomplete.js (peer dep opzionale), export dedicato `@massimo-cassandro/minimo/autocomplete` (non nell'index), CSS importato dal consumer; azzera la selezione al reset del form; docs nel README, demo in `demo/demo-files/autocomplete/` (2/12/2026)
│   │   ├── TODO-autocomplete/      # piano di riscrittura nativa dell'autocomplete (TODO-refactoring.md), da eliminare a fine lavoro
│   │   ├── dismiss-alerts.js
│   │   ├── form-reset-submit.js
│   │   ├── h-scroll-indicator/     # indicatore sottile di scroll orizzontale, fratello del contenitore (es. .table-responsive), token --hsi-*; docs in h-scroll-indicator-docs.md, export `@massimo-cassandro/minimo/h-scroll-indicator` (26/11/2026)
│   │   ├── inner-nav/
│   │   ├── modal-alert/            # dialog modale (usa HTMLDialogElement)
│   │   ├── modal-popup/            # popup — nuova versione in produzione
│   │   ├── overlay/
│   │   ├── m-popover/              # mPopover: tooltip e popup (Popover API + CSS anchor positioning), token --ppo-*; docs in m-popover-docs.md, export `@massimo-cassandro/minimo/m-popover` (24/11/2026, verificato nel browser; 1.77.1 del 25/11/2026: trigger SVG con posizionamento JS)
│   │   ├── sf-macro/               # integrazione form Symfony
│   │   ├── snackbar/               # usa Popover API
│   │   ├── spinner/                # solo CSS
│   │   ├── unsplash-page/          # pagina foto Unsplash
│   │   ├── TODO form-multiselect/       # spostato da _wrk, in attesa di integrazione
│   │   └── vanilla-cookie-consent/      # wrapper di vanilla-cookieconsent (peer dep opzionale) — integrazione in corso, vedi TODO.md nella dir
│   └── web-components/
│       ├── s-datatable-component/  # ⚠️ deprecato, da non usare più (sostituito da json-table)
│       ├── json-table/             # ★ in corso di realizzazione, sostituto di s-datatable-component (vedi sotto)
│       ├── TODO json-table/        # spostato da _wrk, materiale sorgente di riferimento per lo sviluppo di json-table/ (vedi sotto)
│       └── TODO js-file-uploader/  # progetto esterno (non da _wrk), in attesa di integrazione — vedi TODO-refactoring.md nella dir
├── charts/                         # grafici SVG (usa @svgdotjs/svg.js come peer dep opzionale)
│   ├── index.js                    # export: barsChart, goalChart, linesChart, MinimoCharts
│   ├── src/
│   │   ├── bars.js, lines.js, goal.js
│   │   ├── helpers/                # cartesian-axis, chart-utils, core, create-svg-canvas, legenda, ...
│   │   ├── node-helpers/           # rendering SVG lato server (richiede opentype)
│   │   └── rating-display/         # grafico gauge (commentato in index, WIP)
│   └── TODO charts/                # vecchia versione (1a vers) da rifattorizzare, spostata da _wrk/charts
├── design-tokens/
│   ├── _src/                       # sorgenti token (.mjs e .jsonc)
│   └── tokens/                     # token compilati (JSONC, W3C DTCG format) — generati da build-tokens
├── dev-tools/
│   ├── _impostazioni-condivise/    # claude-impostazioni-condivise.md: istruzioni Claude comuni a tutti i progetti in ~/Sites (stile di lavoro, browser target Baseline 2023, Modern Web Guidance, accessibilità, ...), richiamate dai CLAUDE.md dei progetti (16/12/2026)
│   ├── starter-kit/                # configurazione webpack starter + script d'installazione
│   ├── ftp-sync/                   # CLI `ftp-sync`: sync di dir locali con server FTP/FTPS/SFTP (basic-ftp / ssh2-sftp-client, in `dependencies`)
│   └── design-tokens-builder/      # script Node.js per build token (Style Dictionary v5); nel CSS generato ogni blocco di props è preceduto da un commento anchor `/* =>> <etichetta> */` (estensione VSCode "Comment Anchors"; suffisso ` (dark)` nelle modalità non base), blocchi in ordine alfabetico di etichetta anche dentro i `customPropsGroups`, racchiusi tra `/* SECTION <nome> */` e `/* !SECTION */`; opzioni `anchorsMap` (etichette per prefisso o RegExp sul nome), `anchorsTag` (tag, default `=>>`, false = nessun commento) e `anchorsSectionTag` (tag di sezione, default `SECTION`, false = titolo al posto della sezione), con i default in `comment-anchors-default.mjs` (applicati anche se le chiavi sono assenti; la `anchorsMap` del progetto si aggiunge a quella di default, etichetta `null` = voce di default tolta; stesso meccanismo per `customPropsGroups`, confrontati per `name`, `prefixes: null` = gruppo tolto); etichetta di default per file con il commento `/* tokenGroupLabel: … */` nel file sorgente (anchorsMap prevale), 28/11/2026; dentro ogni blocco, dal secondo segmento in poi, i nomi che contengono una proprietà CSS seguono l'ordine di `stylelint-config-recess-order` e precedono gli altri (`build-tokens-src/props-sort-order.mjs`, opzioni `propsAlphabeticalOrder`, default false, e `propsSortAliases` per le abbreviazioni tipo `bg`), 4/12/2026
│       ├── build-tokens.mjs            # → CLI: buildTokens
│       └── check-unresolved-custom-props.mjs  # → CLI: checkUnresolvedProps
├── dev-docs/                       # documentazione per lo sviluppo, pubblicata su npm (16/12/2026, spostata da ~/Sites/_config/docs): webpack-config-upg/ (un file per ogni versione del config webpack dello starter-kit, procedura per una nuova versione, readme di tutte le versioni), Baseline e Modern Web Guidance, Chrome DevTools MCP, Docker (immagine php-dev condivisa, switch dei progetti), migrazione a pnpm, HTTPS locale con mkcert, portachiavi macOS da CLI, FortiClient. Senza riferimenti personali (profili, nomi di progetti): quelli restano in ~/Sites/_config
├── demo/                           # ambiente di test dei componenti (webpack, config interna alla dir)
├── demo-build/                     # (non ancora presente) build statica della demo per GitHub Pages
├── snippets/                       # porzioni di codice slegate dal framework, utili per integrazioni rapide
└── archived/                       # vecchi script inutilizzati, parcheggiati per usi futuri (potrebbero essere eliminati)
```

---

## Tecnologie

| Ambito | Tecnologia |
|---|---|
| Build demo | Webpack |
| Build token | Style Dictionary v5 |
| CSS | PostCSS, CSS Modules (componenti) |
| Linting | ESLint (incorporato in `dev-tools/eslint-config/`, esposto come `@massimo-cassandro/minimo/eslint-config`), Stylelint (incorporato in `dev-tools/stylelint-config/`, esposto come `@massimo-cassandro/minimo/stylelint-config`) |
| Formattazione | Prettier |

---

## Convenzioni di codice

**Lingua dei commenti e della documentazione**: tutti i commenti nel codice (inclusi `TODO`/`FIX`, JSDoc, commenti CSS) e tutti i file README/documentazione vanno scritti **in italiano**. Gli identificatori (variabili, funzioni, classi CSS, ecc.) restano in inglese, così come i termini tecnici senza un equivalente italiano naturale. Evitare sempre neologismi e verbi inglesi coniugati all'italiana (vedi *Stile di lavoro*).

**Caratteri Unicode**: dove nel codice si trovano caratteri Unicode letterali (es. em dash, freccie, valuta), vanno lasciati così come sono — non vanno convertiti nella relativa sequenza di escape JS (`\uXXXX`), né viceversa.

**Valori di default nei JSDoc**: quando un parametro `@param` ha un valore di default (assegnato nella firma della funzione, in una destrutturazione, o definito altrove, es. un oggetto `defaults`), il commento del `@param` deve terminare con `(default: xxxx)`, così da renderlo visibile nei tooltip di VSCode anche quando non si usa la sintassi `[nome=valore]`. Esempio:

```js
/**
 * @param {number} [retries=3] - Numero di tentativi (default: 3)
 * @param {string} [mode] - Modalità di esecuzione (default: "auto")
 */
```

**Ordine delle righe `@param`**: le righe `@param` vanno in ordine alfabetico per nome del parametro (senza distinzione tra maiuscole e minuscole). Le proprietà di un oggetto (`params.xxx`) seguono subito il genitore (`params`) e sono ordinate tra loro; le sotto-proprietà (`params.xxx.yyy`) seguono a loro volta la propria proprietà. Eccezione: i parametri posizionali di primo livello (`function f(a, b, c)`) mantengono l'ordine della firma; se la funzione riceve un unico oggetto destrutturato documentato senza genitore, anche il primo livello va in ordine alfabetico. Lo stesso ordine vale per le proprietà degli oggetti nell'`@example` con tutti i parametri (vedi sotto), anche annidati (es. le chiavi di un elemento domBuilder).

**Esempio completo nei JSDoc per funzioni con più di 4 parametri**: nelle funzioni con più di 4 parametri effettivi (contando le singole proprietà di un oggetto opzioni/destrutturato, non l'oggetto in sé; gli alias di uno stesso parametro contano una volta sola), il JSDoc deve includere come primo `@example` una chiamata con **tutti** i parametri, ciascuno su una riga con il valore di default (o un segnaposto se obbligatorio) e un brevissimo commento descrittivo che termina con `OBBL` (obbligatorio) o `FAC` (facoltativo). Serve a copiare rapidamente la chiamata dal tooltip di VSCode. Va tenuto allineato quando si aggiungono, rimuovono o rinominano parametri. Esempio (da `src/utilities/dom-builder-helpers/picture-tag.js`):

```js
/**
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * buildPictureTag({
 *   baseSrc: 'path/to/viewer/...', // URL base del viewer, OBBL
 *   dpr: 2, // densità massima dei candidati srcset, FAC
 *   // … tutti gli altri parametri, nello stesso formato
 *   alt: '', // testo alt, FAC
 * });
 */
```

---

## File pubblicati su npm

Dal `files` di `package.json`:
- `src/**/*.{js,mjs,css,svg,md}`
- `types/**/*.d.ts`
- `design-tokens/README.md`
- `design-tokens/tokens/**/*.{tokens.json,tokens.jsonc}`
- `design-tokens/_src/**/*.{tokens.json,tokens.jsonc,mjs,js,md}`
- `charts/**/*.{js,mjs,md}`
- `dev-docs/**/*.md`
- `dev-tools/**/*` (incluso `dev-tools/stylelint-config/`, `dev-tools/eslint-config/`, `dev-tools/design-tokens-builder/`)
- `snippets/**/*`

Escluse ovunque le cartelle/file con prefisso `TODO` (`!**/TODO*/**`, `!**/TODO*`).

**Nota:** la cartella `_wrk/` non viene pubblicata su npm (non inclusa nel campo `files`).

---

## Demo (`demo/`)

Ambiente di test e visualizzazione dei componenti di minimo. È **da completare** man mano che i componenti vengono stabilizzati.

- La configurazione webpack è contenuta nella directory stessa (`demo/webpack.config.mjs` e `demo/webpack-modules/`)
- Usa il proprio `package.json` e `node_modules` separati dal root
- Una volta raggiunta una certa stabilità, verrà generata la directory **`demo-build/`** (build statica) per la visualizzazione tramite **GitHub Pages**
- **Pianificato:** `demo/` diventerà `docs/`, riunendo demo e documentazione (ogni componente con un proprio URL dedicato, a partire da json-table); vedi [demo/TODO.md](demo/TODO.md)

---

## Documentazione (`docs/`)

La documentazione è **interamente da costruire**. Il contenuto attuale è minimo (solo un `README.md` placeholder). L'obiettivo è produrla preferibilmente con **JSDoc**, partendo dai commenti già presenti nel codice sorgente (molti file hanno già JSDoc parziale, in particolare `dom-builder.js` e `s-datatable-component.js`).

---

## snippets/

Contiene porzioni di codice **slegate dal framework** ma utili per l'integrazione rapida di alcune funzionalità in progetti che usano minimo:
- `UnsplashController.php` — controller PHP per Unsplash
- `ImgViewerController.php` — controller PHP per image viewer
- `minimo-form-layout.html.twig` — layout form Symfony/Twig
- `flash-messages.html.twig` — template Twig per flash messages
- `error-pages/` — template Twig per pagine di errore
- `unsplash-browser-app/` — utility JS per il recupero immagini da Unsplash lato browser
- `config-templates/` — template di configurazione (`.env`, `.htaccess`, robots.txt, babel, rollup, dependabot, ...)
- altri script di utilità sparsi (validazioni IT — codice fiscale, partita IVA —, festività, anti-spam email, build custom device list)

Viene pubblicato su npm (incluso nel campo `files` di `package.json`).

---

## archived/

Contiene vecchi script inutilizzati, parcheggiati temporaneamente per eventuali usi futuri. **Potrebbero essere eliminati del tutto** in qualsiasi momento. Non va considerato come codice attivo o di riferimento.

---

## Politica sulle dipendenze esterne

**Minimo non include dipendenze esterne nell'installazione di default.** Le librerie di terze parti vengono dichiarate come `peerDependencies` opzionali (come già avviene per `@svgdotjs/svg.js`) e devono essere installate a cura dell'utente solo quando il componente che le richiede viene effettivamente utilizzato.

Esempi attuali/previsti:
- `@svgdotjs/svg.js` — richiesto da `charts/` (già in `peerDependencies`/`peerDependenciesMeta` come opzionale)
- `blurhash` — richiesto da `unsplash-page` (già in `peerDependencies`/`peerDependenciesMeta` come opzionale)
- `vanilla-cookieconsent` — richiesto da `src/components/vanilla-cookie-consent/` (già in `peerDependencies`/`peerDependenciesMeta` come opzionale)
- `@tarekraafat/autocomplete.js` — richiesto da `src/components/autocomplete/` (già in `peerDependencies`/`peerDependenciesMeta` come opzionale; da togliere con la riscrittura nativa)

Ogni nuovo componente che introduce una dipendenza esterna deve seguire questa stessa logica: aggiungere la libreria a `peerDependencies` con `"optional": true` in `peerDependenciesMeta`, e documentare l'installazione richiesta.

**Deroga per i config di lint condivisi:** `stylelint-config` e `eslint-config` (incorporati in `dev-tools/stylelint-config/` e `dev-tools/eslint-config/`, vedi sopra) fanno eccezione a questa policy: i pacchetti che richiedono (`stylelint`, `@stylistic/stylelint-config`, `@stylistic/stylelint-plugin`, `postcss-selector-parser` (usato dal plugin locale `minimo/css-modules-class-pattern`), `stylelint-config-recess-order`, `stylelint-config-standard`, `stylelint-config-standard-scss`, `stylelint-order`, `stylelint-scss`; `eslint`, `@eslint/js`, `globals`) sono dichiarati in `dependencies`, non in `peerDependencies`. Motivo: servono anche a minimo stesso per lintare il proprio codice, e mettendoli in `dependencies` arrivano automaticamente ai progetti consumer che installano `@massimo-cassandro/minimo` e usano `extends: ['@massimo-cassandro/minimo/stylelint-config']` o `import eslint_config from '@massimo-cassandro/minimo/eslint-config'`, senza passi d'installazione aggiuntivi. Stessa deroga per `basic-ftp` e `ssh2-sftp-client`, usati da `dev-tools/ftp-sync/` (spostati in `dependencies` il 13/12/2026): ftp-sync è uno strumento di sviluppo usato in molti progetti, e così non richiede installazioni a parte. I vecchi pacchetti esterni `@massimo-cassandro/stylelint-config` e `@massimo-cassandro/eslint-config` non vanno più usati. Le regole di `stylelint-config-css-modules` sono state incorporate direttamente in `dev-tools/stylelint-config/index.js` (18/11/2026), perché il pacchetto non supportava stylelint 18.

---

## CLI tools (bin)

```bash
npx buildTokens --config ./design-tokens/tokens-config.mjs
npx checkUnresolvedProps --config ./design-tokens/tokens-config.mjs
npx ftp-sync [--config ./_private/ftp-sync/ftp-config.mjs] [--dry-run]
```

---

## npm scripts

```bash
npm run build-tokens          # Compila i design token in CSS + file Penpot
npm run "check unresolved props"  # Verifica custom props non risolte nei CSS
npm run UPD-version           # Aggiorna la versione
npm run npm-publish           # Pubblica su npm
npm run upd@m                 # Aggiorna dipendenze
```

---

## Indipendenza dei design token nei componenti

Ogni componente/web-component con CSS (`src/components/*`, `src/web-components/*`) deve essere indipendente dal resto di minimo dal punto di vista dei design token: il CSS del componente fa riferimento **solo** alle proprie custom properties, namespaced sul componente (es. `--malert-*`, `--inner-nav-*`), mai a token generici di minimo referenziati direttamente (es. `--size-lg`, `--body-text-color`).

A questo scopo ogni cartella componente/web-component ha un proprio file `<nome-componente>.minimo.tokens.mjs` colocato al suo interno (accanto al CSS/JS). Il file token del componente può referenziare token generici di minimo (es. `{status.success.background.color}`) — la risoluzione avviene in fase di build tramite `build-tokens` — ma il CSS del componente vede solo l'output namespaced, non la catena di riferimenti. Questo rende più semplice portare il componente in framework diversi da minimo (basta il proprio file token, non l'intero `custom-properties.css`).

**Stato:** fatto per `modal-alert`, `inner-nav`, `m-popover` (prefisso `--ppo-*`), `h-scroll-indicator` (prefisso `--hsi-*`; le props interne impostate dal JS hanno prefisso `--_hsi-*`, escluse dal controllo delle non risolte) e `vanilla-cookie-consent` (quest'ultimo con prefisso `--vcc-*`, per non entrare in conflitto con le variabili `--cc-*` della libreria). Per lo stato degli altri componenti vedi i `TODO.md` nelle rispettive cartelle.

---

## CSS ottimizzazione — valutazioni in corso

### postcss-jit-props

[postcss-jit-props](https://github.com/GoogleChromeLabs/postcss-jit-props) potrebbe essere integrato come PostCSS plugin per includere automaticamente solo le custom properties effettivamente usate nel CSS compilato. **Da valutare**: il repository non viene aggiornato da molto tempo, quindi la manutenzione futura è incerta.

**Aggiornamento (config webpack v3):** lo starter-kit include ora un plugin webpack dedicato, `dev-tools/starter-kit/source_files/root/webpack-config-modules/custom-props-purgecss-plugin.mjs`, che opera sugli asset CSS finali (dopo la minificazione) e inietta solo le custom properties usate, partendo dal file master `custom-properties.css`. Attivabile con il flag `useCustomPropsPlugin` in `webpack.config.mjs`; vedi [dev-docs/webpack-config-upg/](dev-docs/webpack-config-upg/) (un file per ogni salto di versione, più `readme-tutte le versioni.md`).

### PurgeCSS

L'opzione preferibile sarebbe strutturare meglio l'integrazione con **PurgeCSS**, ma in progetti con backend Symfony e template Twig produce spesso risultati errati (classi usate rimosse). Il problema potrebbe non essere legato a PurgeCSS in sé, ma al fatto che `domBuilder` genera classi dinamicamente a runtime: PurgeCSS analizza i sorgenti staticamente e non riesce a rilevare le classi costruite via stringa in JS. Anche i template Twig con classi costruite per concatenazione o tramite variabili Symfony sfuggono all'analisi statica. Se si volesse testare PurgeCSS seriamente, la strada più pulita è una **safelist esplicita** per le classi generate dinamicamente (da `domBuilder` e dai template). Da investigare prima di escludere PurgeCSS come soluzione.

---

## Cartella `_wrk` — repo in migrazione

`_wrk/` raccoglie parti di repo preesistenti da valutare per l'integrazione in minimo con la stessa logica work-in-progress. Non viene pubblicata su npm (non inclusa nel campo `files` di `package.json`), ma **è inclusa nel repo git**. Ogni elemento può essere integrato, rifattorizzato **oppure cestinato** se ritenuto inutile o obsoleto.

**Direzione:** il materiale non ancora valutato in `_wrk/` (e in `archived/`) è in fase di verifica da parte dell'utente. Quanto non verrà integrato in minimo confluirà esclusivamente in `archived/`, non resterà in `_wrk/`: `_wrk/` è quindi destinata a svuotarsi nel tempo, non un parcheggio permanente.

### json-table ★ (priorità alta, in corso di realizzazione)

`src/web-components/json-table/` è il sostituto designato di `s-datatable-component`, **in sviluppo attivo** (avviato l'11/9/2026). Il componente attuale (`src/web-components/s-datatable-component/`) è stato creato per ragioni di fretta ed **è destinato alla deprecazione** non appena `json-table` sarà pronto per la produzione.

`src/web-components/TODO json-table/` (spostato da `_wrk/json-table/`) **non è il nuovo componente**: resta come materiale sorgente di riferimento (piano di sviluppo, vecchia implementazione) durante la riscrittura, e verrà eliminato — TODO.md incluso — a fine lavoro.

**json-table** è un generatore di tabelle HTML da dati JSON (Ajax o statici), con search, sorting, paginazione, senza dipendenze esterne (no jQuery, nessuna libreria di terze parti). Già pubblicato separatamente come `@massimo-cassandro/json-table`.

**Stato (20/11/2026).** Il componente è funzionalmente completo per l'uso client-side e server-side; la documentazione è in [src/web-components/json-table/json-table-docs.md](src/web-components/json-table/json-table-docs.md), la demo in `demo/demo-files/json-table/`. Funzionalità realizzate:

- configurazione da attributi HTML, `init()`/`reload()` e `JsonTable.setDefaults()`; colonne (`cols`, obbligatorio) con data types predefiniti e personalizzati (`dataTypes`, `inheritsFrom`), `parse`, `render` (funzione o sintassi Mustache), `rowspan`, `condition`, `tfoot` con aggregati (`@sum`, `@avg`, ...); `template` con slot (`infoSection`, `resultInfo`, `miniNav`, `search`, `table`, `caption`, `pagination`)
- ordinamento multiplo, ricerca con debounce (anche su campi extra, `searchFields`), paginazione client-side e server-side (`serverSide`, `serverParams`), form di filtro collegato (`filterForm`, metodo `refresh()`), persistenza dello stato (`stateSave`, eventi `jt:stateload`/`jt:statesave`; con `stateStorage: 'local'` la pagina corrente va solo in `sessionStorage`, letto per primo, salvo `statePageStorage: 'local'`, 4/12/2026), spinner di caricamento (`loader`)
- modalità di compatibilità con jQuery DataTables (`jqDatatableMode`), in un modulo opzionale caricato solo su richiesta (`jq-datatable-mode.js`)
- paginazione (rivista il 20/11/2026): finestra di `paginationButtons` pulsanti (default 10, sostituisce `paginationDelta`) più prima e ultima pagina, pulsanti "…" che fanno scorrere la finestra senza cambiare pagina, navigazione centrata; **miniNav** (24/11/2026, ex `infoPagination`: slot, classi, label ed elementi rinominati): pulsanti pagina precedente/successiva nel blocco info, tra testo e ricerca, disattivabile con `miniNav: false`, con in mezzo il numero di pagina "12 / 50" (`miniNavInput`, solo con più di due pagine), modificabile e trigger (pattern combobox) di un popover di al massimo 10 pagine suggerite, aperto sotto o sopra (`miniNavPopoverPosition`), in `src/mini-nav.js`; da verificare nel browser; testo info abbreviato (default `Righe {start}–{end} di {filteredRec}`, seguito da `labels.infoPages` ` (pag. {page} di {totPages})` solo con più di una pagina; con una sola pagina anche la navigazione è nascosta); posizione della caption con `captionPosition` (`'top'` in cima, sopra il blocco info, `'abovePagination'` di default, `'belowPagination'`)
- indicatore di scroll orizzontale (`hScrollIndicator`, 26/11/2026, default attivo): componente `h-scroll-indicator` collegato a `elements.tableWrapper` dopo `mainBuilder()`, rimosso a ogni `_load()` (init/reload) e in `destroy()`; booleano o oggetto di opzioni, anche da attributo JSON (`boolOrObjectParams` in `defaults.js`)
- segnalazione in console dei parametri non riconosciuti (`src/check-params.js`: parametri, attributi HTML, chiavi di `classes`/`labels`/`serverParams` e delle colonne, con suggerimento del nome corretto), solo in sviluppo o con `debug: true`; con le stesse condizioni, `console.error` per le colonne la cui `key` manca in tutte le righe dei dati (escluse le colonne con `parse` e quelle virtuali: `virtual: true` o, con `virtual` non impostato, `key` con prefisso `_`; `virtual: false` le rende reali) e per le chiavi dei `render` mustache non presenti nei dati (27/11/2026)

Esportato da `src/index.js` e come `@massimo-cassandro/minimo/json-table` (più `/json-table/jq-datatable-mode`), con `sideEffects` impostato in `package.json`. Paginazione rivista verificata dall'utente nel browser e nei progetti (20/11/2026). `stateSave` verificato dall'utente in ADA (4/12/2026). Da fare: deprecazione effettiva di `s-datatable-component` ed eliminazione di `src/web-components/TODO json-table/`. Punti aperti e problemi noti in [src/web-components/json-table/TODO.md](src/web-components/json-table/TODO.md).

Struttura di riferimento in `src/web-components/TODO json-table/src/`:
- `js/` — moduli: `main-builder`, `table-builder`, `table-row/thead/tfoot`, `parse-data-row`, `parse-params`, `get-ajax-data`, `init-ajax-table`, `init-static-table`, `set-search-listener`, `set-sort-listeners`, `static-data-sorting`, `info-section`, `update-info`, `utilities`, `defaults`, `default-columns-data-types`
- `css/` — CSS modules: `main-builder`, `table`, `info-section`, `icons`, `utility`
- `__json-table-react/` — versione React (WIP separato, non più mantenuto, solo riferimento)
- `index.js` — entry point

TODO aperti su json-table ([src/web-components/TODO json-table/TODO.md](src/web-components/TODO%20json-table/TODO.md)):
- Meccanismo di acquisizione JSON paginato per grandi quantità di record
- Campi numerici: classi default `text-end`/`text-numeric` sovrascrivibili
- `footerRender`: funzioni predefinite per calcoli base (somma, media, ecc.)
- Documentazione incompleta nel README (sezioni TODO)
- `src/web-components/TODO json-table/src/TODO.md`: verificare tutte le occorrenze di `this.params.ajax`

### Altri elementi in `_wrk/`

`js-utilities/` e `recaptcha/` sono stati **cestinati** (rimossi senza migrazione). `modal-popup/` è stato integrato in produzione in `src/components/modal-popup/`. `vanilla-cookie-consent/` è stato spostato in `src/components/vanilla-cookie-consent/` (prefisso `TODO` rimosso e rifattorizzato il 9/11/2026, da verificare nel browser: vedi [src/components/vanilla-cookie-consent/TODO.md](src/components/vanilla-cookie-consent/TODO.md)). `json-table/` è stato spostato in `src/web-components/TODO json-table/` come riferimento per lo sviluppo del nuovo componente (vedi sopra). `unsplash-page-demo/` e `modal-alert-demo/` sono stati rimossi da `_wrk/`; quest'ultimo è ora in `demo/demo-files/TODO modal-alert-demo/`. `charts/` (vecchia versione 1a vers da rifattorizzare) è stato spostato in `charts/TODO charts/`, accanto alla nuova versione. `__snippets/twig/` (snippet Twig/Symfony: form theme, shared includes, select2, sf-macro, contenuti, error-pages, ...) è stato smistato: le parti ancora utili sono confluite in `archived/` e `snippets/`, il resto è stato **cestinato**; le restanti sottocartelle `style-dictionary/` e `utilities/` sono state poi eliminate insieme a `__snippets/` (3/12/2026). `auto-datatable-customization/` è stato **eliminato definitivamente** (12/9/2026, nessuna migrazione). `js-file-uploader` (progetto esterno, non proveniente da `_wrk/`) è stato aggiunto direttamente in `src/web-components/TODO js-file-uploader/`, in attesa di integrazione (vedi [TODO-refactoring.md](src/web-components/TODO%20js-file-uploader/TODO-refactoring.md)).

Elementi ancora presenti in `_wrk/`:

| Cartella/File | Stato | Note |
|---|---|---|
| `spinner/` | da valutare | Componente spinner (attualmente in minimo solo come CSS) |
| `popup-page/` | da valutare | Componente popup page — da integrare o cestinare |
| `alert-autoclose.js` | da valutare | Da integrare o cestinare |
| `flash-alerts.js` | da valutare | Da integrare o cestinare |
| `img-viewer-dom-builder.js` | da valutare | Da integrare o cestinare |
| `create-blurhash-canvas.js` | da valutare | Correlato a peer dep `blurhash` (già aggiunta in `package.json` per `unsplash-page`) — da integrare o cestinare |
| `print-icon.js` | da valutare | Da integrare o cestinare |

---

## TODO e FIX pendenti

Traccia dei TODO/FIX sparsi nel codice, da risolvere alla prima occasione utile.

### Import CSS module (priorità bassa)

Componenti/web-component che importano un `*.module.css` (spinner, modal-popup, snackbar, slide-up-down-toggle, s-datatable-component) usano `import * as styles from './x.module.css'` e leggono le classi come export nominati (`styles.nomeClasse`). Questo assume che il consumer usi css-loader con `modules.namedExport` attivo (di fatto il comportamento effettivo di default in `dev-tools/starter-kit`, dato che non viene mai impostato esplicitamente).

Con configurazioni diverse (`namedExport: false`, o `esModule: false`) le classi finiscono sotto `.default`/`.default.locals`/`.locals` invece che come export diretti, e `styles.nomeClasse` risulterebbe `undefined` (nessun errore in build, solo classi mancanti a runtime). In passato si era tentato un fallback tipo `_css.default ?? _css` per coprire più casi, ma genera un errore di build ("export 'default' ... was not found") non appena il consumer usa `MiniCssExtractPlugin` + `namedExport` (perché webpack analizza staticamente l'accesso `.default` sul binding dell'import): per questo è stato rimosso, tornando all'import diretto.

Da affrontare con calma in futuro (eventualmente con una utility condivisa che risolva l'accesso a `.default`/`.locals` dentro una funzione, non sul binding dell'import, per non far scattare l'analisi statica di webpack).

### CSS

| File | Riga | Nota |
|---|---|---|
| [src/custom-media.css](src/custom-media.css#L1) | 1 | da rivedere: valutare rinomina breakpoint in nomi semantici per evitare collisioni con la scala `sizes`; impatto su molti file consumer e sul template personalizzabile dall'utente |
| [src/css/visibility.css](src/css/visibility.css#L21) | 21 | da rivedere |
| [src/css/alerts.css](src/css/alerts.css#L61) | 61, 83 | `*:not(.btn-close)` con `color !important` su tutti i discendenti (pulsanti, badge, campi, utility `.text-*`): da rivedere; alerts links da completare |
| [src/css/anchors.css](src/css/anchors.css#L1) | 1, 4, 38 | rivedere e completare; sostituire colori con custom props specifiche |
| [src/css/table.css](src/css/table.css#L10) | 10 | opzione per alternate row color |
| [src/css/text.css](src/css/text.css#L7) | 7 | rivedere |
| [src/css/forms/fieldset.css](src/css/forms/fieldset.css#L2) | 2 | da verificare |
| [src/css/forms/form-control.css](src/css/forms/form-control.css#L1) | 1 | abbreviare prefisso custom props |
| [src/css/forms/select.css](src/css/forms/select.css#L1) | 1–5 | multiselect; con `appearance: base-select` più supportato passare a `select::picker-icon` + `light-dark()` |
| [src/css/forms/form-check.css](src/css/forms/form-check.css#L1) | 1, 15–16 | gruppi radio/checkbox; eliminare necessità di `.form-group`; esempi d'uso |
| [src/css/forms/form-group.css](src/css/forms/form-group.css#L1) | 1 | `.form-grid` |
| [src/css/buttons/status-buttons.css](src/css/buttons/status-buttons.css#L1) | 1 | rivedere tutto |
| [src/css/buttons/buttons.css](src/css/buttons/buttons.css#L1) | 1, 93 | dividere per variante; button solo-icona da completare o eliminare |
| [src/css/buttons/btn-close.css](src/css/buttons/btn-close.css#L6) | 6 | controllare allineamento x interna |

### JS — utilities

| File | Riga | Tipo | Nota |
|---|---|---|---|
| [src/utilities/dom-builder/dom-builder.js](src/utilities/dom-builder/dom-builder.js#L6) | 6–7 | TODO | Sintassi stringa multi-riga e nidificazione con indent |
| [src/utilities/dom-builder/dom-builder.js](src/utilities/dom-builder/dom-builder.js#L442) | 442 | TODO | Callback con azioni su children potrebbero non essere eseguiti in assenza di parent |

### JS — componenti

| File | Riga | Nota |
|---|---|---|
| [src/components/autocomplete/autocomplete-engine.js](src/components/autocomplete/autocomplete-engine.js#L309) | 309 | TODO: rendere più efficiente l'invocazione della callback |
| [src/components/autocomplete/check-autocomplete.js](src/components/autocomplete/check-autocomplete.js#L1) | 1 | TODO: attivare la selezione dell'autocomplete |
| [src/components/snackbar/snackbar.js](src/components/snackbar/snackbar.js#L16) | 16–17 | TODO: snackbar action; gestione multiple senza stacking |

### JS — web components

| File | Riga | Nota |
|---|---|---|
| [src/web-components/s-datatable-component/src/parse-cols.js](src/web-components/s-datatable-component/src/parse-cols.js#L55) | 55 | TODO: distinguere `null` da `false` |

### Charts

| File | Riga | Nota |
|---|---|---|
| [charts/src/helpers/chart-utils.js](charts/src/helpers/chart-utils.js#L48) | 48 | TODO: unificare con `classnames` globale |
| [charts/src/helpers/parse-std-axis-opts.js](charts/src/helpers/parse-std-axis-opts.js#L17) | 17 | TODO: calcolo dinamico dimensioni assi |
| [charts/src/lines.js](charts/src/lines.js#L358) | 358 | TODO: verificare correttezza indici per `data-title` |
| [charts/src/rating-display/index.js](charts/src/rating-display/index.js#L165) | 165–168, 250, 465 | TODO (WIP): rotazione asticella con step; porzioni disuguali; forma ovale; animazione; spessore scala |
| [charts/src/node-helpers/](charts/src/node-helpers/) | — | TODO: documentare; richiede opentype installato |

### Design tokens

| File | Riga | Nota |
|---|---|---|
| [design-tokens/_src/btn-color-themes.minimo.tokens.mjs](design-tokens/_src/btn-color-themes.minimo.tokens.mjs#L1) | 1 | TODO: aggiungere temi neutral e accent |
| [design-tokens/_src/form.minimo.tokens.mjs](design-tokens/_src/form.minimo.tokens.mjs#L322) | 322 | icona select: passare dal data URI a `url()` del file SVG codificato in build (file sorgente indicato in `$description`) |

### TODO dai file TODO.md dei componenti

- **autocomplete** ([src/components/TODO-autocomplete/TODO-refactoring.md](src/components/TODO-autocomplete/TODO-refactoring.md)): riscrittura nativa senza libreria esterna (la versione attuale in `autocomplete/` è transitoria)
- **unsplash-page** ([src/components/unsplash-page/TODO.md](src/components/unsplash-page/TODO.md)): riscrivere CSS con sizes; rivedere JS; importare CSS direttamente nel JS
- **charts** ([charts/TODO.md](charts/TODO.md)): completare; aggiornare documentazione; aggiungere test nella demo; implementare tooltip nativo SVG (ora usa `data-title`)
- **charts/node-helpers** ([charts/src/node-helpers/TODO.md](charts/src/node-helpers/TODO.md)): documentare modalità d'uso; richiede opentype


## Baseline target

Il browser target di minimo è quello proposto ai progetti nel `.browserslistrc` dello starter-kit, [dev-tools/starter-kit/source_files/root/_browserslistrc](dev-tools/starter-kit/source_files/root/_browserslistrc) (unica fonte, non ripeterne qui il valore): leggerlo prima di valutare se una funzionalità è utilizzabile.

## Stile di lavoro

Vedi [dev-tools/_impostazioni-condivise/claude-impostazioni-condivise.md](dev-tools/_impostazioni-condivise/claude-impostazioni-condivise.md)

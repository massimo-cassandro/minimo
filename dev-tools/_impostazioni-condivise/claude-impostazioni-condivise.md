# Impostazioni condivise

Indicazioni comuni a tutti i progetti in `~/Sites`, richiamate dal `CLAUDE.md` di ciascun progetto. Le indicazioni specifiche presenti nel `CLAUDE.md` di progetto prevalgono sempre su quelle di questo file.

## Stile di lavoro

- Conferma la comprensione prima di agire su richieste ambigue
- Il progetto usa ES modules (import/export), evitare soluzioni che utilizzano commonJs
- In linea di massima non proporre soluzioni che richiedano modifiche alla parte back-end PHP, se presente, a meno che non sia esplicitamente richiesto, le modifiche ai file twig sono invece possibili
- evitare SEMPRE neologismi come 'inlinare', 'parsare', 'committare' ecc., usare i termini corrispondenti in italiano o il termine originale in inglese dove non sia possibile un equivalente in italiano. Non coniugare mai secondo le regole dell'italiano verbi di altre lingue
- nei commenti di 3 o più righe preferire `/* ... */` piuttosto che ripetere `//` ad ogni inizio riga
- a meno che non sia esplicitamente richiesto di eseguire subito una modifica, NON ESEGUIRE MAI nulla autonomamente ma mostra sempre un piano d'azione prima di procedere
- nei commenti jsDoc aggiungere sempre dove possibile una sezione `@example` che riepiloghi i vari parametri mostrando i valori di default
- commenti nel codice (inclusi TODO/FIX e jsDoc) e file README vanno scritti sempre in italiano; gli identificatori restano in inglese
- nei documenti markdown generati non andare a capo forzatamente alla fine di ogni riga: un paragrafo è una sola riga, così si usa il soft wrap dell'editor ed è più semplice fare correzioni
- Le tabelle nei file `.md` devono avere le celle allineate con spazi (colonne di larghezza uniforme, separatore `---` della stessa larghezza), in modo da essere leggibili anche in modalità editor.
- se le tabelle si espandono molto orizzontalmente (totale della riga maggiore di 90 caratteri) preferire un elenco puntato
- se si aggiunge un commento TODO/FIX/ecc va fatto in modo che sia rilevabile dall'estensione *Comment Anchors* (<https://marketplace.visualstudio.com/items?itemName=ExodiusStudios.comment-anchors>), quindi tag nella stessa riga dell'indicatore di commento preceduto da uno spazio (es. `// TODO ...`) anche in caso di commenti su più righe (`/* TODO .... */`)
- Nella redazione di piani di lavoro per step, questi vanno sempre salvati in uno file `TODO-xxxx-md`, il titolo del file di livello 1 deve cominciare a sua volta con `TODO`. Gli step vanno elencati con un checkbox  e con un ordine numerico seguendo lo schema qui di seguito. Ogni elemento deve essere identificabile dalla numerazione in modo univoco.

```markdown
## Step 0 - descrizione <- NB solo per eventuali fasi di preparazione iniziali

* [ ] 0.1 ...
* [ ] 0.2 ...

## Step 1 - descrizione

* [ ] 1.1 ...
* [ ] 1.2 ...

### 1.3 - Descrizione  <- in caso di punti nidificati non va messo il checkbox nella voce principale
    * [ ] 1.3.1 ...
    * [ ] 1.3.2 ...

```

- se non è specificato dove salvare un file, chiedere sempre conferma prima di crearlo
- elaborazioni che comportino la scelta di contenuti (testi o immagini) devono essere sempre comunicate prima e autorizzate
- le configurazioni  presenti nei file `compose.yaml` e nei file docker versionati non vanno MAI modificati slavo per esplicita richiesta. Eventuali potenziali problemi vanno solo segnalati. I File su cui eseguire eventuali modifiche, sempre dopo conferma, sono sempre `compose.override.yaml` e `.env.docker.local`
- non fare mai commit a meno che non sia esplicitamente richiesto
- il file `changelog.md` è gestito esclusivamente dall'utente: non va mai modificato, anche se richiesto da istruzioni o procedure (in quel caso saltare il passo e segnalarlo)

## Tipologie di progetto

I progetti seguono due schemi, entrambi creati con lo starter-kit di minimo (`dev-tools/starter-kit/`). In tutti e due il frontend sta nella dir `app/`, viene compilato con Webpack (config e moduli in `webpack.config.mjs` e `webpack-config-modules/`, versionati come descritto in `dev-docs/webpack-config-upg/` di minimo) e usa minimo per CSS, componenti e utilità.

- **Progetti Symfony**: backend Symfony nella root del progetto, template Twig in `templates/`, frontend in `app/` con un proprio `CLAUDE.md`. L'ambiente locale è Docker (immagine `php-dev` condivisa, vedi `~/Sites/minimo/dev-docs/docker.md`); per la CLI PHP (`bin/console`, `composer`) usare quella del container: se Docker non è attivo, chiedere di attivarlo o aprire l'applicazione desktop.
- **Progetti senza Symfony**: applicazione frontend gestita da Webpack (vanilla JS, eventualmente web components e router lato client), con un eventuale backend PHP semplice (script singoli, senza framework) consultato via `fetch`. Non ci sono template Twig: l'HTML è generato da Webpack (`html-webpack-plugin`) o dal JS. Il `compose.yaml` è quello dello starter-kit (`_non_sf`).

## Lint e formattazione

- ESLint con `@massimo-cassandro/minimo/eslint-config` (`eslint.config.mjs`) e Stylelint con `@massimo-cassandro/minimo/stylelint-config` (`stylelint.config.mjs`); i vecchi pacchetti `@massimo-cassandro/eslint-config` e `@massimo-cassandro/stylelint-config` non vanno più usati (per migrare: `~/Sites/_config/stylelint-upd.sh`)
- formattazione con Prettier (`.prettierrc`) e `.editorconfig` del progetto
- una modifica a JS o CSS non è da considerarsi conclusa finché non passa il lint dei file modificati (`npx eslint <file>`, `npx stylelint <file>`); eventuali errori preesistenti in parti non toccate vanno solo segnalati

## Gestione dei pacchetti

- il package manager in uso è **npm**; il passaggio a pnpm (`dev-docs/migrazione-pnpm.md` di minimo) è ancora in valutazione: non proporlo né usarlo salvo richiesta esplicita o progetto già migrato
- preferire le funzionalità native della piattaforma web a una libreria esterna; prima di aggiungere una dipendenza, verificare se il bisogno è già coperto da minimo o dalla piattaforma (vedi anche *Modern Web Guidance*) e chiedere conferma

## Browser support target

Il target standard dei progetti è **Baseline 2023** ([Web Platform Baseline](https://web.dev/baseline)): si possono usare liberamente le funzionalità diventate disponibili in tutti i browser principali entro la fine del 2023. Corrisponde a queste versioni minime: Chrome / Edge 120, Firefox 121, Safari / Safari iOS 17.2, più i browser derivati da Chromium (Opera 106, Samsung Internet 25).

Le funzionalità più recenti (Baseline 2024 e successive, *Newly available* o *Limited availability*) si possono usare solo come miglioramento progressivo: `@supports` nel CSS, verifica della disponibilità nel JS, eventuali polyfill caricati solo dove servono. Il risultato deve restare pienamente utilizzabile nei browser del target.

**Unica fonte: `.browserslistrc`.** Il browser target di ogni progetto è definito solo nel file `.browserslistrc` nella root del progetto (copiato dallo starter-kit, `source_files/root/_browserslistrc`). Il `CLAUDE.md` di progetto non ne ripete il valore ma vi rimanda, nel paragrafo `## Baseline target`: prima di valutare se una funzionalità è utilizzabile, leggere sempre `.browserslistrc`. Con una query `baseline …` il target Baseline è quello indicato; con un elenco di versioni (progetti meno recenti), le versioni minime si ricavano con `npx browserslist`.

Configurazione standard dei nuovi progetti:

```text
baseline 2023 with downstream
not dead
```

- le query `baseline …` richiedono browserslist ≥ 4.25 (già presente come dipendenza di Babel/autoprefixer)
- `with downstream` include i browser basati su Chromium (Opera, Samsung Internet, …), altrimenti esclusi
- per verificare l'elenco risultante: `npx browserslist`; per aggiornare i dati dei browser: `npx update-browserslist-db@latest`
- il file è letto da autoprefixer per il CSS, da webpack e, dalla v3.9 del config webpack, anche da Babel (`@babel/preset-env`). Nei progetti con config precedente alla v3.9 Babel ha `targets: 'defaults'` e compila il JS per i browser di `defaults` di browserslist, indipendentemente da `.browserslistrc`: per aggiornarli vedi `dev-docs/webpack-config-upg/da v3.8 a v3.9.md` di minimo
- per cambiare il target di un progetto si modifica solo `.browserslistrc` (es. `baseline widely available`, `baseline 2024`)

## Modern Web Guidance

[Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) (pacchetto npm `modern-web-guidance`) è un insieme di skill per agenti AI, curato da Chrome con Firefox ed Edge, che fornisce guide aggiornate sulla piattaforma web, best practice e dati di compatibilità Baseline. Presentazione della versione 1.0: <https://developer.chrome.com/blog/modern-web-guidance-v1>.

Indicazioni operative (valgono salvo indicazioni diverse nel `CLAUDE.md` di progetto):

- all'inizio di un lavoro su HTML, CSS o JS lato browser, verificare che Modern Web Guidance sia disponibile e aggiornato; se non lo è, chiedere di installarlo o aggiornarlo con `npx modern-web-guidance@latest install` (dalla root del progetto) o `npx modern-web-guidance@latest update` (per versioni precedenti alla 1.0). In alternativa è disponibile come plugin di Claude Code: `claude plugin marketplace add GoogleChrome/modern-web-guidance` e `claude plugin install modern-web-guidance@googlechrome`
- la skill viene installata nel progetto (`.agents/skills/modern-web-guidance/` e link simbolico `.claude/skills/modern-web-guidance`, da non versionare) e registrata in `skills-lock.json` nella root, creato automaticamente dall'installazione, che invece va versionato: chi clona il progetto ripristina la skill con `npx skills install`. Prima di installarla verificare che il `.gitignore` del progetto escluda i due percorsi della skill e, se non lo fa, proporre di aggiungerli (righe di riferimento in `dev-docs/baseline e modern web guidance.md` di minimo)
- consultare le guide pertinenti prima di implementare funzionalità di interfaccia (dialog, popover, animazioni, form, layout, …), per esempio con `npx modern-web-guidance@latest search "<argomento>"` e `npx modern-web-guidance@latest retrieve "<id>"`
- per lavori di modernizzazione del codice esistente partire da `npx modern-web-guidance@latest legacy-scan`
- il target è quello definito in `.browserslistrc` (vedi *Browser support target*). Modern Web Guidance cerca le regole di compatibilità nel `CLAUDE.md` del progetto e, se non le trova, usa *Baseline Widely available*: ogni progetto deve quindi avere nel proprio `CLAUDE.md` il paragrafo `## Baseline target` con il rimando a `.browserslistrc`, da leggere prima di applicare le guide. Le regole della skill accettano sia un target `Baseline AAAA` sia versioni minime dei browser
- non abilitare le guide per funzionalità sperimentali o in origin trial (`set-allow-volatile-features`, `set-allow-origin-trials`) salvo richiesta esplicita
- le guide non prevalgono sulle convenzioni di minimo e del progetto: se c'è un componente o un'utilità di minimo per lo stesso scopo (es. `m-popover`, `modal-alert`, `snackbar`), si usa quello, segnalando eventuali differenze significative rispetto a quanto suggerito dalle guide

## Accessibilità

- target **WCAG 2.2 livello AA**, dove possibile anche **AAA**
- HTML semantico prima di tutto: elementi nativi (`button`, `a`, `dialog`, `details`, elementi di form con `label`) prima di attributi ARIA, che vanno usati solo quando non esiste un elemento nativo adatto
- tutti i controlli devono essere utilizzabili da tastiera, con focus visibile (`:focus-visible`) e ordine di tabulazione coerente
- contrasto dei colori conforme ad AA anche in modalità scura
- rispettare `prefers-reduced-motion` per animazioni e transizioni
- immagini con `alt` appropriato (vuoto se decorative), icone SVG decorative con `aria-hidden="true"`

## Verifica nel browser

Per verificare nel browser le modifiche all'interfaccia (rendering, console, rete, prestazioni) usare, se disponibile, il server MCP [Chrome DevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp), consigliato anche dalla documentazione di Modern Web Guidance. Se non è disponibile, indicare cosa va controllato manualmente; in ogni caso dichiarare sempre se una modifica è stata verificata nel browser o no.

## Convenzioni d'uso e funzionalità standard di minimo

- **Custom properties “locali”**: le custom properties non definite nel file globale delle custom properties (`app/css/custom-properties.css`) hanno sempre il prefisso `_` (es. `--_gap`, `--_cols`), anche quando sono scritte dal JS con `style.setProperty`. Lo script che genera `app/css/unresolved-unused-props.md` ignora le variabili con `_`: senza prefisso finirebbero nel report come non risolte.

## Risorse e riferimenti

La cartella `~/Sites/_config` contiene i container condivisi dai vari progetti e alcune indicazioni per il loro utilizzo (vedi `~/Sites/_config/CLAUDE.md`): Docker, porte utilizzate, HTTPS locale, HMR, aggiornamento del config Webpack.

# Baseline e Modern Web Guidance — comandi CLI

Riferimento rapido per i comandi da terminale relativi al browser target dei progetti ([Web Platform Baseline](https://web.dev/baseline), dichiarato con browserslist) e a [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance). Le indicazioni su come usarli nei progetti (target standard, regole per gli agenti) sono in [claude-impostazioni-condivise.md](../dev-tools/_impostazioni-condivise/claude-impostazioni-condivise.md), paragrafi *Browser support target* e *Modern Web Guidance*.

Tutti i comandi vanno eseguiti dalla root del progetto.

## Baseline in breve

- **Widely available**: funzionalità disponibile in tutti i browser principali da almeno 30 mesi
- **Newly available**: disponibile in tutti i browser principali da meno di 30 mesi
- **Limited availability**: non ancora disponibile in tutti i browser principali
- **Baseline AAAA** (es. *Baseline 2023*): l'insieme delle funzionalità diventate disponibili in tutti i browser principali entro la fine dell'anno indicato; è un target fisso, che non cambia con il passare del tempo

Browser principali di Baseline: Chrome, Edge, Firefox e Safari, desktop e mobile.

## Browserslist

Il target è definito solo nel file `.browserslistrc` nella root del progetto, unica fonte: il `CLAUDE.md` del progetto vi rimanda (paragrafo `## Baseline target`) senza ripeterne il valore. Le query `baseline …` richiedono browserslist ≥ 4.25 (già presente come dipendenza di Babel e autoprefixer).

Il file è letto da autoprefixer per il CSS, da webpack e, dalla v3.9 del config webpack, anche da Babel (`@babel/preset-env`). Nei progetti con config precedente alla v3.9 Babel ha `targets: 'defaults'` e compila il JS per i browser di `defaults` di browserslist (`npx browserslist defaults` per vederli), indipendentemente da `.browserslistrc`: per aggiornarli vedi `webpack-config-upg/da v3.8 a v3.9.md`.

### Query Baseline

```text
baseline 2023                                  # target fisso su un anno
baseline 2023 with downstream                  # include i browser derivati da Chromium (Opera, Samsung Internet, …)
baseline widely available                      # target che avanza nel tempo
baseline widely available on 2025-06-01        # widely available a una data precisa
baseline newly available                       # solo le versioni più recenti
```

Configurazione standard dei nuovi progetti (`.browserslistrc` dello starter-kit):

```text
baseline 2023 with downstream
not dead
```

### Comandi

Elenco dei browser compresi nella configurazione del progetto:

```bash
npx browserslist
```

Prova di una query senza modificare `.browserslistrc`:

```bash
npx browserslist "baseline 2024 with downstream, not dead"
```

Versione minima per ogni browser (più leggibile dell'elenco completo):

```bash
npx browserslist | awk '{m[$1]=$2} END {for (b in m) print b, m[b]}' | sort
```

Percentuale di utenti italiani coperta dalla configurazione:

```bash
npx browserslist --coverage=IT
```

Aggiornamento dei dati sui browser (`caniuse-lite`), da fare periodicamente o quando la build segnala che i dati sono vecchi:

```bash
npx update-browserslist-db@latest
```

Per prove interattive delle query: <https://browsersl.ist/>.

## Modern Web Guidance

Insieme di skill per agenti AI, curato da Chrome con Firefox ed Edge, con guide aggiornate sulla piattaforma web, best practice e dati di compatibilità Baseline. Presentazione della versione 1.0: <https://developer.chrome.com/blog/modern-web-guidance-v1>. Pacchetto npm: `modern-web-guidance`.

Modern Web Guidance non legge browserslist da sé: cerca le regole di compatibilità nel `CLAUDE.md` del progetto e, se non le trova, usa *Baseline Widely available*. Per questo il `CLAUDE.md` di ogni progetto ha un paragrafo `## Baseline target` che rimanda a `.browserslistrc`: è l'agente a leggere il file e ad applicarne il target (le regole della skill accettano sia `Baseline AAAA` sia versioni minime dei browser).

### Installazione e aggiornamento

Installazione (con aggiornamenti automatici):

```bash
npx modern-web-guidance@latest install
```

Installazione con procedura guidata (scelta dell'agente o dell'ambiente):

```bash
npx modern-web-guidance@latest install --choose
```

Aggiornamento da una versione precedente alla 1.0:

```bash
npx modern-web-guidance@latest update
```

In alternativa, come plugin di Claude Code:

```bash
claude plugin marketplace add GoogleChrome/modern-web-guidance
claude plugin install modern-web-guidance@googlechrome
```

Non è una dipendenza npm: `package.json` e `node_modules` non vengono toccati. Il comando `install` crea nella root del progetto:

- `.agents/skills/modern-web-guidance/`: la skill (`SKILL.md`) e le guide, circa 2,5 MB
- `.claude/skills/modern-web-guidance`: link simbolico alla cartella precedente, usato da Claude Code
- `skills-lock.json`: elenco delle skill installate nel progetto, con sorgente, commit e hash di ciascuna. Viene creato e aggiornato automaticamente da `install`/`update` (non va scritto a mano) ed è l'equivalente di `package-lock.json` per le skill

Per disattivare la telemetria aggiungere `--telemetry=false`. La skill è disponibile dalla sessione di Claude Code successiva all'installazione.

### Versionamento e lavoro in team

Si versiona solo `skills-lock.json`; i file della skill restano fuori da git. Chi clona il progetto (o lo aggiorna dopo un cambio di versione della skill) ripristina la skill dal lock file:

```bash
npx skills install
```

`skills` è la CLI per la gestione delle skill che `modern-web-guidance install` usa internamente. Altri comandi utili: `npx skills list` (skill installate), `npx skills install --dry-run` (mostra cosa verrebbe ripristinato), `npx skills update` (aggiornamento, modifica `skills-lock.json`).

Il `.gitignore` di ogni progetto deve contenere queste righe, già presenti nel modello `.gitignore` dello starter-kit:

```text
# skill per agenti AI Modern Web Guidance: installata con `npx modern-web-guidance install`,
# ripristinabile con `npx skills install` a partire da skills-lock.json (che invece va versionato)
.agents/skills/modern-web-guidance/
.claude/skills/modern-web-guidance
```

Vengono esclusi solo i percorsi di Modern Web Guidance e non le intere cartelle `.agents/` e `.claude/skills/`, così eventuali skill proprie del progetto restano versionate. In un progetto nuovo o il cui `.gitignore` non contiene ancora queste righe, aggiungerle prima di installare la skill. Per controllare: `git check-ignore -v .agents/skills/modern-web-guidance/SKILL.md`.

Nei nuovi progetti, `starter-install.sh` chiede se installare Modern Web Guidance e, in caso affermativo, esegue `npx -y modern-web-guidance@latest install --telemetry=false` alla fine dell'installazione.

Disinstallazione:

```bash
npx modern-web-guidance@latest uninstall
```

### Ricerca e consultazione delle guide

Ricerca di una guida per argomento (restituisce un JSON con `id`, descrizione, categoria, funzionalità usate, ecc.):

```bash
npx modern-web-guidance@latest search "animate a dialog modal backdrop"
```

Visualizzazione di una guida nel terminale, a partire dall'`id` restituito dalla ricerca:

```bash
npx modern-web-guidance@latest retrieve "animate-to-from-top-layer"
```

### Modernizzazione del codice esistente

Analisi statica di HTML, CSS, JS e `package.json` alla ricerca di codice superato da funzionalità native:

```bash
npx modern-web-guidance@latest legacy-scan
```

All'interno di Claude Code si può anche usare direttamente la skill, per esempio:

```text
/modern-web-guidance Modernize the code in this directory
```

### Funzionalità sperimentali

Abilitano le guide su funzionalità implementate in un solo motore o in origin trial. Per i progetti standard restano disattivate: da usare solo su richiesta esplicita.

```bash
npx modern-web-guidance@latest set-allow-volatile-features
npx modern-web-guidance@latest set-allow-origin-trials
```

## Link

- Web Platform Baseline: <https://web.dev/baseline>
- Browserslist: <https://github.com/browserslist/browserslist>, prove interattive: <https://browsersl.ist/>
- Modern Web Guidance, documentazione: <https://developer.chrome.com/docs/modern-web-guidance>
- Modern Web Guidance, articolo sulla versione 1.0: <https://developer.chrome.com/blog/modern-web-guidance-v1>
- Modern Web Guidance, repository: <https://github.com/GoogleChrome/modern-web-guidance>

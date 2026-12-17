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

### Installazione

Modern Web Guidance si installa come **plugin di Claude Code a livello utente**: una sola installazione per macchina, valida per tutti i progetti, sia nella CLI sia nell'estensione di VS Code (usano gli stessi plugin, in `~/.claude/`). Nei progetti non viene creato nessun file.

```bash
claude plugin install modern-web-guidance --marketplace GoogleChrome/modern-web-guidance -s user
```

Il comando aggiunge il marketplace `googlechrome` (repository `GoogleChrome/modern-web-guidance`) alle impostazioni utente, se non c'è già, e installa il plugin `modern-web-guidance@googlechrome`. In alternativa si può fare tutto da Claude Code con `/plugin`, o in due passi:

```bash
claude plugin marketplace add GoogleChrome/modern-web-guidance
claude plugin install modern-web-guidance@googlechrome
```

Se il comando `claude` non è nel `PATH` (succede quando si usa solo l'estensione di VS Code), usare `/plugin` dall'interno di Claude Code.

Per controllare se il plugin è installato:

```bash
claude plugin list
grep '"modern-web-guidance@' ~/.claude/plugins/installed_plugins.json
```

La skill è disponibile dalla sessione di Claude Code successiva all'installazione. Il plugin contiene due skill, `modern-web-guidance` e `chrome-extensions` (sviluppo di estensioni Chrome); come tutte le skill dei plugin, il nome è preceduto da quello del plugin: `/modern-web-guidance:modern-web-guidance` e `/modern-web-guidance:chrome-extensions`. Di norma non serve richiamarle a mano: Claude Code le usa da sé quando il lavoro riguarda HTML, CSS o JS lato browser.

Nei nuovi progetti `starter-install.sh`, alla fine, controlla se le due skill sono già disponibili (plugin, installazione globale o nel progetto) e, per quelle mancanti, chiede come installarle: plugin (default), installazione globale, installazione nel progetto oppure *Ci penso dopo*. Le modalità sono descritte in questa pagina.

Il target dei suggerimenti resta quello di ogni progetto: la skill lo legge dal paragrafo `## Baseline target` del `CLAUDE.md` del progetto (vedi sopra), non da dove è installata.

### Aggiornamento

Il plugin si aggiorna aggiornando il marketplace:

```bash
claude plugin marketplace update googlechrome
```

oppure da `/plugin`, dove si può anche attivare l'aggiornamento automatico del marketplace. L'aggiornamento vale per tutti i progetti.

### Attivazione per progetto

Installato a livello utente, il plugin è attivo in tutti i progetti. Per disattivarlo in un progetto (es. un progetto solo backend), aggiungere al `.claude/settings.json` del progetto:

```json
{
  "enabledPlugins": {
    "modern-web-guidance@googlechrome": false
  }
}
```

### Progetti condivisi

Nei progetti su cui lavorano anche altri sviluppatori il plugin si dichiara nel `.claude/settings.json` del progetto, che è versionato:

```json
{
  "extraKnownMarketplaces": {
    "googlechrome": {
      "source": {
        "source": "github",
        "repo": "GoogleChrome/modern-web-guidance"
      }
    }
  },
  "enabledPlugins": {
    "modern-web-guidance@googlechrome": true
  }
}
```

Cosa succede per un collega (dalla documentazione di Claude Code, [settings](https://code.claude.com/docs/en/settings) e [discover plugins](https://code.claude.com/docs/en/discover-plugins)):

- la dichiarazione vale solo dopo che il collega ha dato fiducia alla cartella del progetto (*trust*), come le altre impostazioni condivise
- la dichiarazione **attiva** il plugin per il progetto ma **non lo installa**: ognuno deve installarlo una volta sul proprio computer (`claude plugin install modern-web-guidance@googlechrome`, o da `/plugin`). Chi l'ha già installato a livello utente non deve fare nulla
- nell'estensione di VS Code, se il settings condiviso attiva un plugin, viene chiesto prima: con *Disable for me* il plugin resta disattivato solo per quel collega. La scelta viene salvata come `"modern-web-guidance@googlechrome": false` in `.claude/settings.local.json` (non versionato), quindi resta valida finché non la si cambia. La documentazione non dice se una richiesta semplicemente chiusa, senza scegliere, venga riproposta
- per rinunciare al plugin in un progetto, in qualunque momento: `"modern-web-guidance@googlechrome": false` in `enabledPlugins` di `.claude/settings.local.json`, oppure disattivarlo da `/plugin`

La dichiarazione prende il posto di `skills-lock.json` dell'installazione per progetto, ma non fissa una revisione: ognuno ha la versione del proprio ultimo aggiornamento del marketplace. Per skill di linee guida non è un problema.

### Passaggio dall'installazione per progetto al plugin

I progetti in cui la skill era stata installata nel progetto (con `npx modern-web-guidance install -p`) vanno ripuliti, altrimenti Claude Code vedrebbe due skill con lo stesso scopo. Dalla root del progetto:

1. rimuovere la skill: `npx modern-web-guidance@latest uninstall`, oppure a mano `rm .claude/skills/modern-web-guidance && rm -r .agents/skills/modern-web-guidance` (stessa cosa per `chrome-extensions`, se presente), eliminando poi `.agents/skills/`, `.agents/` e `.claude/skills/` se restano vuote. Lo stesso vale per un'installazione globale, in `~/.agents/skills/` e `~/.claude/skills/`
2. eliminare `skills-lock.json` (`git rm skills-lock.json`), se non contiene altre skill; altrimenti togliere solo la voce `modern-web-guidance`
3. togliere dal `.gitignore` le righe per `.agents/skills/modern-web-guidance/` e `.claude/skills/modern-web-guidance`
4. se il progetto è condiviso, dichiarare il plugin nel `.claude/settings.json` (vedi sopra)

### Alternative: installazione globale o per progetto

Il plugin è la soluzione standard. Le altre due possibilità, tramite la CLI `skills` che `modern-web-guidance install` usa internamente, restano utili in casi particolari: non vanno usate insieme al plugin, per non avere la skill due volte.

| | Plugin (standard) | Installazione globale | Installazione per progetto |
|---|---|---|---|
| Dove | `~/.claude/plugins/` | `~/.agents/skills/`, link in `~/.claude/skills/` | `.agents/skills/` e link in `.claude/skills/` di ogni progetto, `skills-lock.json` versionato |
| Agenti | solo Claude Code | Claude Code e agenti che leggono `.agents/skills/` (Cursor, Codex, …) | come la globale |
| Aggiornamento | una volta, per tutti i progetti | una volta, per tutti i progetti | progetto per progetto (`npx skills update`): le versioni possono divergere |
| Attivazione per progetto | sì (`enabledPlugins`) | no | sì (è installata solo dove serve) |
| Progetti condivisi | dichiarazione in `.claude/settings.json` | ognuno la installa per conto suo | `npx skills install` dal lock file, con revisione fissata |

Il plugin installa sempre entrambe le skill; con le altre due modalità ogni skill si installa separatamente, e `chrome-extensions` serve solo se si sviluppano estensioni Chrome.

**Installazione globale**, se servissero le skill anche per agenti diversi da Claude Code:

```bash
npx modern-web-guidance@latest install --telemetry=false -g -a claude-code --symlink -y
DISABLE_TELEMETRY=1 npx skills add GoogleChrome/modern-web-guidance --skill chrome-extensions -g -a claude-code --symlink -y
```

**Installazione per progetto**, se servisse fissare la revisione delle skill per tutto il team:

```bash
npx modern-web-guidance@latest install --telemetry=false -p -a claude-code --symlink -y
DISABLE_TELEMETRY=1 npx skills add GoogleChrome/modern-web-guidance --skill chrome-extensions -p -a claude-code --symlink -y
```

`npx modern-web-guidance install` installa solo la skill `modern-web-guidance`, lanciando la CLI `skills` (`npx skills add GoogleChrome/modern-web-guidance --skill modern-web-guidance`) con le opzioni ricevute, a parte `--telemetry`; per `chrome-extensions` si usa direttamente `skills add`. Opzioni:

- `-g` / `-p`: installazione globale, nella home, o nel progetto
- `-a claude-code`: solo Claude Code; la copia in `.agents/skills/`, letta dagli agenti *Universal*, viene creata comunque
- `--symlink`: un link simbolico in `.claude/skills/` verso `.agents/skills/` invece di una copia
- `-y`: nessuna conferma e nessuna proposta di `find-skills` (skill di Vercel per cercare altre skill, non serve)
- `--telemetry=false`: disattiva la telemetria sia di Modern Web Guidance sia di `skills` (imposta `DISABLE_TELEMETRY=1`, che con `skills add` si imposta direttamente)

Con l'installazione per progetto si versiona solo `skills-lock.json` (creato automaticamente, è l'equivalente di `package-lock.json` per le skill), mentre i file della skill, circa 2,5 MB, restano fuori da git. Prima di installarla aggiungere al `.gitignore`:

```text
# skill per agenti AI Modern Web Guidance: installata con `npx modern-web-guidance install`,
# ripristinabile con `npx skills install` a partire da skills-lock.json (che invece va versionato)
.agents/skills/modern-web-guidance/
.claude/skills/modern-web-guidance
.agents/skills/chrome-extensions/
.claude/skills/chrome-extensions
```

Le ultime due righe servono solo se si installa anche `chrome-extensions`. Con la modalità *installazione nel progetto* di `starter-install.sh` le righe vengono aggiunte automaticamente.

Chi clona il progetto ripristina la skill con `npx skills install`. Altri comandi della CLI `skills`: `npx skills list`, `npx skills install --dry-run`, `npx skills update`.

Per disinstallare (globale o per progetto): `npx modern-web-guidance@latest uninstall`, oppure `npx skills remove <skill>` (con `-g` per l'installazione globale).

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
/modern-web-guidance:modern-web-guidance Modernize the code in this directory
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

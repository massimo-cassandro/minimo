# Chrome DevTools MCP

[chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) è un server MCP di Google che permette a Claude Code di aprire e controllare un Chrome reale: navigazione, click e compilazione di form, console, richieste di rete, screenshot, analisi delle prestazioni, Lighthouse. Serve a far verificare a Claude nel browser le modifiche all'interfaccia (vedi il paragrafo *Verifica nel browser* in [claude-impostazioni-condivise.md](../dev-tools/_impostazioni-condivise/claude-impostazioni-condivise.md)).

Non è un'estensione di VS Code: è un programma che Claude Code avvia in background tramite `npx`. La configurazione MCP (`~/.claude.json`) è la stessa per la CLI e per l'estensione Claude Code di VS Code, quindi una volta installato funziona in entrambe.

## Installazione

Installazione consigliata: a livello utente (disponibile in tutti i progetti), con statistiche d'uso e invio degli URL a CrUX disattivati:

```bash
claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --no-usage-statistics --no-performance-crux
```

Se il comando `claude` non è nel PATH (ad esempio se Claude Code è usato solo tramite l'estensione di VS Code), si può usare l'eseguibile incluso nell'estensione (il numero di versione nel percorso cambia a ogni aggiornamento dell'estensione):

```bash
~/.vscode/extensions/anthropic.claude-code-<versione>-darwin-arm64/resources/native-binary/claude mcp list
```

Gestione del server:

```bash
claude mcp list                              # elenco dei server MCP e stato della connessione
claude mcp get chrome-devtools               # dettaglio della configurazione
claude mcp remove chrome-devtools -s user    # rimozione
```

La configurazione è salvata in `~/.claude.json`, legata all'utente macOS e non all'account Claude: cambiando account (logout/login) il server resta configurato. Va invece reinstallato su un altro Mac, con un altro utente macOS o se si usa una cartella di configurazione diversa (`CLAUDE_CONFIG_DIR`).

Dopo una modifica alla configurazione va avviata una nuova sessione di Claude Code. Con `@latest` il pacchetto si aggiorna da solo a ogni avvio.

In alternativa al solo server MCP esiste il plugin di Claude Code (server MCP più una skill con le istruzioni d'uso), da installare dall'interno di Claude Code dopo aver rimosso il server installato con `claude mcp add`:

```text
/plugin marketplace add ChromeDevTools/chrome-devtools-mcp
/plugin install chrome-devtools-mcp@chrome-devtools-plugins
```

## Uso

Basta chiedere a Claude, a parole, cosa verificare: Claude sceglie da solo gli strumenti. Esempi:

- *apri https://localhost:57xx/admin, controlla che non ci siano errori in console e fai uno screenshot della tabella*
- *verifica che la ricerca di json-table mandi la richiesta Ajax con i parametri giusti*
- *ridimensiona la pagina a 375px e controlla che il menu sia utilizzabile*
- *misura le prestazioni della home e indicami i problemi principali*

Chrome non si apre all'avvio della sessione, ma solo quando Claude usa il primo strumento che ne ha bisogno.

### Strumenti principali

- **Navigazione**: `navigate_page`, `new_page`, `list_pages`, `select_page`, `close_page`, `wait_for`
- **Interazione**: `click`, `fill`, `fill_form`, `hover`, `drag`, `press_key`, `type_text`, `upload_file`, `handle_dialog`
- **Controllo della pagina**: `take_snapshot` (albero di accessibilità, il modo in cui Claude legge la pagina), `take_screenshot`, `get_css_styles` (stili calcolati di un elemento), `evaluate_script` (JS nella pagina), `list_console_messages`, `get_console_message`
- **Rete**: `list_network_requests`, `get_network_request`
- **Emulazione**: `emulate` (CPU e rete rallentate, ecc.), `resize_page` (prova dei breakpoint)
- **Prestazioni**: `performance_start_trace`, `performance_stop_trace`, `performance_analyze_insight`, `lighthouse_audit`

Altri gruppi di strumenti (memoria, simulazione delle risposte di rete, estensioni, PWA, WebAuthn) sono disattivati di default e si abilitano con opzioni dedicate (es. `--memoryDebugging=true`, `--categoryNetworkMocks=true`).

## Profilo del browser

- **Predefinito** (configurazione consigliata): Chrome separato con un profilo dedicato in `~/.cache/chrome-devtools-mcp/chrome-profile`, conservato tra una sessione e l'altra: i login fatti lì (es. OAuth dei progetti) restano salvati. Può essere aperto un solo browser alla volta.
- **`--isolated`**: profilo temporaneo, cancellato alla chiusura.
- **`--autoConnect`**: collegamento al Chrome già aperto, con i propri login (Chrome 144 o successivo). In Chrome aprire `chrome://inspect/#remote-debugging`, abilitare il debug remoto e confermare la richiesta di permesso. Attenzione: Claude ha accesso a tutto ciò che è aperto nel browser.
- **`--browser-url=http://127.0.0.1:9222`**: collegamento a un Chrome avviato a mano con la porta di debug (`/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-profile-stable`). Finché la porta è aperta, qualunque applicazione locale può controllare il browser.

## Note

- **HTTPS locale**: se la CA di `mkcert` è installata nel portachiavi di macOS (`mkcert -install`), Chrome accetta i certificati locali. In caso di problemi c'è l'opzione `--accept-insecure-certs`.
- **Riservatezza**: il contenuto delle pagine aperte viene passato a Claude; evitare di aprire con questo strumento pagine con dati sensibili non pertinenti al lavoro in corso.
- **Altre opzioni utili**: `--headless` (senza finestra), `--viewport=1280x720`, `--channel=canary|beta|dev`, `--slim` (solo navigazione, script e screenshot). Elenco completo: `npx chrome-devtools-mcp@latest --help` o [docs/configuration.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md).
- **Requisiti**: Node LTS, Chrome stabile aggiornato.

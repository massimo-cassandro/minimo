# Guida alla Gestione HTTPS Locale su Localhost

Quando si sviluppa un'applicazione locale che richiede il protocollo HTTPS (ad esempio per integrazioni OAuth2 con Google), i browser come Google Chrome bloccano le connessioni e mostrano l'avviso di sicurezza `NET::ERR_CERT_AUTHORITY_INVALID`.

Di seguito sono descritte le soluzioni disponibili per gestire o eliminare questo problema, dalla configurazione avanzata con certificati fidati fino ai metodi di bypass rapido.

## Step 1

Su webpack devServer impostare `https: true`

---




## Soluzione 1: Certificati locali fidati con `mkcert` (Consigliato)

`mkcert` è uno strumento che crea un'Autorità di Certificazione (CA) locale fidata nel sistema operativo e nei browser, consentendo di ottenere il **lucchetto verde** senza avvisi di sicurezza.

```
+-------------------------------------------------------+
|                 1. Installazione                      |
|       brew / choco / apt install mkcert               |
+-------------------------------------------------------+
                           |
                           v
+-------------------------------------------------------+
|            2. Creazione CA di Sistema                 |
|                   mkcert -install                     |
+-------------------------------------------------------+
                           |
                           v
+-------------------------------------------------------+
|            3. Generazione Certificato                 |
|           mkcert localhost 127.0.0.1 ::1              |
+-------------------------------------------------------+
                           |
                           v
+-------------------------------------------------------+
|         4. Collegamento a Webpack DevServer          |
|      Aggiunta chiavi .pem in webpack.config.mjs       |
+-------------------------------------------------------+
```

### Passaggi Operativi

1. **Installazione dello strumento:**
   * **macOS:** `brew install mkcert`
   * **Windows (Chocolatey):** `choco install mkcert`
   * **Linux (Debian/Ubuntu):** `sudo apt install mkcert`

2. **Installazione della Root CA nel sistema:**
   ```bash
   mkcert -install
   ```

---

### Posizione dei File e Scope di Validità

#### Validità di Porte e Domini
* **Porte:** I certificati generati **valgono per qualsiasi porta** su `localhost` (es. `5705`, `3000`, `8000`). I certificati TLS/SSL sono legati al nome host/IP e non al numero di porta.
* **Riutilizzo:** Puoi usare lo stesso paio di file `.pem` per più progetti/server locali contemporaneamente.

#### Dove vengono salvati i file?

1. **I file del certificato di progetto (`.pem`):**
   Vengono generati nella **directory corrente** da cui esegui il comando `mkcert`.
   * `localhost.pem` (Certificato pubblico)
   * `localhost-key.pem` (Chiave privata)

   > 💡 **Nota Git:** Se generi i file dentro la cartella del progetto, aggiungi `*.pem` al file `.gitignore`.

2. **I file della Root CA globale (Autorità di Certificazione):**
   Vengono memorizzati in una cartella di sistema. Per trovare il percorso esatto sul tuo computer, esegui:
   ```bash
   mkcert -CAROOT
   ```
   * **macOS:** `~/Library/Application Support/mkcert`
   * **Linux:** `~/.local/share/mkcert`
   * **Windows:** `%LocalAppData%\mkcert`

---

### Salvare i certificati in una cartella globale (Percorsi Assoluti)

Per evitare di duplicare i file `.pem` in ogni singolo progetto, è consigliabile salvarli in una cartella globale (ad es. `~/.certs/`) e referenziarli tramite **percorso assoluto** in Webpack.

```bash
# Esempio: Creazione cartella globale e generazione certificato
mkdir -p ~/.certs
cd ~/.certs
mkcert localhost 127.0.0.1 ::1
```

#### Configurazione in `webpack.config.mjs` (con fallback sicuro)

Usando `path`, `os` e `fs`, la configurazione diventa portabile su qualsiasi OS (macOS, Linux, Windows):

```javascript
import path from 'path';
import os from 'os';
import fs from 'fs';

// Percorso assoluto verso la cartella globale nella Home dell'utente
const certsPath = path.join(os.homedir(), '.certs');
const certFile = path.join(certsPath, 'localhost.pem');
const keyFile = path.join(certsPath, 'localhost-key.pem');

// Verifica la presenza dei file di certificato
const hasCustomCerts = fs.existsSync(certFile) && fs.existsSync(keyFile);

export default {
  // ... resto della configurazione
  devServer: {
    server: hasCustomCerts ? {
      type: 'https',
      options: {
        cert: fs.readFileSync(certFile),
        key: fs.readFileSync(keyFile),
      },
    } : 'https', // Fallback su certificato autofirmato base di Webpack se i file non esistono
    
    host: '0.0.0.0',
    port: 5705,
    // ... restanti opzioni
  }
};
```

---

## Soluzione 2: Bypass Istantaneo con "thisisunsafe"

Se non si desidera installare strumenti extra e si necessita solo di sbloccare temporaneamente la navigazione in sviluppo.

### Procedura
1. Naviga all'indirizzo `https://localhost:5705` dove compare la schermata rossa di avviso di Chrome.
2. Clicca in un punto vuoto all'interno della pagina di avviso.
3. Digita direttamente sulla tastiera la sequenza (senza spazi e senza premere invio):
   ```text
   thisisunsafe
   ```
4. Chrome salverà un'eccezione temporanea e caricherà la pagina.

---

## Soluzione 3: Avvio di Chrome con Flag da CLI

È possibile avviare un'istanza del browser specifica per lo sviluppo che ignora gli errori dei certificati SSL.

### Comandi da Terminale

* **macOS:**
  ```bash
  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --ignore-certificate-errors
  ```
* **Windows (Prompt dei Comandi / CMD):**
  ```cmd
  "C:\Program Files\Google\Chrome\Application\chrome.exe" --ignore-certificate-errors
  ```
* **Linux:**
  ```bash
  google-chrome --ignore-certificate-errors
  ```

---

## Tabella Comparativa

| Metodo | Pro | Contro | Utilizzo Ideale |
| :--- | :--- | :--- | :--- |
| **`mkcert` (Cartella Globale)** | Zero avvisi, valido per tutte le porte, permanente, pulito per Git. | Richiede l'installazione iniziale di un tool CLI. | Sviluppo continuativo multi-progetto. |
| **`thisisunsafe`** | Nessuna installazione o file di configurazione necessari. | Da ripetere se la sessione/cache del browser scade. | Debug rapido, test immediato. |
| **Chrome CLI Flag** | Ignora tutti gli errori SSL locali senza modifiche al codice. | Richiede l'avvio del browser via terminale. | Ambiente di test/automation. |
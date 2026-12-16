# macOS Keychain CLI (`security`) — Reference & Esempi

Guida rapida ai principali comandi da terminale per gestire credenziali, certificati e keychain su macOS tramite il tool nativo `security`, inclusi pattern sicuri per l'utilizzo negli script shell (`bash` / `zsh`).

---

## 1. Reference Comandi Principali

### Lettura Credenziali

| Operazione | Comando | Note |
| :--- | :--- | :--- |
| **Leggi password generica** | `security find-generic-password -a "<utente>" -s "<servizio>" -w` | `-w` restituisce solo la password in chiaro. Senza `-w` mostra tutti i metadati. |
| **Leggi password internet** | `security find-internet-password -a "<utente>" -s "<dominio>" -w` | Utile per credenziali legate a host/URL specifici. |
| **Cerca in un keychain specifico** | `security find-generic-password -a "<utente>" -s "<servizio>" -w ~/Library/Keychains/login.keychain-db` | Specifica il percorso del database `.keychain-db`. |

### Scrittura e Aggiornamento Credenziali

| Operazione | Comando | Note |
| :--- | :--- | :--- |
| **Aggiungi/Aggiorna password generica** | `security add-generic-password -a "<utente>" -s "<servizio>" -w "<password>" -U` | Il flag `-U` esegue un *upsert* (aggiorna se esiste già, altrimenti crea). |
| **Aggiungi/Aggiorna password internet** | `security add-internet-password -a "<utente>" -s "<dominio>" -r "htps" -w "<password>" -U` | `-r` accetta codici protocollo a 4 caratteri (`htps`, `http`, `ftp `, `ssh `). |
| **Autorizza specifica app/eseguibile** | `security add-generic-password -a "<utente>" -s "<servizio>" -w "<password>" -T "/percorso/app" -U` | Limita l'accesso senza prompt al binario indicato con `-T`. |

### Eliminazione Credenziali

| Operazione | Comando | Note |
| :--- | :--- | :--- |
| **Elimina password generica** | `security delete-generic-password -a "<utente>" -s "<servizio>"` | Rimuove la prima voce corrispondente trovata. |
| **Elimina password internet** | `security delete-internet-password -a "<utente>" -s "<dominio>"` | Rimuove la voce internet corrispondente. |

### Gestione Keychain e Certificati

| Operazione | Comando | Note |
| :--- | :--- | :--- |
| **Elenca keychain attivi** | `security list-keychains` | Mostra i keychain configurati nella search list dell'utente. |
| **Elenca keychain utente** | `security list-keychains -d user` | Verifica i percorsi specifici del dominio utente (`login.keychain-db`). |
| **Mostra keychain di default** | `security default-keychain` | Stampa il percorso del keychain predefinito. |
| **Elenca tutte le voci** | `security dump-keychain` | Mostra i metadati di tutti gli elementi (password, chiavi, certificati) nei keychain configurati. |
| **Blocca keychain** | `security lock-keychain login.keychain-db` | Blocca immediatamente il keychain specificato. |
| **Sblocca keychain** | `security unlock-keychain login.keychain-db` | Richiede la password del keychain per sbloccarlo (utile via SSH). |
| **Elenca certificati** | `security find-certificate -a` | Mostra tutti i certificati presenti nei keychain. |
| **Esporta certificato in PEM** | `security find-certificate -c "<Nome Certificato>" -p > cert.pem` | `-p` esporta in formato PEM. |

---

## 2. Ispezionare e Trovare le Chiavi Registrate

A volte le voci create con `security add-generic-password` sembrano non comparire nell'app grafica **Accesso Portachiavi** (*Keychain Access*). I motivi più comuni sono:

* **Keychain diverso:** la voce è stata scritta in un portachiavi diverso da quello selezionato nella barra laterale dell'app.
* **Nome visualizzato vs. Service (`svce`):** nell'interfaccia grafica il titolo mostrato può differire dal parametro `-s` o `-a` usato da CLI.
* **Filtri attivi o categorie:** nell'app bisogna selezionare il portachiavi corretto (es. **login**) e la categoria **Tutti gli elementi** o **Password**.
* **Data Protection / Attributo invisibile:** su versioni recenti di macOS alcuni elementi usano meccanismi di protezione moderni oppure hanno l'attributo di invisibilità nell'UI.

### Comandi CLI per ispezionare le voci

* **Vedere tutte le voci registrate con un unico comando (output compatto):**
  ```bash
  security dump-keychain | grep -E 'class:|"acct"|"svce"|"srvr"|"labl"'
  ```
  * `class:` indica il tipo di record (`"genp"` = password generica, `"inet"` = password internet, `"cert"` = certificato, `0x0000000F` / `0x00000010` = chiavi pubbliche/private).
  * `"svce"` / `"srvr"` / `"labl"` mostrano il servizio, il server o l'etichetta leggibile; `"acct"` mostra l'account.
  * Aggiungendo il percorso (es. `security dump-keychain ~/Library/Keychains/login.keychain-db`) limiti la ricerca a quel singolo portachiavi.
  * *(Nota: aggiungendo `-d` a `dump-keychain` si tenta di decifrare tutti i segreti in chiaro, ma macOS mostrerà un popup di conferma per ogni singola voce protetta).*

* **Vedere i metadati di una singola voce** (omettendo `-w`):
  ```bash
  security find-generic-password -s "<nome_servizio>"
  # oppure filtrando per account:
  security find-generic-password -a "<utente>"
  ```
  Restituisce attributi come `acct` (account), `svce` (service), date di creazione/modifica (`cdat`, `mdat`) e ACL.

* **Elencare solo le password generiche (`genp`) di un keychain:**
  ```bash
  security dump-keychain ~/Library/Keychains/login.keychain-db | grep -E 'class: "genp"|0x00000007|"acct"|"svce"'
  ```

---

## 3. Esempi Pratici per Script Shell (`bash` / `zsh`)

### Esempio 1: Lettura sicura in una variabile

Recupera il segreto controllando l'exit code ed evitando di stamparlo nei log.

```bash
#!/bin/zsh
set -euo pipefail

SERVICE="api-stripe-prod"
ACCOUNT="deploy-bot"

if ! SECRET=$(security find-generic-password -a "$ACCOUNT" -s "$SERVICE" -w 2>/dev/null); then
  echo "Errore: credenziale non trovata per $ACCOUNT ($SERVICE)" >&2
  exit 1
fi

# Utilizzo diretto senza echo del segreto
curl -s -H "Authorization: Bearer $SECRET" https://api.stripe.com/v1/charges > /dev/null
unset SECRET
echo "Operazione completata."
```

### Esempio 2: Salvataggio interattivo senza lasciare tracce nella cronologia

Evita di passare la password in chiaro da riga di comando (`-w "password"`), che verrebbe registrata in `~/.zsh_history` o `~/.bash_history`.

```bash
#!/bin/zsh
set -euo pipefail

SERVICE="api-stripe-prod"
ACCOUNT="deploy-bot"

printf "Inserisci il token per %s (%s): " "$SERVICE" "$ACCOUNT"
read -rs NEW_SECRET
printf "\n"

if [[ -z "$NEW_SECRET" ]]; then
  echo "Valore vuoto, operazione annullata." >&2
  exit 1
fi

security add-generic-password \
  -a "$ACCOUNT" \
  -s "$SERVICE" \
  -w "$NEW_SECRET" \
  -U

unset NEW_SECRET
echo "Credenziale salvata con successo."
```

### Esempio 3: Funzione riutilizzabile "Get or Prompt"

Cerca la credenziale nel Keychain; se non esiste, la chiede all'utente una sola volta, la memorizza e la restituisce allo script.

```bash
#!/bin/zsh
set -euo pipefail

get_or_set_secret() {
  local service="$1"
  local account="$2"
  local val

  if val=$(security find-generic-password -a "$account" -s "$service" -w 2>/dev/null); then
    printf '%s' "$val"
    return 0
  fi

  # Output su stderr (>&2) per non sporcare il valore catturato da $(...)
  printf "Segreto non trovato. Inserisci valore per %s (%s): " "$service" "$account" >&2
  read -rs val
  printf "\n" >&2

  [[ -n "$val" ]] || return 1

  security add-generic-password -a "$account" -s "$service" -w "$val" -U >/dev/null
  printf '%s' "$val"
}

TOKEN=$(get_or_set_secret "github-pat" "mario.rossi")
echo "Token caricato correttamente (lunghezza: ${#TOKEN} caratteri)."
unset TOKEN
```

---

## 4. Best Practice di Sicurezza

1. **Cronologia della shell:** Non inserire mai password in chiaro direttamente nei comandi o nei file committati su Git. Usa `read -rs` oppure passa i segreti tramite variabili d'ambiente effimere.
2. **Pulizia della memoria:** Esegui `unset NOME_VARIABILE` non appena il segreto non è più necessario nello script.
3. **Quoting delle variabili:** Racchiudi sempre tra doppi apici `"$ACCOUNT"`, `"$SERVICE"` e `"$SECRET"` per gestire correttamente eventuali spazi o caratteri speciali.
4. **Ambienti SSH / Headless:** In sessioni remote non grafiche, macOS non può mostrare finestre di conferma. Assicurati di sbloccare il keychain prima dell'esecuzione con `security unlock-keychain` oppure utilizza un keychain dedicato per l'automazione.
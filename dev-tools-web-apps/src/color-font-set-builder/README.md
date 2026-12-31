# Color & Font Set Builder

Applicazione web per creare scale di colori a partire da un colore base, verificarne il contrasto ed esportarle in CSS, design token e SVG.

Disponibile online: <https://massimo-cassandro.github.io/minimo/tools/color-font-set-builder/>

È ispirata a [Scale](https://hihayk.github.io/scale/) di [hihayk](https://github.com/hihayk).

## Come funziona

Un **progetto** contiene uno o più **set**, cioè scale di colori con un proprio nome (es. `primary`, `neutral`).

1. Indicare il nome del set e il colore base, che resta sempre invariato nella scala.
2. Per i colori scuri e per quelli chiari, scegliere separatamente quanti generarne e come variano luminosità, tinta e saturazione. Le variazioni sono progressive, dal colore base all'ultimo della scala, e sono calcolate in OKLCH.
3. Selezionare un colore della scala per modificarlo, rinominarlo, regolarlo rispetto al valore calcolato o aggiungere un colore intermedio accanto. Un colore modificato direttamente diventa *fisso*: non segue più le variazioni del set, finché non si sceglie *Usa il colore calcolato*.
4. Controllare il contrasto e usare *Esporta colori* per ottenere il risultato.

### Nomi dei colori

Se il nome del colore base è un numero, lo sono anche gli altri:

- **chiari**: si indica il nome dell'ultimo colore (predefinito `10`) e gli altri sono distribuiti a distanze uguali tra questo e il colore base, arrotondati a multipli di 5. Con base `100` e 9 colori si ottengono `90`, `80`, `70`… `10`; con 6 colori `85`, `70`, `55`, `40`, `25`, `10`. Se i colori sono troppi per i multipli di 5 disponibili, i nomi sono arrotondati all'unità
- **scuri**: si indica l'incremento (predefinito 50): `150`, `200`, `250`…

Se il nome del colore base non è un numero, gli altri sono del tipo `light-10` e `dark-50`.

### Notazione dei colori

Nelle impostazioni del progetto si sceglie la notazione dei valori mostrati ed esportati in CSS e token: HEX (predefinita), RGB, HSL, OKLab o OKLCH. L'SVG è sempre in HEX, per compatibilità con i programmi di grafica. La notazione non influisce sul calcolo delle scale, che avviene sempre in OKLCH, e nei campi si può scrivere un colore in qualsiasi formato CSS.

### Contrasto

Ogni colore è verificato in due modi, con l'esito WCAG 2:

- come primo piano, sui colori di sfondo del progetto (uno o due, bianco se non modificato)
- come sfondo, con i colori del testo del progetto (bianco e nero se non modificati)

Il dettaglio del singolo colore riporta anche il valore APCA, da considerare solo un'indicazione sperimentale.

## Esportazione

- **CSS**: custom properties con nomi del tipo `--primary-100`, racchiuse in `:root { … }` se non si disattiva l'opzione
- **Token JSON** e **Token MJS**: design token con `$value` e `$type`
- **SVG**: riquadri allineati, con nome e codice di ogni colore

Nei formati CSS e token si può aggiungere a ogni colore quello da usare per il testo (es. `--primary-100-fg`): è il più contrastato tra i colori del testo del progetto, oppure il bianco o il nero se non ne è impostato nessuno. Il suffisso `-fg` è modificabile; se si lascia vuoto, viene usato comunque `-fg`.

In tutti i formati si può usare un numero fisso di cifre nei nomi numerici (3, se non modificato), aggiungendo gli zeri iniziali: `--primary-050` invece di `--primary-50`.

Se il progetto ha più set, si può scegliere quali esportare (all'inizio sono tutti selezionati), ad esempio solo `primary`. I nomi dei colori restano gli stessi dell'esportazione completa; al nome del file si aggiungono i nomi dei set scelti, o `-parziale` se sono più di tre.

## Importazione da CSS

*Importa CSS* crea un nuovo progetto dalle custom properties di un progetto esistente, incollate o lette da uno o più file. Prima di creare il progetto si scelgono le serie da importare e il colore base di ognuna.

- Una serie è formata da almeno due colori con lo stesso prefisso e un suffisso numerico o tipico di una scala: `--primary-100`, `--blue1`, `--gray-light`. I gruppi con altri suffissi (es. `--status-success`, `--status-error`) sono elencati a parte e non sono selezionati.
- Sono riconosciuti tutti i formati di colore del CSS, anche tramite `var()`. Sono ignorati gli altri valori, i colori isolati e quelli semitrasparenti.
- **Tema scuro**: i valori definiti con `light-dark()`, in `@media (prefers-color-scheme: dark)` o con selettori come `.dark` e `[data-theme='dark']` formano una seconda serie, con `-dark` nel nome. I colori non ridefiniti sono ripresi dal tema chiaro.

I colori importati mantengono nome e valore originali (sono *fissi*). Si possono modificare singolarmente, oppure sostituire con una scala calcolata dal colore base (*Usa i colori calcolati*, nel set).

## Salvataggio

I progetti sono salvati automaticamente nel `localStorage` del browser: restano quindi solo su quel dispositivo e si perdono cancellando i dati del sito. Il salvataggio automatico si può disattivare per ogni progetto.

Per conservare una copia o passare a un altro browser, usare *Scarica progetto* e *Carica progetto* (file `.color-set.json`). Se il progetto caricato è già presente nel browser, l'applicazione chiede se sostituirlo o conservare entrambi.

## Sviluppo

I sorgenti sono in `src/core/` (calcoli, dati, esportazione) e `src/ui/` (interfaccia, in JS vanilla con i componenti di minimo). I comandi vanno eseguiti da `dev-tools-web-apps/`:

```bash
npm run "webpack WEB TOOLS dev"           # server di sviluppo
npm run "webpack WEB TOOLS prod"          # build in build/
npm run "build tokens color-font-set-builder"  # genera custom-properties.css
```

L'app ha un proprio set di custom properties, `custom-properties.css`, generato dai token di minimo e da quelli in `design-tokens/`, che li ridefiniscono dove serve (font, tema scuro, asterisco dei campi obbligatori). Il file non va modificato a mano: va rigenerato dopo ogni modifica dei token, anche di quelli di minimo.

Le modifiche previste sono in [TODO-font-set.md](TODO-font-set.md).

### Scelte tecniche

- **Struttura**: `src/core/` non dipende dal DOM, tranne `storage.js`, che usa `localStorage`. La build si può aprire anche da `file://`.
- **Modello di calcolo**: non è selezionabile. Con HSL o RGB le scale avrebbero passi di luminosità irregolari e variazioni di tinta indesiderate, quindi si usa sempre OKLCH, riportando i colori in sRGB. I dati del progetto restano in esadecimale, qualunque sia la notazione scelta.
- **Ordine dei colori**: nella pagina e nell'SVG vanno dagli scuri (a sinistra) ai chiari (a destra); CSS e token sono in ordine crescente di nome.
- **Bozza**: un progetto non salvato dall'utente è una bozza, unica, registrata a ogni modifica in una chiave a parte di `localStorage`. *Salva progetto* chiede il nome, assegna l'id e la trasforma in un progetto salvato (una chiave per progetto). *Salva automaticamente modifiche* riguarda solo i progetti salvati. All'accesso si riapre l'ultimo progetto su cui si lavorava.
- **Conflitti al caricamento di un file**: sono rilevati dall'id, non dal nome.
- **Esportazione parziale**: la selezione dei set non è salvata nel progetto ed è applicata dopo l'assegnazione dei nomi: con due set `primary`, il secondo resta `primary-2` anche se esportato da solo.
- **Importazione da CSS**: i valori originali sono conservati in `hex`, nelle regolazioni dei singoli colori (`tweaks`), perché non sono ricavabili con esattezza dal colore base.
- **Font dell'interfaccia**: JetBrains Mono è caricato da Google Fonts e non è incluso nella build; senza rete si usa un font monospace di sistema.

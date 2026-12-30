# color set builder

Applicazione web per generare una scala di colori partendo da un colore base inserito dall'utente

## funzionalità

* ispirato a <https://hihayk.github.io/scale/>
* applicazione in js vanilla, utilizzando il più possibile il fw minimo
* l'utente inserisce un colore, con possibilità di tuning tramite il picker nativo del browser e stabilisci quando valori nella gradazione chiara e quanti nella scura
* al set si deve poter stabilire un nome (ad esempio primary)
* possibilità di aggiungere ulteriori set di colori partendo da un nuovo colore base. Ogni set avrà il proprio nome
* l'insieme di set (uno o più) corrisponde ad un progetto, con un proprio nome. Al suo salvataggio (nello storage o nel config json, vedi dopo) vengono registrate automaticamente alcune info, data di creazione, data ultima modifica,ecc...? Possibilità inserimento descrizione facoltativa. Aggiunta automatica id univoco (decidere come generarlo)
* uno o due colori di sfondo (default: solo bianco) su cui verificare i colori generati, usati come primo piano


* per ognuna delle due scale può variare tinta, luminosità e saturazione, le modifiche si applicano a tutti i colori ella relativa scala
* per ogni colore deve essere possibile impostare un nome. 
  * Quello inserito di default è `100`, 
  * per gli altri proporre una scala automatica sulla base di un incremento inserito da qualche parte nella pagina. Possibilmente due incrementi differenziati per scala colori chiari e scuri  (ad esempio `10` per i chiari e `50` per gli scuri)
  * Se il nome del valore base è numerico, i nomi degli altri colori del set sono generati automaticamente in base al valore di incremento, sottraendolo nei chiari e aumentandolo negli scuri. Ad esempio se il colore base è 100, avremo 90, 80, 70... per i colori chiari; e `150`, `200`  per i colori scuri
* valutare se permettere un tuning aggiuntivo per singolo colore
* possibilità di aggiungere un colore intermedio tra due colori esistenti, auto calcolato, con possibilità di tuning
* possibilità di indicare uno o più colori da confrontare con ognuno dei colori generati ed ottenere il valore di contrasto ai fini dell'accessibilità, con relativo esito AAA, AA, fail ecc
  * valutare implementazione anche nuovi algoritmo contrasto
* esiste uno script temporaneo, creato per elaborare i risultati di <https://hihayk.github.io/scale/>: `dev-tools/svg-to-css-colors/svg-to-css-colors.mjs`. Da valutare se può essere utile


* il risultato finale si può scaricare in diversi modi:
  * copia o file css custom properties
  * copia o file json/mjs design tokens
  * copia o file codice svg dei vari colori in forma di riquadri allineati (con il nome)

* le impostazioni vengono salvate automaticamente in un local storage (o indexed-db), aggiungendosi sd eventuali set già presenti
* all'apertura della pagina dell'app, l'interfaccia mostra un menu o un pulsante cha apra un popup dai quali sia possibile richiamare uno dei set esistente mostrandone nome progetto e data di creazione/modifica
  * possibilità di rimuovere un set esistente e di evitare il suo salvataggio automatico (default false)
* possibilità di salvare un file json (o altro) con tutta la configurazione e con possibilità di ricaricarlo. Qualora il progetto esistesse già nello storage, il sistema deve chiedere se sostituirlo con quello caricato oppure deve dare la possibilità di cambiare i nomi di entrambi, vecchio e nuovo. In ogni caso ogni progetto avrà un id univoco, quindi possono cmq convivere con lo stesso nome

## Stato

Prima bozza funzionante (30/12/2026). Sorgenti in `src/core/` (calcoli, dati, esportazione, senza dipendenze dal DOM, tranne `storage.js` che usa `localStorage`) e `src/ui/` (interfaccia, con i componenti di minimo). Build con `npm run "webpack WEB TOOLS prod"` da `dev-tools-web-apps/`: la pagina è `build/color-set-builder/index.html`, apribile anche da `file://`.

Scelte effettuate:

* scale calcolate in OKLCH e riportate in sRGB; luminosità, tinta e saturazione di ogni scala variano in modo progressivo, dal colore base (invariato) all'ultimo colore, come nell'applicazione a cui è ispirato
* regolazione aggiuntiva per singolo colore: inclusa. I colori intermedi seguono i due colori adiacenti e sono regolabili
* contrasto: esito WCAG 2 per ogni colore; valore APCA solo nel dettaglio del colore, come indicazione sperimentale
* sulla pagina e nell'SVG i colori vanno dagli scuri (a sinistra) ai chiari (a destra); CSS e token restano in ordine crescente di nome
* verifica in due direzioni: colore generato come primo piano sugli sfondi del progetto e come sfondo dei colori del testo
* font JetBrains Mono caricato da Google Fonts e, per ora, non incluso nella build: senza rete viene usato un font monospace di sistema
* salvataggio in `localStorage`, una chiave per progetto; id univoco generato con `randomId` di minimo
* bozza e progetti salvati: un progetto non salvato dall'utente è una bozza, unica, registrata a ogni modifica in una chiave a parte e sostituita da «Nuovo progetto» o, se è aperta, da «Carica progetto» (con avviso). «Salva progetto» chiede il nome, assegna l'id e la trasforma in un progetto salvato. All'accesso si riapre l'ultimo progetto su cui si lavorava
* «Salva automaticamente modifiche» riguarda solo i progetti salvati: per la bozza è disattivato
* notazione dei colori (`src/core/notation.js`): riguarda solo visualizzazione ed esportazione, i dati restano in esadecimale. Il modello di calcolo non è selezionabile: resta OKLCH, perché con HSL o RGB le scale avrebbero passi di luminosità irregolari e variazioni di tinta indesiderate
* esportazione di singoli set: la selezione non è salvata nel progetto e a ogni apertura del popup i set sono tutti selezionati. È applicata dopo l'assegnazione dei nomi, quindi con due set `primary` il secondo resta `primary-2` anche se esportato da solo
* importazione da CSS (`src/core/css-import.js`): i valori originali sono conservati in `hex` nelle regolazioni dei singoli colori, perché non sono ricavabili con esattezza dal colore base. Il nome del set scuro ha il suffisso `-dark`
* conflitto al caricamento di un file: rilevato dall'id, non dal nome
* `dev-tools/svg-to-css-colors/svg-to-css-colors.mjs` non è stato utilizzato: esegue l'operazione inversa (da SVG a CSS), superflua se le scale sono generate qui. Differenza: lo script scrive i nomi a tre cifre (`090`), qui restano come nell'esempio sopra (`90`)

Da decidere o completare:

* [ ] 1 - verificare in Safari e Firefox (finora solo Chrome)

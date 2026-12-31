# TODO - Da Color Set Builder a Color & Font Set Builder

Bozza da discutere: nessuno step è stato avviato, tranne la rinomina di titolo e directory (31/12/2026).

Obiettivo: aggiungere ai set di colori la gestione dei font size fluidi, cioè scale di `clamp()` che variano in modo lineare tra due larghezze del viewport. Il riferimento è [font-size-clamp](https://github.com/walbo/font-size-clamp) di [walbo](https://github.com/walbo) ([versione online](https://clamp.font-size.app/)), che calcola un valore alla volta: qui si gestirebbe l'intera scala, con nomi, salvataggio ed esportazione.

È lo strumento già usato per i token `font.size` di minimo ([typography.minimo.tokens.mjs](../../../design-tokens/_src/typography.minimo.tokens.mjs)), che riportano in `$description` il link con la configurazione di ogni valore: la scala di minimo è quindi il caso d'uso ideale per le verifiche.

## Calcolo

Con tutti i valori in rem (quelli in px sono divisi per il font size di root, di norma 16):

```text
pendenza    = (fontMax - fontMin) / (viewportMax - viewportMin)
intercetta  = fontMin - viewportMin * pendenza
risultato   = clamp(fontMin, intercetta rem + (pendenza * 100)vw, fontMax)
```

Esempio, da 64 a 90rem: `.8rem` → `.9rem` = `clamp(.8rem, .5538rem + .3846vw, .9rem)`, cioè l'attuale `--font-size-sm` di minimo.

La formula va implementata autonomamente, senza copiare il codice di font-size-clamp, che risulta distribuito con licenza GPL-3.0.

## Step 0 - decisioni preliminari

* [ ] 0.1 - Organizzazione dell'interfaccia: colori e font nella stessa pagina, in due sezioni, oppure in due schede. *Proposta: due schede, con i dati del progetto in comune*
* [ ] 0.2 - Un solo set di font per progetto o più di uno (es. testi e titoli). *Proposta: più di uno, come per i colori*
* [ ] 0.3 - Larghezze minima e massima del viewport: uguali per tutto il set o modificabili per singola dimensione. *Proposta: del set (64 e 90rem se non modificate, come in minimo), senza eccezioni nella prima versione*
* [ ] 0.4 - Definizione delle dimensioni: minimo e massimo inseriti a mano, oppure calcolati da una dimensione base e da un rapporto (scala modulare, es. 1.2). *Proposta: a mano nella prima versione; la scala modulare in seguito, vedi 6.1*
* [ ] 0.5 - Dimensioni proposte per un nuovo set: vuoto o scala di minimo (da `xxs` a `3xl`, più `lead`). *Proposta: scala di minimo*
* [ ] 0.6 - Ambito: solo `font-size` o anche `line-height`, famiglia e peso. *Proposta: solo `font-size`*
* [ ] 0.7 - Progetti con soli font o soli colori: ammessi o no. Ora un progetto contiene sempre almeno un set di colori. *Proposta: ammessi*
* [ ] 0.8 - Identificativo interno (`APP_ID`, `minimo-color-set-builder`): è scritto nei file scaricati e nelle chiavi di `localStorage`, quindi cambiandolo i progetti esistenti non sarebbero più letti senza una conversione. *Proposta: non cambiarlo*
* [ ] 0.9 - Vecchio indirizzo `/tools/color-set-builder/`: pagina di reindirizzamento al nuovo o eliminazione. *Proposta: reindirizzamento*

## Step 1 - rinomina in color-font-set-builder

* [x] 1.1 - Titolo nell'interfaccia, nella pagina iniziale e nei readme
* [x] 1.2 - Directory dell'app, file dei token, id dell'elemento radice in `index.ejs` e `index.js`
* [x] 1.3 - `webpack.config.mjs` (entry, pagina, custom properties, percorsi di PurgeCSS), script in `package.json`, link in `home/home.js`
* [x] 1.4 - Indirizzi nei readme (anche in `dev-tools/svg-to-css-colors/`); per il reindirizzamento vedi 0.9
* [ ] 1.5 - Estensione dei file scaricati: da `.color-set.json` a `.color-font-set.json`; quelli già scaricati restano utilizzabili

## Step 2 - calcolo e dati

* [ ] 2.1 - `src/core/font-scale.js`: conversione px/rem, calcolo del `clamp()`, arrotondamento a 4 decimali
* [ ] 2.2 - Casi particolari: minimo e massimo uguali (valore semplice, senza `clamp()`), minimo maggiore del massimo, larghezze uguali o invertite
* [ ] 2.3 - `src/core/project.js`: set di font nel progetto, nuova versione dei dati, lettura dei progetti esistenti
* [ ] 2.4 - Verifica: i valori ottenuti coincidono con quelli dei token `font.size` di minimo

## Step 3 - interfaccia

* [ ] 3.1 - Scheda del set di font: nome, larghezze del viewport, unità (px o rem), font size di root
* [ ] 3.2 - Elenco delle dimensioni: nome, minimo, massimo, `clamp()` risultante con copia; aggiunta, eliminazione, ordinamento
* [ ] 3.3 - Anteprima: testo di prova modificabile e larghezza del viewport simulata, con il valore in px di ogni dimensione
* [ ] 3.4 - Avviso di accessibilità: se il massimo supera 2,5 volte il minimo, il testo potrebbe non raggiungere il 200% con lo zoom (WCAG 1.4.4)
* [ ] 3.5 - Testi e descrizione della pagina, pulsante *Esporta colori* da rinominare

## Step 4 - esportazione e importazione

* [ ] 4.1 - CSS: `--font-size-sm: clamp(…)`, con commento facoltativo che riporta i valori di partenza
* [ ] 4.2 - Token JSON e MJS: stessa struttura di minimo (`font.size.sm`, `$type: 'string'`); ora il tipo è sempre `color`
* [ ] 4.3 - Scelta dei set da esportare estesa ai font; opzioni dei soli colori e formato SVG non disponibili se si esportano solo font
* [ ] 4.4 - Importazione da CSS di `--font-size-*`: minimo e massimo si leggono dal `clamp()`, le larghezze del viewport si ricavano dalla formula inversa, con un piccolo scarto dovuto agli arrotondamenti

## Step 5 - verifiche e documentazione

* [ ] 5.1 - Readme: gestione dei font size e citazione di font-size-clamp
* [ ] 5.2 - Verifica in Chrome, Safari e Firefox (per la parte dei colori finora solo Chrome)
* [ ] 5.3 - Lint, build e controllo delle custom properties non risolte

## Step 6 - possibili sviluppi

* [ ] 6.1 - Scala modulare: dimensioni calcolate da base e rapporto, anche diversi per viewport minimo e massimo
* [ ] 6.2 - Importazione dagli indirizzi di clamp.font-size.app (parametro `config`), già presenti nei token di minimo
* [ ] 6.3 - Stesso calcolo per altre dimensioni (spaziature, raggi)

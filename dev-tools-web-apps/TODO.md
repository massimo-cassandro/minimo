# TODO - riorganizzazione dev-tools-web-apps

Obiettivo: riunire in un'unica applicazione, **Theme Builder**, gli strumenti che impostano i parametri di un nuovo progetto. I primi due moduli sono i colori (l'attuale *Color & Font Set Builder*) e i font size fluidi (nuovo). In seguito se ne potranno aggiungere altri (line height, headings, ...).

Le web app previste sono due, Theme Builder e Image cropper (al momento sospesa), collegate da un menu comune.

![mockup](TODO.jpg)

## Impostazione generale

### Directory

- `src/theme-builder/`: la nuova app, con una subdir per ogni modulo. Layout e custom properties sono condivisi tra i moduli
- `src/shared/`: menu di navigazione e altre parti comuni a tutte le web app
- `src/color-font-set-builder/`: l'app attuale, che resta utilizzabile e invariata fino al passaggio finale (step 7)
- `src/home/`: eliminata (1/1/2027). `src/index.ejs` contiene solo il reindirizzamento da `/minimo/tools`, per ora all'app attuale e poi a Theme Builder

Ogni push su `main` pubblica il contenuto di `build/`: per questo il reindirizzamento punta all'app attuale finché la nuova non è completa.

### Interfaccia

- **Menu comune**: Dev Tools, link alle web app, link a GitHub
- **Sopra le tab, sempre visibili**: nome del progetto, stato del salvataggio, pulsante *Salva progetto*
- **Tab Impostazioni progetto**: nome, descrizione, salvataggio automatico, *Progetti salvati*, *Nuovo progetto*, *Scarica progetto*, *Carica progetto*, *Importa CSS* (colori e font, in futuro anche altro)
- **Tab Colori**: l'applicazione attuale, compresa la notazione dei colori
- **Tab Font clamp**: nuova
- **Tab Esporta**: allineata al bordo destro, riguarda tutti i moduli (CSS, JSON, MJS, SVG per i soli colori)

### Dati del progetto

Ogni modulo ha una propria sezione, al posto dei campi dei colori nella radice del progetto:

```js
{
  app, version, id, name, description, createdAt, updatedAt, autosave,
  colors: { notation, backgrounds, compare, sets },
  fonts: { sets } // un solo set nella prima versione
}
```

L'app attuale e la nuova hanno la stessa origine, quindi lo stesso `localStorage`. L'app attuale non controlla la versione dei dati che legge da lì e scarta i campi che non conosce: con le stesse chiavi cancellerebbe i dati dei font. La nuova app usa perciò un `APP_ID` diverso e **copia** i progetti esistenti, senza modificare gli originali.

## Step 0 - decisioni preliminari

* [x] 0.1 - Nome: *Theme Builder*, dir `theme-builder`, file `.theme.json`. Nome confermato
* [x] 0.2 - Interfaccia: una tab per modulo, con i dati del progetto in comune
* [x] 0.3 - Set di font: uno solo per progetto, salvato in un array per poterlo estendere. Con più set i nomi `--font-size-*` richiederebbero un prefisso
* [x] 0.4 - Larghezze del viewport: uguali per tutto il set. Valori iniziali 64 e 90rem, letti dai breakpoint `large` e `xxlarge` di [custom-media.js](../src/custom-media.js)
* [x] 0.5 - Dimensioni: minimo e massimo inseriti a mano. La scala modulare è rimandata, vedi 8.1
* [x] 0.6 - Dimensioni proposte per un nuovo progetto: scala di minimo (da `xxs` a `3xl`, più `lead`), modificabile
* [x] 0.7 - Ambito del modulo font: solo `font-size`
* [x] 0.8 - Progetti con soli colori o soli font: ammessi
* [x] 0.9 - `APP_ID`: nuovo, con copia dei progetti esistenti e lettura dei file `.color-set.json`
* [x] 0.10 - Vecchio indirizzo `/tools/color-set-builder/`: nessun reindirizzamento
* [x] 0.11 - Commento con il range del viewport (`64-90rem`): conservato nell'esportazione, senza il link a clamp.font-size.app

## Step 1 - base comune

### 1.1 - Configurazione di `src/theme-builder/`
    * [x] 1.1.1 - Pagina di base, entry e percorsi di PurgeCSS in `webpack.config.mjs`
    * [ ] 1.1.2 - Design token e `custom-properties.css` propri, script in `package.json`. Per ora `appsCustomPropsFiles` usa le custom properties di minimo

* [ ] 1.2 - `src/shared/`: menu di navigazione. Image cropper non va collegata finché è sospesa
* [ ] 1.3 - `jsconfig.json`: includere `../declarations.d.ts`, escludere `build/` e `src/TODO img-cropper/`
* [ ] 1.4 - Struttura dei dati per moduli, normalizzazione, versione
* [ ] 1.5 - Lettura dei dati esistenti: copia dei progetti (e della bozza) da `localStorage` al primo avvio, caricamento dei file `.color-set.json`. I dati dell'app attuale non vanno modificati
* [ ] 1.6 - Gestione del progetto (bozza, salvataggio, apertura, conflitti) in un modulo separato dall'interfaccia. Ora è in `initApp()`, in [app.js](src/color-font-set-builder/src/ui/app.js)
* [ ] 1.7 - `tab-config.js`: sequenza delle tab e modulo collegato a ognuna. Ogni modulo dichiara etichetta, interfaccia, normalizzazione dei dati, esportazione e importazione da CSS, così per aggiungerne uno non si modifica il resto
* [ ] 1.8 - Tab: ruoli ARIA, uso da tastiera, tab attiva nell'URL (es. `#colors`), pannelli nascosti e non ricreati
* [ ] 1.9 - Nome del progetto, stato e *Salva progetto* sopra le tab
* [ ] 1.10 - Tab *Impostazioni progetto*

## Step 2 - colori

* [ ] 2.1 - Revisione dettagliata della struttura dell'app attuale, da discutere prima di importarla. `src/core/` è già separato dall'interfaccia e si può riusare quasi tutto; `app.js` e `app.module.css` vanno divisi
* [ ] 2.2 - Importazione nella tab, con la notazione dei colori spostata qui dalle impostazioni del progetto
* [ ] 2.3 - Errori ts: con TypeScript 5.9 sono 33, di cui 7 risolti da 1.3. Gli altri 26 sono quasi tutti tipi troppo generici (`Element | Text` nelle callback di `domBuilder`, `string | number` in `field()`)
* [ ] 2.4 - Readme: differenze rispetto a Scale, vedi *Note*
* [ ] 2.5 - Verifica: stessi colori e stessi nomi dell'app attuale, a parità di progetto

## Step 3 - font clamp

Scopo: produrre le custom properties `--font-size-*` di minimo, modificabili progetto per progetto. I valori di partenza sono quelli di [typography.minimo.tokens.mjs](../design-tokens/_src/typography.minimo.tokens.mjs).

Il riferimento è [font-size-clamp](https://github.com/walbo/font-size-clamp) di [walbo](https://github.com/walbo) ([versione online](https://clamp.font-size.app/)), che calcola un valore alla volta: qui si gestisce l'intera scala. La formula va implementata autonomamente, senza copiare il codice di font-size-clamp, che risulta distribuito con licenza GPL-3.0.

Con tutti i valori in rem (quelli in px sono divisi per il font size di root, di norma 16):

```text
pendenza    = (fontMax - fontMin) / (viewportMax - viewportMin)
intercetta  = fontMin - viewportMin * pendenza
risultato   = clamp(fontMin, intercetta rem + (pendenza * 100)vw, fontMax)
```

Esempio, da 64 a 90rem: `.8rem` → `.9rem` = `clamp(.8rem, .5538rem + .3846vw, .9rem)`, cioè l'attuale `--font-size-sm` di minimo. Con 4 decimali la formula riproduce esattamente tutti i 10 token `font.size`.

* [ ] 3.1 - Calcolo: conversione px/rem, `clamp()`, arrotondamento a 4 decimali
* [ ] 3.2 - Casi particolari: minimo e massimo uguali (valore semplice, senza `clamp()`), minimo maggiore del massimo, larghezze uguali o invertite
* [ ] 3.3 - Test automatico in `test/`: i valori coincidono con i token `font.size` di minimo
* [ ] 3.4 - Impostazioni del set: larghezze del viewport, unità (px o rem), font size di root
* [ ] 3.5 - Elenco delle dimensioni: nome, minimo, massimo, `clamp()` risultante con copia; aggiunta, eliminazione, ordinamento
* [ ] 3.6 - Anteprima: testo di prova modificabile e larghezza del viewport simulata, con il valore in px di ogni dimensione
* [ ] 3.7 - Avviso di accessibilità: se il massimo supera 2,5 volte il minimo, il testo potrebbe non raggiungere il 200% con lo zoom (WCAG 1.4.4)

## Step 4 - esportazione e importazione

* [ ] 4.1 - Tab *Esporta*: scelta dei moduli e dei set da esportare, opzioni di ogni modulo visibili solo se è selezionato, SVG disponibile solo per i colori
* [ ] 4.2 - CSS: `--font-size-sm: clamp(…); /* 64-90rem */`
* [ ] 4.3 - Token JSON e MJS: stessa struttura di minimo (`font.size.sm`, `$type: 'string'`, range in `$description`). Ora il tipo è sempre `color`
* [ ] 4.4 - File scaricati con estensione `.theme.json`
* [ ] 4.5 - Importazione da CSS di `--font-size-*`: minimo e massimo dal `clamp()`, larghezze del viewport dal commento. Se il commento manca si usa la formula inversa, arrotondando il risultato (es. 64,015 → 64)
* [ ] 4.6 - *Importa CSS*: scelta tra nuovo progetto e aggiunta a quello corrente (ora crea sempre un nuovo progetto)

## Step 5 - aspetto

* [ ] 5.1 - Nuova favicon
* [ ] 5.2 - Nuovo font dell'interfaccia

## Step 6 - verifiche e documentazione

* [ ] 6.1 - Readme di Theme Builder, con la citazione di font-size-clamp e Scale
* [ ] 6.2 - Verifica in Chrome, Safari e Firefox (per la parte dei colori finora solo Chrome)
* [ ] 6.3 - Verifica della copia dei progetti esistenti, con l'app attuale ancora funzionante sui propri dati
* [ ] 6.4 - Lint, build e controllo delle custom properties non risolte

## Step 7 - passaggio alla nuova app

* [ ] 7.1 - `src/index.ejs`: reindirizzamento da `/minimo/tools` a Theme Builder invece che all'app attuale
* [x] 7.2 - Eliminazione di `src/index.css` (1/1/2027): gli stili sono passati nel css dell'app attuale e in `webpack.config.mjs` `mainEntry` è `null`, quindi ogni app deve avere il proprio set in `appsCustomPropsFiles`
* [ ] 7.3 - Eliminazione di `src/color-font-set-builder/`, dei relativi script in `package.json` e dei riferimenti in `webpack.config.mjs`
* [ ] 7.4 - Aggiornamento dei link e degli indirizzi nei readme (anche in `dev-tools/svg-to-css-colors/`)

## Step 8 - possibili sviluppi

* [ ] 8.1 - Scala modulare: dimensioni calcolate da base e rapporto, anche diversi per viewport minimo e massimo
* [ ] 8.2 - Importazione dagli indirizzi di clamp.font-size.app (parametro `config`), già presenti nei token di minimo
* [ ] 8.3 - Stesso calcolo per altre dimensioni (spaziature, raggi)
* [ ] 8.4 - Altri moduli: line height, headings, ...
* [ ] 8.5 - Più set di font per progetto (es. testi e titoli)

## Note

### Differenze rispetto all'algoritmo di Scale

[Scale](https://github.com/hihayk/scale) ruota la tinta e aumenta la saturazione in HSL, poi mescola il colore con il bianco o con il nero. L'app attuale varia invece la luminosità in OKLCH, mantiene il croma in proporzione al massimo rappresentabile in sRGB (senza superare quello del colore base) e attenua progressivamente i chiari: i passi di luminosità sono più regolari.

I parametri non sono trasferibili da un'app all'altra. Sono diversi anche i valori predefiniti: Scale applica rotazione e saturazione (67 e 20 per i chiari, -51 e 14 per gli scuri), l'app attuale nessuna delle due. Inoltre in Scale il verso della rotazione è invertito.

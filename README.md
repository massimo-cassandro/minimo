# Minimo

Il mio framework leggero + utilità

Demo: <https://massimo-cassandro.github.io/minimo/>

## Installazione


```bash
npm i @massimo-cassandro/minimo // NB: attualmente su store locale
```

> Nota: le configurazioni stylelint ed eslint sono incluse in minimo (non serve un'installazione separata) — vedi [dev-tools/stylelint-config/README.md](dev-tools/stylelint-config/README.md) e [dev-tools/eslint-config/README.md](dev-tools/eslint-config/README.md).

> Nota: **minimo** è pensato per essere usato con webpack, con la configurazione disponibile nella [cartella starter-kit](./dev-tools/starter-kit/) di questo repository. Se vengono apportate modifiche (ad esempio al modo in cui vengono importati i file SVG), il funzionamento potrebbe non essere quello atteso.
>

Dopo aver installato il pacchetto, per installare tutti i moduli webpack e tutti i vari file necessari, usare lo script `./dev-tools/starter-kit/starter-install.sh`, eseguendo:

```bash
zsh ./node_modules/@massimo-cassandro/minimo/dev-tools/starter-kit/starter-install.sh
```

Per avviare un progetto **prima** di installare l'intero pacchetto, scaricare solo la cartella `starter-kit` dal tarball npm ed eseguire lo script da lì:

```bash
curl -sL "$(npm view @massimo-cassandro/minimo dist.tarball)" | tar xz package/dev-tools/starter-kit
zsh package/dev-tools/starter-kit/starter-install.sh
rm -rf package
```

---

## Design tokens

Minimo include un insieme di design token e alcune utilità per gestirli. Vedi il [readme dei Design Tokens](design-tokens/README.md).

## Dev Tools

La cartella [`dev-tools`](./dev-tools/README.md) contiene un insieme di utilità CLI Node.js indipendenti per la gestione di un progetto web: aggiornamento delle dipendenze, incremento della versione e del changelog, generazione e ottimizzazione di icone SVG e favicon. Sono pubblicate insieme al pacchetto `minimo` ed esposte tramite le voci `bin` di `package.json` (`update-version`, `upd@m`, `svgIconsTools`, `create-favicons`); vedi il [README di Dev Tools](./dev-tools/README.md) per l'elenco completo e le istruzioni d'uso.


## Grid

File: `src/css/grid.css`, `src/css/grid-responsive.css` e `src/css/grid-flex-responsive-utilities.css` (vanno importati tutti, in quest'ordine; `minimo.css` li include già). Le classi di allineamento e gap sono in comune con `.flex` (v. [Utilità flex e grid](#utilità-flex-e-grid)).

Due classi contenitore, con le stesse regole di base (`display: grid`, colonne di uguale larghezza, `gap: var(--flex-grid-gap)`):

- **`.grid`**: colonne con passaggi impliciti: 1 colonna, 2 da `medium`, 4 da `large`. `.grid-{n}` (2-10) imposta il numero di colonne da `large` in su; `.span-{n}` (2-6) sugli elementi figli ne regola l'ampiezza da `large` (a `medium` `.span-2`/`.span-3`/`.span-4` occupano 2 colonne).
- **`.grid-responsive`**: nessun passaggio implicito: 1 colonna finché non indicato altro con le classi responsive.

Si passa da una modalità all'altra cambiando solo la classe del contenitore.

### Classi responsive

Utilizzabili sia con `.grid-responsive` che con `.grid` (in questo caso sovrascrivono i passaggi impliciti). La cascata è mobile-first: ogni breakpoint mantiene il valore del precedente finché non viene ridefinito.

| Prefisso | Da (viewport)                | Contenitore (2-10 colonne) | Elementi (span 2-6) |
| -------- | ---------------------------- | -------------------------- | ------------------- |
| `xs`     | sempre (nessuna media query) | `.grid-xs-{n}`             | `.span-xs-{n}`      |
| `sm`     | `small` (25rem)              | `.grid-sm-{n}`             | `.span-sm-{n}`      |
| `md`     | `medium` (47.5rem)           | `.grid-md-{n}`             | `.span-md-{n}`      |
| `lg`     | `large` (64rem)              | `.grid-lg-{n}`             | `.span-lg-{n}`      |
| `xl`     | `xlarge` (80rem)             | `.grid-xl-{n}`             | `.span-xl-{n}`      |
| `xxl`    | `xxlarge` (90rem)            | `.grid-xxl-{n}`            | `.span-xxl-{n}`     |

```html
<!-- 1 colonna, 2 da medium, 3 da large -->
<div class="grid-responsive grid-md-2 grid-lg-3">
  <div class="span-lg-2">…</div>
  <div>…</div>
</div>
```

### Altre classi

- `.grid-full-row` (figlio): occupa tutta la riga
- `.grid-item-last` (figlio): si posiziona nell'ultima colonna
- `.grid-new-row`: inizia una nuova riga

Le regole di base hanno specificità zero (`:where()`) e si possono sovrascrivere facilmente.

`grid-responsive.css` è generato da `npm run build-grid-responsive-css` (`scripts/build-grid-responsive-css.mjs`, dove si configurano breakpoint e intervalli di colonne e span): non modificarlo a mano.

## Utilità flex e grid

File: `src/css/grid-flex-responsive-utilities.css`, da importare dopo `flex.css` e/o `grid.css` (`minimo.css` lo include già).

Classi del contenitore, valide con `.flex`, `.grid` e `.grid-responsive` (specificità 0,2,0: prevalgono sulle regole base indipendentemente dall'ordine degli import):

- `.align-items-{start|center|end|stretch|baseline}`
- `.justify-content-{start|center|end|space-between|space-around|space-evenly}`
- `.align-content-{start|center|end|space-between}`
- `.gap-{0|2}`, `.row-gap-{0|2}`, `.column-gap-{0|2}` (multipli di `--flex-grid-gap`)

Classi degli elementi figli (globali):

- `.align-self-{start|center|end|stretch}`
- `.justify-self-{start|center|end|stretch}` (senza effetto negli elementi flex)

Ogni classe ha la variante responsive con l'infisso del breakpoint (`sm`, `md`, `lg`, `xl`, `xxl`, stessi valori delle classi responsive della grid), es. `.align-items-md-center`, `.justify-content-lg-space-between`, `.gap-md-2`, `.align-self-xl-end`. La cascata è mobile-first.

```html
<div class="flex justify-content-space-between align-items-md-center">…</div>
```

`.justify-content-flex-end` è stata sostituita da `.justify-content-end`.

Il file è generato da `npm run build-grid-flex-responsive-utilities-css` (`scripts/build-grid-flex-responsive-utilities-css.mjs`, dove si configurano breakpoint e classi): non modificarlo a mano.

## Documentazione e demo

[Documentazione](docs/README.md)

[Demo](https://massimo-cassandro.github.io/minimo/) (in lavorazione)


# minimo TODO

Interventi di carattere generale o che riguardano più parti di `src/`. I TODO specifici di un componente o di uno strumento stanno nella rispettiva cartella (`TODO.md`, `TODO-refactoring.md`) o come commento `TODO` nel codice.

---

## Da valutare
  * integrazione con https://github.com/amiryxe/easy-number-separator
  * ripensare il nome della classe per btn-hollow o quanto meno aggiungere un alias btn-outline-* per compatibilità per progetti migrati da bootstrap


## V2
  * vedi TODO con `epic=v2`
  * aggiungi sezione `breaking changes` nel readme per documentare cosa va aggiornato nel passare da v1 a v2

## CUSTOM PROPERTIES
  * aggiungere prefisso (`mm-`) a tutte le custom properties **generiche/base** di minimo (`--size-*`, `--color-*`, `--radius-*`, `--body-text-color`, `--body-background-color`, `--z-index-*`, ...), per evitare collisioni con custom properties di progetti che integrano minimo. Non serve invece sui token già namespaced per componente (`--malert-*`, `--sf-macro-*`, `--up-*`, ...), poco a rischio di collisione. Breaking change: in versione 2. Da accompagnare con uno script di migrazione (find/replace sui nomi noti delle custom properties) per i progetti esistenti.

  * eliminare, dove possibile, le custom properties interne `--_*` non necessarie, per semplificare (già segnalato per i pulsanti in `css/buttons/status-buttons.css`, `TODO[epic=v2]`). Sono usate in circa 20 file: pulsanti (`buttons*.css`, `status-buttons.css`, `btn-close.css`), `alerts.css`, `forms/` (`select.css`, `switch.css`, `validation.css`), `grid.css`/`grid-responsive.css` e nei CSS di vari componenti. Valutare caso per caso: vanno mantenute quelle che fanno da meccanismo (es. `--_cols` della grid, le props impostate dal JS come `--_hsi-*` di h-scroll-indicator e `--_digits`/`--_cols` di mini-nav di json-table); le altre vanno sostituite dalle custom properties globali o del componente

## MINIMO
  * completare readme

  * docs -> build con JSDoc

  * capire come organizzare la dir `snippets`

  * analisi di `src/components` e `src/utilities` (esclusi i sotto-dir con prefisso `TODO` e `vanilla-cookie-consent`, non ancora in uno stato stabile)

  * peer dependency opzionali importate staticamente da moduli esportati in `src/index.js`: `blurhash` è dichiarata opzionale, ma `components/unsplash-page/unsplash-page.js` (esportato dall'index) la importa staticamente, quindi chi importa da `@massimo-cassandro/minimo` deve averla installata, altrimenti webpack fallisce (`Can't resolve 'blurhash'`; emerso in ADA il 23/11/2026). Soluzioni: dichiararla dipendenza normale, oppure togliere `unsplashPage` dall'index (import dal percorso del componente) o caricarla con `import()` dinamico. Verificare lo stesso per le altre peer opzionali (`@svgdotjs/svg.js`, `vanilla-cookieconsent`)

  * inserire info per uso con html-css-class-completion: https://marketplace.visualstudio.com/items?itemName=Zignd.html-css-class-completion

## FORM
  * nuovo componente che combini la gestione del submit del form (`disable-btns-on-submit`, `enable-submit-btns`, `validation-error-class`, `form-reset-submit`) in un unico componente. Da valutare. In caso positivo valutare se marcare come `@deprecated` le vecchie funzioni, ma mantenerle per compatibilità (in una nuova dir `deprecated`?) (vedi commento in `validation-error-class`). Considerare che `disableBtnsOnSubmit` ha senso in tutte le situazioni in cui non sia necessario un listener submit ad hoc

### Campi "simulati"

In ADA (ticket biglietteria, file ada-frontend/apps/ticket-biglietteria/tkt-bglt-scheda.shared.css)
abbiamo creato un elenco di "campi info": coppie etichetta/valore in sola lettura che
hanno lo stesso aspetto dei campi di un form, ma senza controlli. Vorrei portarlo in minimo
come componente generico.

Prima di tutto verifica se minimo ha già qualcosa di analogo (description list, campi in sola
lettura, varianti di `form-group` o di `form-control-plaintext`). Se c'è, proponi come estenderlo
invece di duplicarlo.

Markup usato in ADA:

```html
  <dl class="tkt-info">
    <div>
      <dt class="form-label">Oggetto</dt>
      <dd>…</dd>
    </div>
    …
  </dl>
 ```

- un `<div>` per ogni coppia (è HTML valido dentro `<dl>`): fa da contenitore come `.form-group`
- `<dt>` usa `.form-label` per avere lo stesso aspetto delle label dei form
- `<dd>` imita il campo in sola lettura: bordo solo in basso e a sinistra, angolo in basso a sinistra arrotondato
- se possibile, sarebbe utile poter evitare l'assegnazione della classe `form-label`, se si può far in modo che sia ereditata dalla stessa regola cambiano il selettore (es `.form-label, .tkt-info dt`, riducendo la specificità)


CSS usato in ADA:

```css
.tkt-info {
  margin-block-end: 0;
  > div {               /* stessa geometria di .form-group */
    display: flex;
    flex-flow: column nowrap;
    gap: var(--size-xxs);
    padding-block: var(--form-group-padding-block);
  }
  dt { font-weight: inherit; }   /* annulla il bold di dt */
  dd {
    padding-block: var(--size-xxs);
    padding-inline-start: var(--size-sm);
    margin: 0;
    border: 1px var(--neutral-30);
    border-style: none none solid solid;
    border-radius: 0 0 0 var(--radius-xs);
  }
}
```

Cosa ti chiedo:
1. scegli un nome di classe coerente con le convenzioni di minimo (tkt-info è specifico di ADA)
2. sostituisci i valori fissi (colore e raggio del bordo, padding del dd) con custom property
   del componente, se in minimo è la prassi, con i token attuali come default
3. valuta se .form-label sul dt è necessaria o se il componente può dare da solo lo stile
   all'etichetta (per esempio con dt e dd dentro il proprio contenitore), così il markup
   non dipende dalle classi dei form
4. controlla che il componente si allinei bene se sta accanto a form-group veri, anche
   dentro .grid / .grid-responsive
5. aggiungi documentazione e una pagina di test/demo, come per gli altri componenti


## UTILITIES
  * `utilities/relative-date.js` — `new Intl.RelativeTimeFormat('it', ...)` è hardcoded a `'it'` invece di usare `opts.locale` (che invece viene usato correttamente per `toLocaleString`): bug di correttezza oltre che micro-perf (nessun riuso dell'istanza tra chiamate/tick del `setInterval`)

  * `utilities/generate-pwd.js` — usa `Math.random()` (non crittograficamente sicuro) invece di `crypto.getRandomValues`, a differenza di `utilities/random-id.js` che lo fa correttamente. Trattandosi di generazione password, andrebbe allineato

  * `utilities/dom-builder-helpers/form-tags.js` — usa ancora la sintassi JSDoc `function(...)`, non supportata da TypeScript 7: applicare la stessa correzione già fatta in `dom-builder.js`
  * completare check vecchi file in _wrk

## CSS
  * `table.css` — ricontrollare uso custom props, aumentare personalizzazione

  * `forms/form-control.css` — abbreviare prefisso custom props
  * badge: passare a squircles  https://jespervos.com/craft/squircles

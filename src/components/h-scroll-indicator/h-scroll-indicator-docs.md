# <a id="indice"></a>`hScrollIndicator` – indicatore di scroll orizzontale

1. [Introduzione](#introduzione)
2. [Quick start](#quick-start)
    - 2.1 [Importazione](#importazione)
    - 2.2 [Utilizzo da markup (`autoInit`)](#utilizzo-markup)
    - 2.3 [Utilizzo da script](#utilizzo-script)
3. [Parametri](#parametri)
    - 3.1 [Precedenza](#precedenza)
    - 3.2 [Sticky](#sticky)
4. [API](#api)
5. [Markup generato](#markup)
6. [Interazione](#interazione)
7. [Stile e custom properties](#stile)
8. [Accessibilità](#accessibilita)
9. [Errori e avvisi in console](#errori)
10. [Limiti noti](#limiti)

## <a id="introduzione"></a>Introduzione

Le tabelle (e in generale i contenuti) più larghe del proprio contenitore stanno di solito dentro un elemento con `overflow-x: auto` (es. `.table-responsive`): la barra di scroll nativa compare solo in fondo al contenitore e, su macOS, resta nascosta finché non si scorre. Molti utenti non si accorgono che il contenuto si può scorrere in orizzontale.

`hScrollIndicator` aggiunge al contenitore un **indicatore molto sottile, sempre visibile quando c'è overflow orizzontale**, per default sopra il contenitore. Mostra quale parte del contenuto si sta vedendo e si può usare per scorrere. Senza overflow l'indicatore è nascosto e non occupa spazio.

Il contenitore e la sua barra di scroll nativa non vengono modificati: l'indicatore è un elemento separato, fratello del contenitore. È una utility (non un web component), senza dipendenze esterne.

[↑ indice](#indice)

## <a id="quick-start"></a>Quick start

### <a id="importazione"></a>Importazione

```js
import { hScrollIndicator } from '@massimo-cassandro/minimo/h-scroll-indicator';
// oppure
import { hScrollIndicator } from '@massimo-cassandro/minimo';
```

Il CSS module del componente viene importato dal modulo JS. Le custom properties `--hsi-*` sono definite in `custom-properties.css` di minimo; in un progetto che non lo usa vanno definite a parte (vedi [Stile e custom properties](#stile)).

### <a id="utilizzo-markup"></a>Utilizzo da markup (`autoInit`)

```html
<div class="table-responsive h-scroll-indicator" tabindex="0">
  <table class="table">…</table>
</div>

<div class="table-responsive h-scroll-indicator" tabindex="0" data-hsi-position="both" data-hsi-sticky>
  <table class="table">…</table>
</div>
```

```js
hScrollIndicator.autoInit(); // tutti gli elementi con classe h-scroll-indicator nel documento
```

`hScrollIndicator.autoInit(root = document, options = {})` attiva gli elementi con la classe `h-scroll-indicator` presenti dentro `root` al momento della chiamata (gli elementi aggiunti in seguito richiedono una nuova chiamata, che attiva solo quelli nuovi). Le opzioni passate qui valgono per tutti gli elementi, ma gli attributi `data-hsi-*` del singolo elemento hanno la precedenza. Restituisce l'array delle istanze.

### <a id="utilizzo-script"></a>Utilizzo da script

```js
const hsi = hScrollIndicator(document.querySelector('.table-responsive'), {
  position: 'top',   // 'top' | 'bottom' | 'both'
  sticky: false,
  className: null,
});

hsi.update();   // ricalcolo manuale (di norma non serve)
hsi.destroy();  // rimuove indicatore, listener e observer
```

`hScrollIndicator(target, options = {})`:

- con un **elemento** restituisce l'istanza (o `null` se l'elemento non è inserito nel documento);
- con un **selettore** o un **elenco di elementi** (NodeList, array) restituisce l'array delle istanze.

Se un contenitore è già inizializzato viene restituita l'istanza esistente e le nuove opzioni vengono ignorate: per cambiarle, `destroy()` e nuova inizializzazione. Non si crea mai un secondo indicatore sullo stesso contenitore.

[↑ indice](#indice)

## <a id="parametri"></a>Parametri

| Parametro | Attributo | Default | Descrizione |
|---|---|---|---|
| `position` | `data-hsi-position` | `'top'` | Posizione dell'indicatore: `'top'` (sopra il contenitore), `'bottom'` (sotto), `'both'` (sopra e sotto) |
| `sticky` | `data-hsi-sticky` | `false` | L'indicatore superiore resta visibile mentre si scorre la pagina (vedi [Sticky](#sticky)). Attributo senza valore = `true` |
| `className` | `data-hsi-class-name` | `null` | Classi aggiuntive dell'elemento indicatore (anche più indicatori con `'both'`) |
| `debug` | — | `false` | Avvisi sui parametri non riconosciuti anche fuori dall'ambiente di sviluppo |

### <a id="precedenza"></a>Precedenza

Dalla più alta alla più bassa:

1. opzioni passate a `hScrollIndicator()`
2. attributi `data-hsi-*` del contenitore
3. opzioni comuni passate a `hScrollIndicator.autoInit()`
4. default predefiniti

### <a id="sticky"></a>Sticky

Con `sticky: true` l'indicatore superiore ha `position: sticky` e `top: var(--hsi-sticky-top)` (default `0px`): scorrendo la pagina resta in cima alla finestra finché è visibile il **genitore del contenitore** (l'indicatore è suo figlio, quindi non può uscirne). Utile con tabelle più alte della finestra.

- con un header fisso nella pagina, impostare `--hsi-sticky-top` alla sua altezza;
- mentre è "agganciato" l'indicatore si sovrappone al contenuto del contenitore (es. all'intestazione della tabella); la traccia è trasparente per default;
- riguarda solo l'indicatore superiore: con `position: 'bottom'` viene ignorato (con un avviso in console), con `'both'` vale solo per quello superiore.

[↑ indice](#indice)

## <a id="api"></a>API

| Membro | Descrizione |
|---|---|
| `hScrollIndicator(target, options)` | Inizializza uno o più contenitori (vedi [Utilizzo da script](#utilizzo-script)) |
| `hScrollIndicator.autoInit(root, options)` | Inizializza gli elementi con classe `h-scroll-indicator` dentro `root` |
| `hScrollIndicator.get(el)` | Istanza attiva del contenitore `el`, o `null` |
| `instance.update()` | Ricalcola subito dimensione e posizione del cursore e visibilità dell'indicatore |
| `instance.destroy()` | Rimuove gli indicatori, i listener e gli observer; il contenitore può essere inizializzato di nuovo |
| `instance.scroller` | Il contenitore |
| `instance.bars` | Indicatori creati: `{ position, el, track, thumb }` (uno, o due con `'both'`) |
| `instance.params` | Parametri risolti |
| `instance.destroyed` | `true` dopo `destroy()` |

Per attivare e disattivare l'indicatore da codice:

```js
hScrollIndicator.get(el)?.destroy();   // disattiva
hScrollIndicator(el, { position: 'both' }); // riattiva (anche con opzioni diverse)
```

L'aggiornamento è automatico:

- allo scroll del contenitore (listener passivo, un calcolo per frame con `requestAnimationFrame`);
- quando cambiano le dimensioni del contenitore o del suo **primo figlio** (`ResizeObserver`), ad esempio per righe o colonne aggiunte, cambio di pagina, ridimensionamento della finestra;
- quando il primo figlio viene sostituito (`MutationObserver` sui figli diretti del contenitore).

`update()` serve solo nei casi non coperti, ad esempio quando la larghezza del contenuto cambia in un figlio diverso dal primo senza modificare le dimensioni del contenitore.

[↑ indice](#indice)

## <a id="markup"></a>Markup generato

```
div.indicator[.sticky][className][aria-hidden="true"][hidden]   ← position 'top' o 'both'
  div.track
    div.thumb
div.table-responsive (il contenitore, non modificato)
div.indicator[className][aria-hidden="true"][hidden]            ← position 'bottom' o 'both'
  div.track
    div.thumb
```

Le classi `indicator`, `sticky`, `track`, `thumb` sono del CSS module (nomi con hash): per personalizzare l'aspetto usare `className`. L'attributo `hidden` è presente quando il contenuto non è in overflow.

L'indicatore è inserito accanto al contenitore: regole CSS del progetto basate sulla posizione tra fratelli (`:first-child`, `+`, `~`) possono esserne influenzate.

[↑ indice](#indice)

## <a id="interazione"></a>Interazione

- **Cursore**: larghezza proporzionale alla parte visibile (`clientWidth / scrollWidth`), con un minimo di `--hsi-thumb-min-width`; la posizione segue lo scroll del contenitore.
- **Trascinamento** del cursore (mouse, penna, tocco), con Pointer Events e `setPointerCapture`: il trascinamento continua anche se il puntatore esce dall'indicatore.
- **Clic sulla traccia**: il contenitore scorre di **una schermata** (la sua larghezza visibile) verso il punto cliccato, come la barra di scroll nativa di macOS. È stato preferito allo spostamento diretto nel punto cliccato perché è più prevedibile e non fa perdere il riferimento al contenuto appena visto; per raggiungere un punto preciso si trascina il cursore. Lo scorrimento è animato, tranne con `prefers-reduced-motion`.
- **Hover e trascinamento**: l'indicatore diventa più alto (`--hsi-height-hover`) espandendosi sopra e sotto, senza spostare il contenuto vicino. L'area sensibile è comunque più alta dell'indicatore visibile, per poterlo prendere più facilmente.
- Con `direction: rtl` il cursore parte da destra.

[↑ indice](#indice)

## <a id="stile"></a>Stile e custom properties

L'aspetto è definito interamente da custom properties `--hsi-*` (file token `h-scroll-indicator.minimo.tokens.mjs`).

| Custom property | Default | Descrizione |
|---|---|---|
| `--hsi-height` | `3px` | Altezza dell'indicatore (spazio occupato) |
| `--hsi-height-hover` | `7px` | Altezza in hover e durante il trascinamento |
| `--hsi-margin-block-start` | `5px` | Margine superiore |
| `--hsi-margin-block-end` | `5px` | Margine inferiore |
| `--hsi-thumb-color` | `var(--secondary-100)` | Colore del cursore |
| `--hsi-thumb-min-width` | `2rem` | Larghezza minima del cursore |
| `--hsi-track-color` | `transparent` | Colore della traccia (sfondo) |
| `--hsi-sticky-top` | `0px` | Distanza dal bordo superiore della finestra con `sticky: true` |

Le custom properties si possono ridefinire globalmente o per un singolo indicatore con `className`:

```css
.hsi-evidente {
  --hsi-height: 4px;
  --hsi-track-color: #eee;
  --hsi-thumb-color: #333;
}
```

```js
hScrollIndicator(el, { className: 'hsi-evidente' });
```

Le transizioni sono disattivate con `prefers-reduced-motion`.

[↑ indice](#indice)

## <a id="accessibilita"></a>Accessibilità

- L'indicatore duplica la barra di scroll nativa: ha `aria-hidden="true"` e non riceve il focus, per non aggiungere un secondo controllo di scroll all'ordine di tabulazione e alla lettura degli screen reader.
- Da tastiera si scorre il contenitore stesso (frecce sinistra/destra). Se il contenitore non contiene elementi che ricevono il focus, conviene dargli **`tabindex="0"`** (il componente non lo aggiunge, per non modificare il contenitore), eventualmente con un'etichetta (`role="region"` e `aria-label`):

  ```html
  <div class="table-responsive h-scroll-indicator" tabindex="0" role="region" aria-label="Elenco ordini">…</div>
  ```

- Transizioni disattivate con `prefers-reduced-motion`.

[↑ indice](#indice)

## <a id="errori"></a>Errori e avvisi in console

- `console.error` (sempre): valori non validi (`position`, `sticky`, `className`: viene usato il default), contenitore non inserito nel documento, nessun contenitore trovato. Ogni messaggio viene emesso una sola volta;
- `console.warn` (sempre): `sticky` con `position: 'bottom'` (ignorato);
- `console.warn` (solo in sviluppo, `process.env.NODE_ENV === 'development'`, o con `debug: true`): parametri e attributi `data-hsi-*` non riconosciuti, con il suggerimento del nome corretto quando sembra un errore di digitazione.

[↑ indice](#indice)

## <a id="limiti"></a>Limiti noti

- Il contenitore deve avere un genitore: l'indicatore viene inserito come suo fratello.
- L'indicatore misura il contenitore e osserva le dimensioni del solo primo figlio: se la larghezza del contenuto cambia altrove senza ridimensionare né il contenitore né il primo figlio, chiamare `update()`.
- `autoInit()` non osserva il documento: gli elementi aggiunti dopo la chiamata vanno attivati con una nuova chiamata o con `hScrollIndicator(el)`.
- Solo scroll orizzontale.

[↑ indice](#indice)

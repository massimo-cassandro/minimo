# <a id="indice"></a>`mPopover` – tooltip e popup

1. [Introduzione](#introduzione)
2. [Quick start](#quick-start)
    - 2.1 [Importazione](#importazione)
    - 2.2 [Utilizzo da markup (`autoInit`)](#utilizzo-markup)
    - 2.3 [Utilizzo da script](#utilizzo-script)
    - 2.4 [Modalità delegata](#utilizzo-delegato)
3. [Parametri](#parametri)
    - 3.1 [Precedenza e default di progetto (`setDefaults`)](#precedenza)
    - 3.2 [Attributi `data-minimo-popover-*`](#attributi)
    - 3.3 [Contenuto](#contenuto)
    - 3.4 [Posizione e fallback](#posizione)
4. [API dell'istanza](#api)
5. [Eventi e callback](#eventi)
6. [Stile e custom properties](#stile)
7. [Accessibilità](#accessibilita)
8. [Uso con React](#react)
9. [Supporto browser](#supporto)
10. [Errori e avvisi in console](#errori)
11. [Limiti noti](#limiti)

## <a id="introduzione"></a>Introduzione

`mPopover` è una utility (non un web component) che aggancia tooltip e popup a qualsiasi elemento, basata sulla [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) e sul [CSS anchor positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning). Non ha dipendenze esterne.

Due tipi, da indicare sempre (`type` è obbligatorio):

- **tooltip**: si apre al passaggio del mouse e con il focus, non interattivo, per testi brevi o piccole tabelle di riepilogo;
- **popup**: si apre al clic, può contenere elementi interattivi (form, menu, link), si chiude cliccando fuori, con Esc o con un nuovo clic sul trigger.

Ogni istanza usa **un solo elemento popover**, agganciato di volta in volta al trigger attivo: lo stesso meccanismo serve per un singolo trigger, per un elenco di trigger o per tutti i trigger di un contenitore, anche aggiunti dopo l'inizializzazione (modalità delegata). Il popover sta nel top layer: non servono `z-index` e non viene tagliato dai contenitori con `overflow`.

[↑ indice](#indice)

## <a id="quick-start"></a>Quick start

### <a id="importazione"></a>Importazione

```js
import { mPopover } from '@massimo-cassandro/minimo/m-popover';
// oppure
import { mPopover } from '@massimo-cassandro/minimo';
```

Il CSS (CSS module del componente e `src/css/spinner-circle-basic.css`) viene importato dal modulo JS. Le custom properties `--ppo-*` sono definite in `custom-properties.css` di minimo; in un progetto che non lo usa vanno definite a parte (vedi [Stile e custom properties](#stile)).

### <a id="utilizzo-markup"></a>Utilizzo da markup (`autoInit`)

```html
<button type="button" data-minimo-popover="Testo del tooltip" data-minimo-popover-type="tooltip">?</button>

<template id="info-campagna-12">
  <strong>Campagna primavera</strong>
  <p>Dettagli…</p>
</template>
<button type="button"
  data-minimo-popover
  data-minimo-popover-type="popup"
  data-minimo-popover-template="info-campagna-12"
  data-minimo-popover-placement="right"
  data-minimo-popover-fallbacks="left">Info</button>
```

```js
mPopover.autoInit(); // tutti gli elementi con data-minimo-popover nel documento, anche aggiunti in seguito
```

`mPopover.autoInit(root = document, options = {})` attiva i trigger con l'attributo `data-minimo-popover` dentro `root` (elemento, documento o selettore). Le opzioni comuni passate qui valgono per tutti i trigger del root; chiamato di nuovo sullo stesso root restituisce la stessa istanza.

### <a id="utilizzo-script"></a>Utilizzo da script

```js
// un trigger (elemento o selettore)
const tip = mPopover('#help-btn', { type: 'tooltip', content: 'Aiuto contestuale' });

// popup con menu, chiuso da codice dopo la scelta
const menu = document.querySelector('#badge-menu');
const menuPopup = mPopover(btn, { type: 'popup', content: menu, haspopup: 'menu', placement: 'bottom-start' });
menu.addEventListener('click', () => menuPopup.hide());

// apertura da codice
menuPopup.show();
```

`mPopover(target, options)` accetta un elemento, un elenco di elementi (`NodeList`, array) o un selettore CSS, valutato una sola volta: per trigger aggiunti in seguito va usata la modalità delegata. I trigger possono essere elementi HTML o SVG (es. le aree di una mappa disegnate con `<path>`, vedi [Limiti noti](#limiti)). Restituisce l'istanza, o `null` (con errore in console) se non trova alcun trigger.

### <a id="utilizzo-delegato"></a>Modalità delegata

```js
mPopover.delegate('#tabella-contatti', '.info-campagna', {
  type: 'popup',
  placement: 'right',
  content: async trigger => {
    const res = await fetch(`/campagne/${trigger.dataset.id}/info`);
    if (!res.ok) throw new Error(res.statusText);
    return res.text();
  },
});
```

`mPopover.delegate(root, selector, options)` registra i listener su `root`: ogni elemento dentro `root` che corrisponde a `selector` è un trigger, anche se aggiunto dopo l'inizializzazione (es. righe di json-table ridisegnate). Gli attributi `data-minimo-popover-*` vengono letti a ogni apertura.

[↑ indice](#indice)

## <a id="parametri"></a>Parametri

I default contrassegnati con * dipendono dal tipo (preset `tooltip` / `popup`).

| Parametro | Attributo | Default | Descrizione |
|---|---|---|---|
| `type` | `data-minimo-popover-type` | `null` | **Obbligatorio**: `'tooltip'` o `'popup'`. Non impostabile con `setDefaults()` |
| `trigger` | `-trigger` | * `'hover'` / `'click'` | `'hover'` (passaggio del mouse e focus), `'click'`, `'manual'` (solo da codice) |
| `content` | `data-minimo-popover` o `-content` | `null` | Stringa, nodo DOM o funzione (vedi [Contenuto](#contenuto)) |
| `template` | `-template` | `null` | Id (o elemento, da JS) di un `<template>` o di un elemento nascosto da clonare, usato se manca `content` |
| `html` | `-html` | `true` | `false`: un contenuto stringa viene inserito come testo |
| `placement` | `-placement` | * `'top'` / `'bottom'` | `top`, `right`, `bottom`, `left`, con varianti `-start` / `-end` |
| `fallbacks` | `-fallbacks` | `'flip'` | `'flip'`, `'none'` o elenco di posizioni alternative (attributo: separate da virgola) |
| `offset` | `-offset` | `null` | Distanza dal trigger (numero = px, o lunghezza CSS); `null` = `--ppo-offset` |
| `maxWidth` | `-max-width` | `null` | Larghezza massima (numero = px, o lunghezza CSS); `null` = `--ppo-max-width` |
| `extraClass` | `-extra-class` | `null` | Classi aggiuntive dell'elemento popover |
| `classes` | — | `{ content, loading, error }` (tutti `null`) | Classi aggiuntive delle parti interne |
| `delay` | `-delay` | * `[200, 100]` / `0` | Ritardo in ms di apertura, o `[apertura, chiusura]` (attributo: `"200,100"`); solo con `trigger: 'hover'`, l'apertura da tastiera è sempre immediata |
| `interactive` | `-interactive` | * `false` / `true` | Il contenuto riceve clic e focus; con hover il popover resta aperto mentre il puntatore ci passa sopra (ritardo di chiusura minimo 100 ms) |
| `focusContent` | `-focus-content` | `false` | All'apertura sposta il focus sul primo elemento attivabile del popover (solo con `interactive`) |
| `cache` | `-cache` | `true` | Contenuto da funzione: risultato memorizzato per trigger; `false` = funzione eseguita a ogni apertura |
| `haspopup` | `-haspopup` | `null` | Solo popup: valore di `aria-haspopup` del trigger (`'menu'`, `'dialog'`, `'listbox'`, `'tree'`, `'grid'`, `'true'`); con `'dialog'` il popover riceve `role="dialog"` |
| `labels` | — | `{ loading: 'Caricamento…', error: 'Impossibile caricare il contenuto' }` | Testi |
| `onShow`, `onShown`, `onHide`, `onHidden` | — | `null` | Callback (vedi [Eventi e callback](#eventi)) |
| `debug` | `-debug` | `false` | Avvisi sui parametri non riconosciuti anche fuori dall'ambiente di sviluppo |

### <a id="precedenza"></a>Precedenza e default di progetto (`setDefaults`)

Dalla più alta:

1. opzioni passate a `mPopover()` / `delegate()` / `autoInit()`;
2. attributi `data-minimo-popover-*` del trigger;
3. chiavi del tipo in `mPopover.setDefaults()` (sotto-oggetti `tooltip` / `popup`);
4. chiavi generiche in `mPopover.setDefaults()`;
5. preset predefinito del tipo;
6. default comuni.

`classes` e `labels` vengono uniti tra le sorgenti: ognuna indica solo le chiavi da cambiare.

```js
// all'avvio dell'applicazione, prima delle aperture
mPopover.setDefaults({
  offset: 6,
  labels: { error: 'Errore di rete' },
  tooltip: { delay: [300, 0] },
  popup: { placement: 'bottom-start' },
});

mPopover.resetDefaults(); // cancella i default di progetto
```

`setDefaults()` unisce i nuovi valori a quelli impostati in precedenza. Poiché i parametri vengono risolti a ogni apertura, i default di progetto valgono anche per le istanze già create.

### <a id="attributi"></a>Attributi `data-minimo-popover-*`

Il nome dell'attributo è il nome del parametro in kebab-case con il prefisso `data-minimo-popover-` (es. `focusContent` → `data-minimo-popover-focus-content`). Si possono impostare da attributo tutti i parametri tranne quelli oggetto (`classes`, `labels`) e le funzioni (callback, `content` da funzione).

- `data-minimo-popover` (senza suffisso) attiva il trigger con `autoInit()`; se ha un valore, equivale a `data-minimo-popover-content` (che, se presente, ha la precedenza);
- booleani: attributo senza valore, `"true"`, `"1"` → `true`; `"false"`, `"0"` → `false`;
- `offset`, `maxWidth`: un numero è in px, altrimenti il valore è usato come lunghezza CSS (`"30ch"`);
- `delay`: `"200"` oppure `"200,100"`;
- `fallbacks`: `"flip"`, `"none"` oppure posizioni separate da virgola (`"left,bottom"`).

Gli attributi servono anche con `mPopover()` e `delegate()`: in quel caso il trigger non ha bisogno di `data-minimo-popover`, e gli attributi sovrascrivono i default ma non le opzioni.

### <a id="contenuto"></a>Contenuto

Il contenuto si indica con `content` oppure, se manca, con `template`:

- **stringa**: inserita come HTML (`html: true`, default) o come testo (`html: false`);
- **nodo DOM**: viene spostato nel popover (conserva i listener); un `DocumentFragment` viene invece clonato a ogni apertura;
- **funzione** `(trigger, instance) => contenuto`: può restituire una stringa, un nodo o una promessa. Con una promessa il popover si apre subito con lo spinner (`span.spinner` di minimo) e mostra il contenuto quando la promessa si risolve, oppure `labels.error` se viene rifiutata (con l'errore in console). Con `cache: true` il risultato viene memorizzato per trigger; un risultato arrivato dopo che il popover è stato chiuso o agganciato a un altro trigger viene solo memorizzato, non mostrato;
- **template**: id (o elemento) di un `<template>`, di cui viene clonato il contenuto, o di un altro elemento (es. nascosto), di cui vengono clonati i nodi figli. La clonazione duplica gli eventuali `id` presenti.

Senza alcun contenuto valido il popover non viene aperto e viene emesso un errore in console.

> **Sicurezza**: con `html: true` le stringhe vengono inserite con `innerHTML`. Il contenuto (anche da attributo o restituito da una funzione) non deve contenere dati non fidati senza sanificazione; per i testi semplici usare `html: false`.

### <a id="posizione"></a>Posizione e fallback

`placement` indica la posizione preferita: `top`, `right`, `bottom`, `left` centrati sul trigger, le varianti `-start` / `-end` allineate al bordo iniziale / finale del trigger (es. `bottom-start`: sotto, allineato a sinistra).

`fallbacks` indica cosa fare quando manca spazio:

- `'flip'` (default): la posizione viene ribaltata (sopra ↔ sotto, sinistra ↔ destra);
- `'none'`: nessuna alternativa;
- array di posizioni: provate nell'ordine indicato (es. `['left', 'bottom']`).

Quando il popover non ci sta, il browser lo sposta per tenerlo dentro la finestra, a una distanza dai bordi pari a `--ppo-viewport-margin`. Con il CSS anchor positioning questa distanza vale per le posizioni centrate (`top`, `right`, `bottom`, `left`) ed è ottenuta con un margine sui lati perpendicolari alla posizione: nelle varianti `-start` / `-end` sposterebbe l'allineamento con il bordo del trigger, quindi non viene applicata. Con il posizionamento JS vale per tutte le posizioni.

Con il CSS anchor positioning il popover segue il trigger anche con lo scroll e viene nascosto quando il trigger esce dall'area visibile del suo contenitore (`position-visibility: anchors-visible`, o `anchor-visible` dove supportato: il valore plurale è deprecato in Chrome). Vedi [Supporto browser](#supporto) per il posizionamento senza anchor positioning.

[↑ indice](#indice)

## <a id="api"></a>API dell'istanza

`mPopover()`, `mPopover.delegate()` e `mPopover.autoInit()` restituiscono un'istanza con:

| Membro | Descrizione |
|---|---|
| `show(trigger?)` | Apre il popover sul trigger; restituisce `true` se il popover è aperto. Con `mPopover(el)` il trigger è facoltativo (default: il primo elemento), con `delegate()`/`autoInit()` è obbligatorio |
| `hide()` | Chiude il popover |
| `toggle(trigger?)` | Apre o chiude; restituisce `true` se il popover è aperto dopo la chiamata |
| `setContent(content)` | Imposta il contenuto per tutti i trigger (ha la precedenza su opzioni e attributi), svuota la cache e aggiorna il popover aperto; `null` ripristina il contenuto da opzioni e attributi |
| `refresh()` | Svuota la cache dei contenuti da funzione e ricarica il contenuto del popover aperto |
| `destroy()` | Chiude il popover, rimuove listener ed elemento popover |
| `popoverEl` | Elemento `[popover]` (`null` fino alla prima apertura) |
| `contentEl` | Contenitore del contenuto dentro il popover (`null` fino alla prima apertura) |
| `activeTrigger` | Trigger del popover aperto (`null` se chiuso) |
| `isOpen` | `true` se il popover è aperto |

[↑ indice](#indice)

## <a id="eventi"></a>Eventi e callback

Eventi emessi **sul trigger**, con bubbling (si possono quindi ascoltare su un contenitore), `event.detail`: `{ instance, trigger, popover }`:

| Evento | Callback | Quando |
|---|---|---|
| `ppo:show` | `onShow` | Prima dell'apertura. Annullabile con `event.preventDefault()` o restituendo `false` dalla callback |
| `ppo:shown` | `onShown` | Dopo l'apertura (con un contenuto asincrono, mentre il caricamento è in corso) |
| `ppo:hide` | `onHide` | Prima della chiusura, anche per le chiusure native (clic esterno, Esc, apertura di un altro popup) |
| `ppo:hidden` | `onHidden` | Dopo la chiusura (all'inizio della dissolvenza di chiusura, mentre il popover è ancora visibile) |

Le callback ricevono `(instance, trigger)`.

```js
document.addEventListener('ppo:show', e => {
  if (e.detail.trigger.disabled) e.preventDefault();
});
```

[↑ indice](#indice)

## <a id="stile"></a>Stile e custom properties

L'aspetto è definito interamente da custom properties `--ppo-*` (file token `m-popover.minimo.tokens.mjs` e `m-popover.minimo.tokens-dark.mjs`). Default: testo bianco su fondo nero, 14px; con `prefers-color-scheme: dark` i colori sono invertiti.

| Custom property | Default (chiaro / scuro) |
|---|---|
| `--ppo-color` | `#fff` / `#000` |
| `--ppo-background-color` | `#000` / `#fff` |
| `--ppo-border-width` | `0px` |
| `--ppo-border-color` | `#000` / `#fff` |
| `--ppo-radius` | `var(--radius-xs)` |
| `--ppo-shadow` | `var(--box-shadow-base)` |
| `--ppo-font-size` | `14px` |
| `--ppo-line-height` | `1.4` |
| `--ppo-padding-block` | `6px` |
| `--ppo-padding-inline` | `10px` |
| `--ppo-max-width` | `20rem` |
| `--ppo-offset` | `8px` (distanza dal trigger) |
| `--ppo-viewport-margin` | `8px` (distanza minima dai bordi della finestra, vedi [Posizione e fallback](#posizione)) |
| `--ppo-transition-duration` | `.15s` (dissolvenza; nessuna animazione con `prefers-reduced-motion`) |
| `--ppo-error-color` | `#ff8a80` / `var(--status-danger-color)` |
| `--ppo-spinner-size` | `1.5rem` |
| `--ppo-spinner-color` | `currentColor` |
| `--ppo-spinner-stroke-width` | `2px` |

Le custom properties si possono ridefinire:

- per tipo, con l'attributo `data-ppo-type` dell'elemento popover (le classi del CSS module hanno nomi con hash e non sono utilizzabili come selettori):

  ```css
  /* popup chiari con bordo, tooltip invariati */
  [data-ppo-type='popup'] {
    --ppo-background-color: #fff;
    --ppo-color: #222;
    --ppo-border-width: 1px;
    --ppo-border-color: #ccc;
  }
  ```

- per gruppo o per istanza, con `extraClass` (che consente anche personalizzazioni più profonde con regole CSS proprie), oppure con `offset` e `maxWidth`;
- per le parti interne, con `classes.content`, `classes.loading`, `classes.error`.

L'elemento popover viene inserito nel DOM subito dopo il trigger attivo (dentro la cella, se il trigger è un `<td>` o un `<th>`), quindi eredita `font-family` e `color-scheme` dal contesto del trigger. Gli altri stili di testo che potrebbe ereditare (`font-style`, `font-weight`, `text-align`, `white-space`) vengono reimpostati; si possono cambiare con `extraClass`.

[↑ indice](#indice)

## <a id="accessibilita"></a>Accessibilità

- **tooltip**: il popover ha `role="tooltip"` e, mentre è aperto, il trigger ha `aria-describedby` con il suo id; si apre anche con il focus da tastiera (senza ritardo) e si chiude con Esc o alla perdita del focus. Non va usato per contenuto interattivo;
- **popup**: il trigger ha `aria-expanded` (impostato a `false` già all'inizializzazione con `mPopover(el)`; con la modalità delegata dalla prima apertura) e, mentre è aperto, `aria-controls`; `haspopup` imposta `aria-haspopup`. Con `focusContent` il focus va nel popup all'apertura; chiudendo con il focus nel popup (es. con Esc) il focus torna al trigger;
- il popover viene inserito subito dopo il trigger nel DOM (con una cella di tabella come trigger, come ultimo figlio della cella): l'ordine di lettura e di tabulazione resta coerente (con Tab dal trigger si entra nel popup aperto);
- un trigger `<a>` con `trigger: 'click'` non segue il link (`preventDefault()`): per i popup sono preferibili i `<button type="button">`.

[↑ indice](#indice)

## <a id="react"></a>Uso con React

Minimo non dipende da React: non serve un wrapper nel pacchetto. Per un contenuto JSX basta un hook che crei l'istanza sul ref del trigger e renda il JSX in `contentEl` con `createPortal`:

```jsx
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { mPopover } from '@massimo-cassandro/minimo/m-popover';

export function useMinimoPopover(options) {
  const ref = useRef(null);
  const [target, setTarget] = useState(null);

  useEffect(() => {
    const placeholder = document.createElement('div');
    const instance = mPopover(ref.current, {
      ...options,
      content: placeholder,
      // il contenuto resta montato dopo la chiusura (vedi sotto)
      onShown: () => setTarget(placeholder),
    });
    return () => instance?.destroy();
    // le opzioni vengono lette solo al montaggio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [ref, target];
}

export function Tooltip({ content, children, ...options }) {
  const [ref, target] = useMinimoPopover({ type: 'tooltip', ...options });
  return (
    <>
      <span ref={ref} tabIndex={0}>{children}</span>
      {target && createPortal(content, target)}
    </>
  );
}
```

Il JSX viene montato alla prima apertura e resta montato fino allo smontaggio del componente. Non va smontato in `onHidden`: `ppo:hidden` viene emesso all'inizio della dissolvenza di chiusura (`--ppo-transition-duration`), e il popover, ancora visibile, resterebbe vuoto per un attimo. Con un contenuto che cambia molto le dimensioni dopo l'apertura, il CSS anchor positioning aggiorna da solo la posizione.

[↑ indice](#indice)

## <a id="supporto"></a>Supporto browser

- **Popover API**: tutti i browser principali dal 2024. È l'unico requisito obbligatorio.
- **CSS anchor positioning**: Chrome/Edge 129+ (`position-area`), Safari 26+, Firefox: da verificare per la versione in uso. Senza supporto (`anchor-name` o `position-area` non supportati) il componente usa un posizionamento JS minimo: coordinate calcolate dal rettangolo del trigger, prova delle alternative indicate in `fallbacks` (con `'flip'`: il lato opposto) quando il popover esce dalla finestra, distanza minima dai bordi pari a `--ppo-viewport-margin`, ricalcolo su scroll e resize mentre il popover è aperto; senza `position-visibility`. Nessun polyfill.
- **`popover="hint"`** (tooltip che non chiudono i popup aperti): usato dove supportato; altrimenti i tooltip usano `popover="manual"`, con chiusura con Esc e clic esterno gestita dal componente.
- **`showPopover({ source })`**: usato dove supportato (collega il popover al trigger), ignorato altrove.

[↑ indice](#indice)

## <a id="errori"></a>Errori e avvisi in console

- `console.error` (sempre): `type` mancante o non valido (il popover non si apre), valori non validi (es. `placement`, `trigger`, `delay`, `fallbacks`: viene usato il default), contenuto mancante, template non trovato, funzione `content` fallita o senza un contenuto valido, nessun trigger trovato. Ogni messaggio viene emesso una sola volta;
- `console.warn` (solo in sviluppo, `process.env.NODE_ENV === 'development'`, o con `debug: true`): parametri, attributi `data-minimo-popover-*` e chiavi di `classes` / `labels` non riconosciuti, con il suggerimento del nome corretto quando sembra un errore di digitazione.

[↑ indice](#indice)

## <a id="limiti"></a>Limiti noti

- Un'istanza ha un solo popover aperto alla volta; i trigger che si trovano dentro il popover della stessa istanza vengono ignorati (per popover annidati usare istanze diverse, es. `mPopover.delegate()` sul contenuto del popup).
- L'elemento popover viene spostato accanto al trigger attivo (dentro la cella, per i `<td>` / `<th>`) e ci resta anche dopo la chiusura: regole CSS del progetto basate sulla posizione tra fratelli (`:last-child`, `+`, `~`) possono esserne influenzate.
- Trigger SVG (`<path>`, `<rect>`, …): non funzionano come ancore del CSS anchor positioning e non sono accettati da `showPopover({ source })`, quindi vengono sempre posizionati con il posizionamento JS (vedi [Supporto browser](#supporto)), senza `position-visibility`. Non ricevono il focus da tastiera se non hanno `tabindex`.
- Nessuna freccia (da valutare in futuro, eventualmente con le forme CSS native).

[↑ indice](#indice)

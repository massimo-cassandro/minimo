# <a id="indice"></a>`<json-table>` – datatable da JSON

1. [Quick start](#quick-start)
    - 1.1 [Tipi per gli script consumer](#installazione-tipi)
    - 1.2 [Utilizzo da markup](#utilizzo-markup)
    - 1.3 [Sintassi Mustache](#sintassi-mustache)
        - 1.3.1 [Sezioni condizionali](#mustache-sezioni)
        - 1.3.2 [Icone](#mustache-icone)
    - 1.4 [Utilizzo da script](#utilizzo-script)
        - 1.4.1 [Con `domBuilder`](#utilizzo-dombuilder)
    - 1.5 [Utilizzo misto – attributi HTML + script](#utilizzo-misto)
    - 1.6 [Esempi](#quick-start-esempi)
        - 1.6.1 [Esempio: form di filtro con autocomplete e stato salvato](#quick-start-autocomplete)
        - 1.6.2 [Esempio completo con filtro](#quick-start-esempio-filtro)
2. [Parametri del componente](#parametri)
    - 2.1 [`classes`](#parametri-classes)
    - 2.2 [`labels`](#parametri-labels)
    - 2.3 [`infoText`](#parametri-infotext)
    - 2.4 [`trCallback`](#parametri-trcallback)
    - 2.5 [Spinner di caricamento (`loader`)](#parametri-loader)
    - 2.6 [Indicatore di scroll orizzontale (`hScrollIndicator`)](#parametri-hscrollindicator)
3. [Parametri colonne](#colonne)
    - 3.1 [Ricerca e ordinamento](#colonne-ricerca)
    - 3.2 [`condition`](#colonne-condition)
    - 3.3 [`parse`](#colonne-parse)
    - 3.4 [`render`](#colonne-render)
    - 3.5 [`rowspan`](#colonne-rowspan)
    - 3.6 [`tfootRender`](#colonne-tfootrender)
    - 3.7 [Icone bool di colonna](#colonne-bool-icone)
4. [DataTypes](#datatypes)
    - 4.1 [Tipi personalizzati](#datatypes-tipi)
5. [Input ricerca rapida](#ricerca-rapida)
6. [Form di filtro collegato (`filterForm`)](#filterform)
    - 6.1 [Utilizzo](#filterform-utilizzo)
    - 6.2 [Cosa viene inviato](#filterform-invio)
    - 6.3 [Comportamento](#filterform-comportamento)
    - 6.4 [`refresh()`](#filterform-refresh)
    - 6.5 [Modalità client-side](#filterform-client)
    - 6.6 [Lato server](#filterform-server)
7. [Persistenza dello stato (`stateSave`)](#statesave)
    - 7.1 [Chiave e storage](#statesave-chiave)
    - 7.2 [Scadenza dello stato (`stateMaxAge`)](#statesave-scadenza)
    - 7.3 [Pagina di provenienza (`stateReferrers`)](#statesave-referrers)
    - 7.4 [Cosa viene salvato e ripristinato](#statesave-contenuto)
    - 7.5 [Dati extra della pagina](#statesave-extra)
        - 7.5.1 [Esempio completo: autocomplete in un form di filtro](#statesave-extra-autocomplete)
    - 7.6 [Azzerare lo stato](#statesave-reset)
8. [Ricerca e ordinamento](#ricerca-ordinamento)
    - 8.1 [Esempi rapidi](#ricerca-esempi)
    - 8.2 [Ordinamento: pulsanti e `initialSort`](#ordinamento)
    - 8.3 [Parametri per modalità](#ricerca-parametri)
    - 8.4 [Client-side](#ricerca-client)
    - 8.5 [Server-side](#ricerca-server)
9. [Tabelle con `rowspan`](#tabelle-rowspan)
    - 9.1 [`subIdx`](#rowspan-subidx)
    - 9.2 [Accorgimenti comuni](#rowspan-accorgimenti)
    - 9.3 [Client-side](#rowspan-client)
    - 9.4 [Server-side](#rowspan-server)
10. [Default di progetto – `JsonTable.setDefaults()`](#set-defaults)
11. [Server Side](#modalita-server-side)
    - 11.1 [Ordinamento e ricerca](#server-side-ordinamento)
    - 11.2 [Modalità jQuery DataTables](#server-side-datatables)
        - 11.2.1 [Caricamento del modulo](#jq-caricamento)
        - 11.2.2 [Migrazione delle colonne: `key` e `name`](#jq-colonne)
        - 11.2.3 [`searchable` e `orderable`: stringhe `"true"`/`"false"`](#jq-booleani)
        - 11.2.4 [Migrazione di `paging: false`](#jq-paging)
        - 11.2.5 [Migrazione di `stateSave` / `storageAllowedReferrers` / `bindToForm`](#statesave-migrazione)
12. [API dell'istanza](#api)
13. [Backend Symfony per la modalità server-side](#backend-symfony)
    - 13.1 [Il contratto in breve](#backend-contratto)
    - 13.2 [Struttura dell'azione](#backend-struttura)
    - 13.3 [Linee guida](#backend-linee)
    - 13.4 [Helper riutilizzabile](#backend-helper)
    - 13.5 [Checklist](#backend-checklist)
14. [Eventi](#eventi)
15. [Paginazione](#paginazione-tabella)
    - 15.1 [Caption e paginazione](#paginazione-caption)
16. [Template](#template)
17. [Struttura generata](#struttura)
18. [Custom properties CSS](#custom-properties)

---

**json-table** costruisce una tabella HTML da un array di dati JSON (inline o caricato via fetch), a partire da una definizione delle colonne (`cols`) e da un insieme di tipi di dato predefiniti ed estendibili, con ordinamento, ricerca e paginazione (lato client oppure, con `serverSide: true`, delegati al server). È un web component light DOM senza dipendenze esterne: può quindi essere stilizzato direttamente dal CSS del progetto in cui è utilizzato.

## <a id="quick-start"></a>Quick start

[⬆︎ Torna all'indice](#indice)

È sufficiente importare il file del componente (registra il custom element):

```javascript
// solo registrazione del tag
import '@massimo-cassandro/minimo/json-table';

// oppure, se, oltre a registrare il tag,
// fosse necessario eseguire metodi della classe (es. `setDefaults`):
import { JsonTable } from '@massimo-cassandro/minimo/json-table';

// se fosse necessario utilizzare la modalità di compatibilità con un backend 
// che utilizzi le api di jQuery-Datatables, utilizzando il parametro
// `jqDatatableMode: true`
// vedi sezione relativa
import '@massimo-cassandro/minimo/json-table/jq-datatable-mode';
```

Il CSS (`json-table-component.module.css`) è importato dal componente stesso; le custom
properties `--jt-*` sono definite in `json-table.minimo.tokens.mjs` e compilate in
`custom-properties.css` da `build-tokens`. Le icone di default (booleani, ordinamento e
paginazione) sono SVG di minimo importati con il suffisso `?inline` (gestito dalla configurazione
webpack dello starter-kit).

### <a id="installazione-tipi"></a>Tipi per gli script consumer

Il file `types/global.d.ts` di minimo dichiara il tipo globale `JsonTable` e registra il tag `json-table` in `HTMLElementTagNameMap`: aggiungendolo all'`include` del proprio `jsconfig.json`/`tsconfig.json` (`"node_modules/@massimo-cassandro/minimo/types/global.d.ts"`) si ottiene il completamento dei metodi senza cast né import di tipo:

```javascript
const jtable = document.querySelector('json-table'); // → JsonTable
jtable.init({ ... });

/** @type {JsonTable} */
const other = document.createElement('json-table');
```

### <a id="utilizzo-markup"></a>Utilizzo da markup

[⬆︎ Torna all'indice](#indice)

Esempio con twig: 

```twig
{%- set linkScheda = path('xxx') -%}
<p class="inner-nav-main"><a href="{{ linkScheda }}">Nuovo xxx</a></p>
<json-table
  data-link-scheda="{{ linkScheda }}"
  jsonUrl="{{ path('yyy') }}" 
  perPage="25"
  caption="Utenti"
  initialSort="{{ { name: 'asc' }|json_encode()|e('html_attr') }}"
  filterForm="jt-filter"
  tfoot="true"
  serverSide="true"
  searchfields="note, comune.nome, tags" {# permette la ricerca nei campi non inclusi in cols #}
  cols="{{ [
    { key: 'id' },
    { 
      key: 'name', 
      title: 'Nome', 
      render: '<a href="' ~ linkScheda ~ '/[[id]]">[[categoria]]</a>'
    },
    { 
      key: 'amount', 
      title: 'Importo', 
      dataType: 'euro', 
      tfootRender: '@sum'
    },
    { 
      key: 'active', 
      title: 'Attivato', 
      dataType: 'bool'
    }
  ]|json_encode()|e('html_attr') }}"></json-table>
<p class="inner-nav"></p>
```

Alternativa; dati inline (JSON serializzato) al posto di `jsonUrl`: 
```html
<json-table
  data='[{"name":"Mario","city":"Roma"}, ...]'
  cols='[{ "key": "name", "title": "Nome" }, { "key": "city", "title": "Città" }]'
  search="false"
></json-table>
```

I nomi degli attributi sono case-insensitive (`jsonurl` e `jsonUrl` sono equivalenti).
Gli attributi booleani accettano i formati HTML idiomatici: `search` (presente senza valore),
`search="true"`, `search="1"` → true; `search="false"`, `search="0"` → false. Gli attributi
numerici (`perpage`, `paginationbuttons`, `searchdebounce`) vengono convertiti in numero.
I valori che iniziano con `[` o `{` vengono interpretati come JSON (un JSON malformato viene
segnalato in console e ignorato).

Da attributo non è possibile passare funzioni: per il rendering delle celle è disponibile la
[sintassi Mustache](#sintassi-mustache) (`[[key]]`, sezioni condizionali, icone), per il footer gli aggregati
predefiniti (`"@sum"`, ...).

La configurazione da attributi è un **ripiego** per i casi semplici: la strada principale resta la configurazione da script ([`init()`](#utilizzo-script)), in particolare `render` come funzione, che permette qualsiasi logica e restituisce direttamente nodi DOM senza passare da stringhe di markup.

Vedi anche [Ricerca e ordinamento](#ricerca-ordinamento)

### <a id="sintassi-mustache"></a>Sintassi Mustache

[⬆︎ Torna all'indice](#indice)

Il `render` di colonna può essere una stringa con una sintassi ispirata a [Mustache](https://mustache.github.io/), con i segnaposti tra doppie parentesi quadre (`[[…]]`, per non entrare in conflitto con le `{{…}}` di Twig). È l'unico modo per personalizzare le celle da attributo HTML e può essere usata anche da script per i casi semplici:

```html
<json-table
  jsonurl="/clienti-json"
  iconfile="/build/icons.svg"
  cols='[
    { 
      "key": "nome", 
      "render": "<a href=\"/clienti/[[id]]\">[[nome]]</a>" 
    },
    { 
      "key": "email", 
      "dataType: "email",
      "render": "[[#email]]<a href=\"mailto:[[email]]\">[[email]]</a>[[/email]][[^email]]<em>non indicata</em>[[/email]]" 
    },
    { 
      "key": "vip", 
      "render": "[[#vip]][[@icon:star text-warning]][[/vip]]", 
      "sortable": false 
    }
  ]'
></json-table>
```

| Segnaposto | Risultato |
|---|---|
| `[[key]]` | valore della riga, con **escape HTML** (`&`, `<`, `>`, `"`, `'`) |
| `[[& key]]` | valore della riga così com'è, **senza escape** |
| `[[#key]]…[[/key]]` | contenuto mostrato solo se il valore è vero ([Sezioni condizionali](#mustache-sezioni)) |
| `[[^key]]…[[/key]]` | contenuto mostrato solo se il valore è falso o null |
| `[[@icon:nome classi]]` | icona del file sprite `iconFile` ([Icone](#mustache-icone)) |

- `key` ammette la notazione con punto per i valori annidati (`[[owner.name]]`); gli spazi attorno alla chiave vengono ignorati (`[[ name ]]`, `[[& html]]`)
- i valori `null`/`undefined` vengono sostituiti con [`renderNullAs`](#parametri), inserito senza escape
- il risultato viene inserito come markup tramite la Sanitizer API (`Element.setHTML`, dove supportata, altrimenti `innerHTML`): script, attributi handler di eventi e URL `javascript:` vengono rimossi, mentre `class`, `id`, `style` e `data-*` sono conservati
- la sintassi vale solo per il `render` di colonna: `infoText` e le label usano segnaposti propri (`{start}`, `{page}`…), `tfootRender` accetta solo testo statico o aggregati
- non è utilizzabile nelle colonne senza `rowspan` di una tabella con [`rowspan`](#colonne-rowspan)

**Escape dei valori (cambio di comportamento).** Fino alla versione 1.71 `[[key]]` inseriva il valore senza escape: un valore come `<img src=x onerror=…>` veniva interpretato come markup e, nei browser senza Sanitizer API, diventava un XSS. Ora `[[key]]` esegue l'escape: un valore che contiene markup voluto (ad es. HTML già preparato dal server) va inserito con `[[& key]]`, solo se la sorgente è affidabile.

```javascript
render: '<b>[[name]]</b>'   // { name: '<i>Mario</i>' } → <b>&lt;i&gt;Mario&lt;/i&gt;</b> (testo "<i>Mario</i>")
render: '<b>[[& name]]</b>' // { name: '<i>Mario</i>' } → <b><i>Mario</i></b>
```

#### <a id="mustache-sezioni"></a>Sezioni condizionali

`[[#key]]…[[/key]]` mostra il contenuto se il valore è vero, `[[^key]]…[[/key]]` se è falso. Sono falsi `null`, `undefined`, `false`, `''`, `0` e gli array vuoti; ogni altro valore è vero, compresa la stringa `'0'` (un flag che il server invia come stringa va convertito, oppure gestito con un `render` funzione).

```javascript
// testo alternativo quando il valore manca
render: '[[#email]]<a href="mailto:[[email]]">[[email]]</a>[[/email]][[^email]]—[[/email]]'

// sezioni annidate, con chiavi diverse
render: '[[#attivo]][[nome]][[#scadenza]] <small>(scade il [[scadenza]])</small>[[/scadenza]][[/attivo]][[^attivo]]<s>[[nome]]</s>[[/attivo]]'
```

Rispetto a Mustache le sezioni sono **solo condizioni**:

- non iterano sugli array: `[[#items]]…[[/items]]` mostra il contenuto una volta sola se l'array non è vuoto
- non cambiano il contesto: le chiavi all'interno della sezione si riferiscono sempre alla riga (`[[#owner]][[name]][[/owner]]` mostra `row.name`, non `row.owner.name`)
- possono essere annidate, con chiavi diverse

Una sezione non chiusa, chiusa con una chiave diversa o una chiusura senza apertura producono un avviso in console, una sola volta per colonna, all'avvio della tabella. Il rendering prosegue comunque: una sezione non chiusa si estende fino alla fine del template, una chiusura senza apertura viene ignorata.

Non sono supportati partial, commenti, lambda, delimitatori personalizzati né la notazione `[[{key}]]` / `[[.]]`: per logiche più complesse va usato `render` come funzione.

#### <a id="mustache-icone"></a>Icone

`[[@icon:nome]]` inserisce un'icona del file sprite SVG indicato dal parametro [`iconFile`](#parametri), impostabile anche da attributo (`iconfile="…"`) o con [`JsonTable.setDefaults()`](#set-defaults). Dopo il nome si possono aggiungere classi, separate da spazi:

```javascript
JsonTable.setDefaults({ iconFile: '/build/icons.svg' });

render: '[[@icon:check]] [[stato]]'
render: '[[#urgente]][[@icon:warning text-danger icon-lg]][[/urgente]]'
```

```html
<svg class="icon text-danger icon-lg" aria-hidden="true" focusable="false"><use href="/build/icons.svg#warning"></use></svg>
```

- `nome` è l'`id` del `<symbol>` nello sprite; la classe di base indicata dal parametro `iconClass` (default `icon`, vedi `src/css/icons.css` di minimo) è sempre presente, le altre si aggiungono. Con `iconClass` si può usare la classe del proprio progetto (`JsonTable.setDefaults({ iconClass: 'svg-icon' })`) oppure nessuna (`null` o `''`)
- l'icona è decorativa (`aria-hidden`): se ha un significato, va affiancata da un testo (anche `visually-hidden`)
- la Sanitizer API rimuove o conserva `<use>` a seconda del browser, quindi l'SVG non passa dal markup: la stringa contiene un segnaposto (`<span data-jt-icon="…">`) che, dopo l'inserimento nella cella, viene sostituito con un elemento costruito via DOM
- senza `iconFile` l'icona viene omessa, con un avviso in console
- impostare `iconFile` non cambia le icone predefinite del componente (`boolTrueIcon`, `boolFalseIcon`, icone di ordinamento e paginazione), che restano gli SVG inline di minimo: per prenderle dallo sprite vanno impostate esplicitamente (es. `JsonTable.setDefaults({ iconFile: '/build/icons.svg', boolTrueIcon: '@icon:check' })`)
- lo sprite deve trovarsi sulla stessa origine della pagina: i browser non caricano `<use>` da altri domini
- la stessa forma (`'@icon:nome classi'`, senza parentesi quadre) è accettata da tutte le icone del componente: `boolTrueIcon`, `boolFalseIcon`, `boolNullIcon` (anche di [colonna](#colonne-bool-icone)), icone di ordinamento e paginazione

### <a id="utilizzo-script"></a>Utilizzo da script

[⬆︎ Torna all'indice](#indice)

```twig
{%- set linkScheda = path('xxx') -%}
<p class="inner-nav-main"><a href="{{ linkScheda }}">Nuovo xxx</a></p>
<json-table jsonUrl="{{ path('yyy') }}" data-link-scheda="{{ linkScheda }}"></json-table>
<p class="inner-nav"></p>
```

```javascript
import '@massimo-cassandro/minimo/json-table';

const jtable = document.querySelector('json-table')
  ,linkScheda = jtable.dataset.linkScheda
  ,jtFilterForm = document.getElementById('jt-filter')
;
// oppure: const jtable = document.createElement('json-table');

jtable.init({
  // jsonUrl: '/api/rows.json', // non necessario se impostato come attributo
  perPage: 50,
  serverSide: true, // se necessaria la paginazione 
  caption: 'Utenti',
  initialSort: { name: 'asc' }, // default: null
  filterForm: 'jt-filter', // oppure document.getElementById('jt-filter') (HTMLFormElement)
  tfoot: true,
  cols: [
    { key: 'id' }, // se il valore di `key` è 'id', il dataType è 'id' di default, non serve dichiararlo a meno che non sia diverso
    { 
      key: 'name', 
      title: 'Nome', 
      render: row => `<a href="${linkScheda}/${row.id}">${row.name}</a>` 
    },
    { 
      key: 'amount', 
      title: [{ tag: 'span', attrs: { title: 'Importo complessivo' }, content: 'Imp.' }],
      dataType: 'euro', 
      tfootRender: '@sum' 
     },
    { 
      key: 'active', 
      title: 'Attivo', 
      dataType: 'bool' 
    },
  ],
});

// dati inline al posto di jsonUrl (se presenti entrambi, `data` prevale)
jtable.init({
  data: [{ name: 'Mario', city: 'Roma' }, ...],
  cols: [...]
});

// se appena creato, appendere dopo init():
document.body.appendChild(jtable);
```

Vedi anche [Ricerca e ordinamento](#ricerca-ordinamento)


#### <a id="utilizzo-dombuilder"></a>Con `domBuilder`

```javascript
domBuilder([
  {
    tag: 'json-table',
    attrs: { caption: 'Utenti' },
    callback: el => el.init({ jsonUrl: '/api/rows.json', cols: [...] })
  }
], container);
```

### <a id="utilizzo-misto"></a>Utilizzo misto – attributi HTML + script

[⬆︎ Torna all'indice](#indice)

I parametri non inclusi in `init()` vengono letti dall'attributo HTML corrispondente:

```html
<json-table caption="Utenti" search="false" cols='[...]'></json-table>
```

```javascript
jtable.init({ jsonUrl: '/api/rows.json' }); // jsonUrl da script, caption, search e cols da attributo
```

**Ordine di precedenza:** `init()` > attributo HTML > `JsonTable.setDefaults()` > default interno.

Per ignorare esplicitamente un attributo e utilizzare il valore di default, utilizzare `null` nel config:

```javascript
jtable.init({ jsonUrl: '/api/rows.json', search: null }); // search == default (true)
```

I parametri oggetto `classes`, `labels`, `dataTypes` e `serverParams` vengono **uniti** ai default
(merge a un livello), quindi ogni sorgente deve indicare solo le chiavi da sovrascrivere:

```javascript
jtable.init({ classes: { table: 'table' } }); // le altre classi restano quelle di default
```

### <a id="quick-start-esempi"></a>Esempi

[⬆︎ Torna all'indice](#indice)

#### <a id="quick-start-autocomplete"></a>Esempio: form di filtro con autocomplete e stato salvato

Con un autocomplete associato ad un id numerico in un [form di filtro](#filterform), al server viene inviata solo la variabile relativa al campo hidden legato al campo `input[search]` dell'autocomplete. Il testo visibile di quest'ultimo va salvato a parte nello stato tramite `extra`, così da ripopolare l'input al ritorno sulla pagina. L'input visibile non deve avere `name`: altrimenti verrebbe inviato al server in ogni richiesta.

```html
<form id="jt-filter">
  <input type="text" id="cliente-ac">       <!-- testo visibile, senza name -->
  <input type="hidden" name="cliente_id">   <!-- valore inviato al server -->
  <button type="submit">Cerca</button>
  <button type="reset">Reset</button>
</form>

<json-table id="elenco-ordini" jsonurl="/ordini-json" filterform="jt-filter" cols='[...]'></json-table>
```

```javascript
const jtable = document.getElementById('elenco-ordini');

jtable.addEventListener('jt:statesave', e => {
  e.detail.state.extra = { clienteLabel: document.getElementById('cliente-ac').value };
});

jtable.addEventListener('jt:stateload', e => {
  document.getElementById('cliente-ac').value = e.detail.state.extra?.clienteLabel ?? '';
});
```

Spiegazione completa e varianti in [Esempio completo: autocomplete in un form di filtro](#statesave-extra-autocomplete).

#### <a id="quick-start-esempio-filtro"></a>Esempio completo con filtro

Esempio di una tabella json-table con filtro aggiuntivo (twig e javascript):

**Twig**, con autocomplete e classi Bootstrap 5:

```twig
{{ form_start(form, { attr: {id: 'jt-filter', 'data-disable-submit': 'false', class: 'd-print-none'} }) }}
{{ form_errors(form) }}


  <fieldset class="fset">
    <legend>Filtra ....</legend>
    <div class="row align-items-end">
      <div class="col-md-10 col-lg-5">
        <div class="form-group">
          <label for="ac-dest">Destinazioni</label>
          <input class="form-control" id="ac-dest" value="" type="search">
        </div>
      </div>

      <div class="col-md-2">
        <div class="form-group">
          <button type="submit" class="btn btn-primary">Filtra</button>
        </div>

        <div class="form-group">
          <button type="reset" class="btn btn-outline-secondary">Reset</button>
        </div>
      </div>
    </div>
  </fieldset>

{{ form_widget(form._token) }}
{{ form_end(form, {'render_rest': false}) }}
```

**Javascript**

```javascript
import  { JsonTable } from '@massimo-cassandro/minimo/json-table'; // se non già inizializzato
import '@massimo-cassandro/minimo/json-table/jq-datatable-mode';   // solo per compatibilita api jquery-datatable, se non già importato

// autocomplete (versione transitoria di minimo, richiede @tarekraafat/autocomplete.js; CSS da importare a parte)
import { autocompleteEngine, checkAutocomplete } from '@massimo-cassandro/minimo/autocomplete';


const jtableId = 'jt-xxxx'
  ,jtable = document.querySelector('json-table')
  ,linkScheda = jtable.dataset.linkScheda
  ,jtFilterForm = document.getElementById('jt-filter')
  ,jtStorageKey = jtableId + '-stateKey'

  // campi form
  ,acDestField = document.getElementById('ac-dest')
;

// (oppure un wrapper di progetto che imposta `ac_url` e `fetch_result_function`)
// al reset del form l'autocomplete azzera da sé il campo hidden, prima che json-table rilegga il form
autocompleteEngine({
  autocomplete_field: acDestField,
  ac_url: '/api/destinazioni/autocomplete/',
  fetch_result_function: data => data.map(item => ({ id: item.id, val: item.nome, list_display: item.nome })),
  extra_query_params: {},
  hidden_id: 'dest'
});

const ac_dest_hidden = document.getElementById('dest');

// `dataset.sel` (testo dell'ultima selezione) viene impostato all'inizializzazione dell'autocomplete:
// dopo il ripristino dello stato va riallineato, altrimenti `checkAutocomplete` svuota i campi al submit
// TODO: da eliminare con la revisione dell'autocomplete (vedi minimo, TODO-autocomplete/TODO-refactoring.md)
jtable.addEventListener('jt:stateload', () => {
  [acDestField].forEach(field => {
    if(field) {
      field.dataset.sel = field.value;
    }
  });
});

// json-table legge il form in un task successivo al submit: i campi sono già stati verificati
jtFilterForm.addEventListener('submit', () => {
  checkAutocomplete(acDestField, ac_dest_hidden);
}, false);

jtable.id = jtableId;


jtable.addEventListener('jt:statesave', e => {
  e.detail.state.extra = { acDestLabel: acDestField.value };
});

jtable.addEventListener('jt:stateload', e => {
  acDestField.value = e.detail.state.extra?.acDestLabel ?? '';
});


jtable.init({
  //jqDatatableMode: true, // se necessario
  filterForm: jtFilterForm,
  stateKey: jtStorageKey, // chiave dello storage
  search: false,
  perPage: 30,
  serverSide: true,
  initialSort: {xxxx: 'desc'},
  cols: [
    { key: 'id', dataType: 'id' }, 
    { 
        key: 'amount', 
        title: [{ tag: 'span', attrs: { title: 'Importo complessivo' }, content: 'Imp.' }]
        dataType: 'euro', 
        tfootRender: '@sum' 
     }
    // ...
  ]
});
```

---

## <a id="parametri"></a>Parametri del componente

[⬆︎ Torna all'indice](#indice)

Tutti i parametri sono impostabili sia da attributo HTML che come oggetto in `init({...})`. I valori di tipo funzione solo da `init()`.

**Parametri non riconosciuti.** In sviluppo (`process.env.NODE_ENV === 'development'`, impostato da webpack) o con `debug: true`, il componente segnala in console con un `console.warn` i parametri che non riconosce e che quindi vengono ignorati. Il controllo riguarda:

- le chiavi passate a `init()`/`reload()` e a `JsonTable.setDefaults()`;
- gli attributi HTML (esclusi quelli globali come `id`, `class`, `style`, e gli attributi `data-*`, `aria-*`, `on*`);
- le chiavi di `classes`, `labels` e `serverParams`;
- le chiavi delle definizioni delle colonne (`cols`).

Quando il nome sembra un errore di digitazione viene suggerito quello corretto, es. `` init(): `perpage` non riconosciuto, ignorato (forse `perPage`?) ``. Ogni avviso viene mostrato una sola volta; in produzione il controllo non viene eseguito.

**Chiavi delle colonne assenti nei dati.** Con le stesse condizioni (sviluppo o `debug: true`), a ogni caricamento dei dati viene segnalata con un `console.error` ogni colonna la cui `key` non è presente in nessuna delle righe ricevute, es. `` cols: la chiave `activ` non è presente nei dati (forse `active`?) ``: senza segnalazione la colonna risulterebbe vuota, o con valori nulli nelle colonne `bool`, senza alcun errore. Vengono controllate anche le chiavi usate nei `render` stringa ([sintassi Mustache](#sintassi-mustache)): valori e sezioni, es. `` cols (render di `name`): la chiave `idd` del template non è presente nei dati (forse `id`?) ``. Questo controllo riguarda tutte le colonne, comprese quelle virtuali e quelle con `parse`, perché il template legge sempre i campi della riga.

Un campo assente solo in alcune righe non viene segnalato (è considerato opzionale); lo stesso vale per una chiave annidata il cui livello superiore è `null` in tutte le righe (es. `owner.name` con `owner: null`), perché non si può stabilire se il campo esiste. Dal controllo della `key` della colonna sono escluse:

- le colonne con `parse`, in cui la `key` può essere un semplice identificatore;
- le colonne virtuali, la cui `key` non corrisponde a un campo dei dati (es. una colonna azioni con `render`): quelle con `virtual: true`, oppure, con `virtual` non impostato, quelle la cui `key` inizia con `_` (es. `_actions`). Se un campo del JSON inizia davvero con `_`, `virtual: false` rende reale la colonna e la include nel controllo.

```js
cols: [
  { key: 'name', render: row => `<a href="/u/${row.id}">${row.name}</a>` }, // controllata
  { key: 'actions', virtual: true, sortable: false, render: row => `…` },   // esclusa
  { key: '_edit', sortable: false, render: row => `…` },                     // esclusa (prefisso `_`)
  { key: '_id', virtual: false }                                             // controllata: `_id` è un campo del JSON
]
```

Il rendering prosegue comunque; in produzione il controllo non viene eseguito.

| Parametro | Tipo / default | Descrizione |
|---|---|---|
| `boolFalseIcon` | icona, vedi nota (icona `x-bold`) | Icona per i valori `false` (tipo bool). Sovrascrivibile per colonna ([Icone bool di colonna](#colonne-bool-icone)) |
| `boolNullIcon` | icona, vedi nota (`null`) | Icona per i valori nulli o non booleani (tipo bool), al posto di `renderNullAs`. Sovrascrivibile per colonna |
| `boolTrueIcon` | icona, vedi nota (icona `check-bold` di minimo (Phosphor)) | Icona per i valori `true` (tipi bool e boolTrueOnly). Sovrascrivibile per colonna |
| `caption` | string o Function (`null`) | Caption della tabella (testo o HTML), oppure funzione che restituisce stringa o Node. Mostrata sotto la tabella (vedi "Caption e paginazione") |
| `captionPosition` | `'top'`, `'abovePagination'` o `'belowPagination'` (`'abovePagination'`) | Posizione della caption, su una riga propria: `'top'` in cima al componente, sopra il blocco info (testo info, navigazione rapida e ricerca); `'abovePagination'`/`'belowPagination'` sotto la tabella, nella barra del footer, sopra/sotto la navigazione delle pagine. Non ha effetto se il template colloca altrove `caption` o `pagination` |
| `classes` | Object | Classi consumer (vedi sotto), unite ai default |
| `cols` | ColDefinition[] | **OBBLIGATORIO**: definizione delle colonne (vedi sotto). Se assente o vuoto la tabella non viene generata e viene segnalato un errore in console. Senza `init()` l'errore compare al termine del caricamento della pagina, così `cols` può essere passato anche da uno script separato; un `init()` chiamato dopo il caricamento della pagina (ad es. dopo un `await`) funziona, ma l'errore può comparire comunque |
| `currency` | string (`'EUR'`) | Codice ISO 4217 usato dal tipo `currency` |
| `currPercLocaleOpts` | Intl.NumberFormatOptions (`{ minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }`) | Tipi currency/euro/euroNoDec/perc/percDecimal (`euroNoDec` ne sovrascrive i decimali). `useGrouping: 'always'` forza il separatore delle migliaia anche dove il locale lo omette (es. `1234` in `it-IT`) |
| `data` | Array&lt;Object&gt; (`null`) | Righe inline; prevale su `jsonUrl`. Da attributo va passato come stringa JSON ed è sempre inteso come array delle righe (`jsonDataField` ignorato) |
| `dataTypes` | Object (`{}`) | Tipi di dato personalizzati, uniti a quelli predefiniti (vedi [dataTypes](#datatypes)) |
| `datesLocaleOpts` | Intl.DateTimeFormatOptions (`{ year: 'numeric', month: 'short', day: 'numeric' }`) | Parte data dei tipi date/datetime |
| `debug` | boolean (`false`) | Log in console di parametri, colonne, dati, stato ed elementi generati; attiva anche la segnalazione dei parametri non riconosciuti fuori dall'ambiente di sviluppo (vedi sopra) |
| `filterForm` | string o HTMLFormElement (`null`) | Id del form di filtro collegato (da `init()` anche l'elemento): i suoi valori vengono aggiunti alla query string di `jsonUrl` e al submit/reset la tabella viene aggiornata. Senza `jsonUrl` viene usato l'attributo `action` del form. Vedi [Form di filtro collegato](#filterform) |
| `filteredRecField` | string (`'filteredRec'`) | Solo server-side: chiave del JSON con il numero di record che soddisfano la ricerca corrente; se assente vale `totRecField` |
| `hScrollIndicator` | boolean o Object (`true`) | Indicatore sottile, sempre visibile, dello scroll orizzontale della tabella, sopra il wrapper (componente [`h-scroll-indicator`](../../components/h-scroll-indicator/h-scroll-indicator-docs.md)): `true` = opzioni predefinite, oggetto = opzioni del componente (`position`, `sticky`, `className`), `false` = disattivato. Da attributo HTML: `hscrollindicator="false"` o JSON (`hscrollindicator='{"position":"both"}'`). Vedi [Indicatore di scroll orizzontale](#parametri-hscrollindicator) |
| `iconClass` | string o null (`'icon'`) | Classe/i di base delle icone del file sprite (`[[@icon:nome]]`, `'@icon:nome'`), a cui si aggiungono le classi indicate dopo il nome; `null` o `''` = nessuna classe di base (vedi [Icone](#mustache-icone)) |
| `iconFile` | string (`null`) | URL del file sprite SVG usato da `[[@icon:nome]]` nei `render` stringa e dalle icone `'@icon:nome'` (vedi [Icone](#mustache-icone)). Non sostituisce le icone predefinite (`boolTrueIcon`, `boolFalseIcon`, icone di ordinamento e paginazione), che restano gli SVG inline di minimo: per usare lo sprite vanno impostate esplicitamente, es. `boolTrueIcon: '@icon:check'` |
| `infoText` | string, Function o null (`null`) | Contenuto dell'area info: stringa mustache-like con i segnaposto `{start}`, `{end}`, `{totRec}`, `{filteredRec}`, `{page}`, `{totPages}`, oppure funzione `(start, end, totRec, filteredRec, page, totPages) => string\|Node`. `null` = viene usato `labels.info` ([Altre info](#parametri-infotext)) |
| `initialSort` | oggetto { chiave: 'asc'\|'desc' } o null (`null`) | Ordinamento applicato al caricamento: uno o più criteri in ordine di priorità, es. `{ city: 'asc', name: 'desc' }` |
| `jqDatatableMode` | boolean (`false`) | Se `true` imposta come default i valori compatibili con il formato server-side di jQuery DataTables: `jsonDataField: 'data'`, `totRecField: 'recordsTotal'`, `filteredRecField: 'recordsFiltered'`, `serverSide: true` e i `serverParams` indicati in "Modalità jQuery DataTables". Ogni valore resta sovrascrivibile. Il codice della modalità è un modulo opzionale, caricato solo quando serve ([Caricamento del modulo](#jq-caricamento)) |
| `jsonDataField` | string o null (`'data'`) | Chiave del JSON che contiene l'array delle righe (es. `'data'` per `{ data: [...] }`); `null` o `''` = la root del JSON è l'array stesso |
| `jsonUrl` | string (`null`) | URL del JSON da caricare. Ignorato se `data` è presente. Con `filterForm` può essere omesso: viene usato l'attributo `action` del form |
| `labels` | Object | Testi (vedi sotto), uniti ai default |
| `locale` | string (`'it-IT'`) | Locale per numeri, date e confronto stringhe nell'ordinamento |
| `loader` | boolean (`true`) | Spinner di caricamento: al primo caricamento, al posto della tabella non ancora costruita, e in modalità server-side come overlay che copre la tabella a ogni richiesta successiva. Vedi [Spinner di caricamento](#parametri-loader) |
| `loaderDelay` | number (`0`) | Solo server-side: ritardo (ms) prima della comparsa dell'overlay: le richieste più rapide non lo mostrano; `0` = immediato |
| `loaderIcon` | icona, vedi nota (`null`) | Contenuto al posto dello spinner predefinito di minimo (es. uno SVG animato); `null` = spinner predefinito |
| `miniNav` | boolean (`true`) | Se mostrare la miniNav, la navigazione rapida (pagina precedente/successiva) della sezione info. Sempre nascosta con una sola pagina ([Paginazione](#paginazione-tabella)) |
| `miniNavInput` | boolean (`true`) | Se aggiungere alla miniNav, tra i due pulsanti, il numero di pagina (es. "12 / 50"), modificabile per andare direttamente a una pagina e trigger di un popover con le pagine suggerite. Mostrato solo con più di due pagine ([Paginazione](#paginazione-tabella)) |
| `miniNavPopoverPosition` | `'bottom'` o `'top'` (`'bottom'`) | Apertura del popover delle pagine suggerite della miniNav, sotto o sopra il numero di pagina; se non c'è spazio si apre dalla parte opposta ([Paginazione](#paginazione-tabella)) |
| `numbersLocaleOpts` | Intl.NumberFormatOptions (`{ maximumFractionDigits: 2, useGrouping: 'always' }`) | Tipo `num` (per `useGrouping` vedi `currPercLocaleOpts`) |
| `paginationButtons` | number (`10`) | Numero di pulsanti di pagina consecutivi mostrati nella navigazione sotto la tabella, oltre alla prima e all'ultima pagina (sempre visibili). Le pagine omesse sono sostituite da un pulsante "…" che fa scorrere i pulsanti visibili di `paginationButtons` posizioni, senza cambiare pagina ([Paginazione](#paginazione-tabella)) |
| `paginationNextIcon` | icona, vedi nota (icona `caret-right`) | Icona del pulsante "pagina successiva" |
| `paginationPrevIcon` | icona, vedi nota (icona `caret-left`) | Icona del pulsante "pagina precedente" |
| `perPage` | number (`25`) | Righe per pagina; `0` = nessuna paginazione (tutte le righe, nessuna navigazione) |
| `renderNaNAs` | string o null (`'—'`) | Contenuto per i valori non numerici nei tipi numerici |
| `renderNullAs` | string o null (`'—'`) | Contenuto per i valori null/undefined |
| `renderZeroAs` | string o null (`null`) | Se non null, contenuto per i valori numerici pari a zero |
| `search` | boolean (`true`) | Genera l'input di ricerca |
| `searchDebounce` | number (`300`) | Millisecondi di attesa dopo l'ultimo tasto prima di eseguire la ricerca |
| `searchFields` | array o null (`null`) | Campi su cui cercare oltre a quelli delle colonne ricercabili, anche se non presenti in `cols`: percorsi del JSON o funzioni `row => valore` in client-side, nomi di campo (anche `tabella.campo`) in server-side. Da attributo HTML: array JSON o stringa separata da virgole. Vedi [Ricerca e ordinamento](#ricerca-esempi) |
| `serverParams` | Object | Nomi dei parametri di query string in modalità server-side, uniti ai default (vedi sotto) |
| `serverSide` | boolean (`false`) | Paginazione, ordinamento e ricerca delegati al server (vedi "Modalità server-side"). Richiede `jsonUrl` |
| `sortAscArrowIcon` | icona, vedi nota (icona `arrow-up`) | Icona del pulsante di ordinamento, ordinamento asc attivo |
| `sortDescArrowIcon` | icona, vedi nota (icona `arrow-down`) | Icona del pulsante di ordinamento, ordinamento desc attivo |
| `sortNoneArrowIcon` | icona, vedi nota (icona `arrows-down-up`) | Icona del pulsante di ordinamento, nessun ordinamento |
| `stateKey` | string o null (`null`) | Chiave dello stato nello storage; `null` = `json-table:<pathname>:<id>`. Vedi [Persistenza dello stato](#statesave) |
| `stateMaxAge` | number o string (`0`) | Durata massima dello stato salvato: secondi oppure durata come `'3gg'`, `'12h'`, `'1d 12h'`; `0` = nessuna scadenza. Vedi [Scadenza dello stato](#statesave-scadenza) |
| `statePageStorage` | `'session'` o `'local'` (`'session'`) | Solo con `stateStorage: 'local'`: con `'session'` la pagina corrente viene salvata solo in `sessionStorage` (in una nuova sessione si riparte da pagina 1), con `'local'` anche in `localStorage`. Vedi [Chiave e storage](#statesave-chiave) |
| `stateReferrers` | array, string o null (`null`) | Pagine di provenienza da cui lo stato viene ripristinato: prefissi di path e, solo da `init()`, `RegExp` o funzioni `(url) => boolean`. `null` = qualunque pagina. Da attributo HTML: array JSON o path separati da virgola. Vedi [Pagina di provenienza](#statesave-referrers) |
| `stateSave` | boolean (`true`) | Salva pagina, ordinamento, ricerca e valori applicati di `filterForm` e li ripristina al caricamento successivo. Senza `id`, `tableId` e `stateKey` all'elemento viene assegnato un id `json-table-<n>`. Vedi [Persistenza dello stato](#statesave) |
| `stateStorage` | `'session'` o `'local'` (`'session'`) | Storage dello stato: `sessionStorage` o `localStorage` |
| `tableId` | string (`null`) | Id del tag `<table>` |
| `template` | Array (`[{ slot: 'infoSection' }, { slot: 'table' }]`) | Layout del contenitore principale (vedi "Template") |
| `tfoot` | boolean (`false`) | Genera il tfoot (vedi `tfootRender` delle colonne). Non disponibile in modalità server-side |
| `timesLocaleOpts` | Intl.DateTimeFormatOptions (`{ hour12: false, hour: '2-digit', minute: '2-digit' }`) | Parte ora del tipo datetime |
| `totRecField` | string (`'totRec'`) | Chiave del JSON con il totale dei record (numerico); se assente o non numerico il totale è la lunghezza dell'array |
| `trCallback` | (tr, row, params, subIdx) => void (`null`) | **[solo JS]** Callback invocata dopo il rendering di ogni `<tr>` del body. `subIdx` è l'indice del `<tr>` all'interno del record (sempre 0 se nessuna colonna usa [`rowspan`](#colonne-rowspan)) ([Altre info](#parametri-trcallback)) |
| `updateFooterOnPageChange` | boolean (`false`) | Se `true` `tfootRender` riceve solo i record della pagina corrente (subtotali di pagina) e il footer si aggiorna a ogni cambio pagina; se `false` riceve l'intero set filtrato e si aggiorna solo al cambio filtro |

**Nota sulle icone**: ogni icona può essere una stringa SVG/HTML (es. import `?inline`) o di testo semplice (es. `'B'`), una stringa `'@icon:nome classi'` che fa riferimento al file sprite `iconFile` (vedi [Icone](#mustache-icone)), un Node, un oggetto domBuilder o una funzione che restituisce uno di questi valori.

### <a id="parametri-classes"></a>`classes`

Nomi delle classi assegnate agli elementi generati. Le classi interne di layout (CSS module) vengono **sempre** applicate in aggiunta a queste; gli eventuali valori inseriti sostituiscono quelli di default.

```javascript
{
  classes: {...}
}
```

| Parametro | Default | Descrizione |
|---|---|---|
| `boolCell` | `null` | classe aggiuntiva per tutte le celle di tipo bool |
| `boolFalse` | `null` | classe aggiuntiva per le celle bool con valore false |
| `boolNull` | `null` | classe aggiuntiva per le celle bool con valore nullo o non booleano |
| `boolTrue` | `null` | classe aggiuntiva per le celle bool con valore true |
| `caption` | `null` | contenitore della caption |
| `empty` | `null` | cella unica mostrata in assenza di righe |
| `info` | `null` | sezione info (testo + miniNav + ricerca) |
| `infoOuter` | `null` | contenitore esterno della sezione info |
| `loader` | `null` | contenitore dello spinner di caricamento (iniziale e overlay) |
| `loaderSpinner` | `null` | spinner di caricamento (aggiunta a `spinner`, o al contenitore di `loaderIcon`) |
| `miniNav` | `null` | miniNav (navigazione rapida della sezione info) |
| `miniNavInput` | `null` | numero di pagina modificabile della miniNav |
| `miniNavPopover` | `null` | popover delle pagine suggerite della miniNav |
| `nowrap` | `'text-nowrap'` | no-wrap |
| `numeric` | `'text-numeric'` | cifre tabulari (tipi numerici) |
| `pagination` | `null` | `<nav>` della paginazione |
| `paginationBtn` | `'btn-reset'` | pulsanti della paginazione (anche della miniNav) |
| `resultInfo` | `null` | contenitore del testo info |
| `search` | `null` | wrapper dell'input di ricerca |
| `searchInput` | `'form-control form-control-sm'` | input di ricerca |
| `sortBtn` | `'btn-reset'` | pulsanti di ordinamento nei `<th>` |
| `table` | `'table table-bordered'` | tag `<table>` |
| `tableFooter` | `null` | barra sotto la tabella (caption + paginazione) |
| `tableWrapper` | `'table-responsive'` | div che racchiude la tabella |
| `textCenter` | `'text-center'` | allineamento al centro |
| `textEnd` | `'text-end'` | allineamento inline-end |
| `textStart` | `null` | allineamento inline-start (con css `table` di *minimo* il default è `start`) |
| `wrapper` | `null` | contenitore principale (`<section>`: info + tabella) |

Le classi di allineamento (`textEnd`, `textCenter`, `nowrap`, `numeric`) sono quelle usate dai
tipi di dato predefiniti: modificandole si cambiano le classi di tutte le colonne di quel tipo.

### <a id="parametri-labels"></a>`labels`

```javascript
{
  labels: {...}
}
```

| Parametro | Default | Descrizione |
|---|---|---|
| `currentPage` | `'Pagina {page}, corrente'` | `title`/`aria-label` del pulsante della pagina corrente |
| `info` | `'Righe {start}–{end} di {filteredRec}'` | template del testo info (vedi `infoText`) |
| `infoPages` | `' (pag. {page} di {totPages})'` | accodato a `info` quando c'è più di una pagina, con gli stessi segnaposto; `''` per non mostrarlo. Non viene accodato a un `infoText` personalizzato |
| `loading` | `'Caricamento dati…'` | testo dello spinner di caricamento (nascosto visivamente) |
| `miniNavAriaLabel` | `'Navigazione rapida tra le pagine'` | `aria-label` della miniNav |
| `miniNavInput` | `'Vai alla pagina'` | `aria-label`/`title` del numero di pagina modificabile della miniNav |
| `miniNavPages` | `'Pagine'` | `aria-label` dell'elenco delle pagine suggerite della miniNav |
| `miniNavTotPages` | `'/ {totPages}'` | testo dopo il numero di pagina della miniNav |
| `nextPage` | `'Pagina successiva'` | `title`/`aria-label` del pulsante successivo |
| `nextPages` | `'Mostra le pagine da {start} a {end}'` | `title`/`aria-label` del pulsante "…" che fa scorrere in avanti i pulsanti di pagina; `{start}`/`{end}` = prima/ultima pagina che verrà mostrata |
| `noResults` | `'Nessun risultato per la ricerca'` | testo info e cella unica con ricerca senza risultati |
| `noRows` | `'Nessun record trovato'` | testo info e cella unica con set di dati vuoto |
| `pageTitle` | `'Vai a pagina {page}'` | `title`/`aria-label` dei pulsanti pagina |
| `paginationAriaLabel` | `'Navigazione pagine'` | `aria-label` del `<nav>` |
| `prevPage` | `'Pagina precedente'` | `title`/`aria-label` del pulsante precedente |
| `prevPages` | `'Mostra le pagine da {start} a {end}'` | come `nextPages`, scorrimento indietro |
| `searchAriaLabel` | `'Filtra risultati'` | `aria-label` dell'input di ricerca |
| `searchPlaceholder` | `'Cerca...'` | placeholder dell'input di ricerca |
| `searchTitle` | `'Cerca nella tabella'` | attributo `title` dell'input di ricerca |
| `sortAsc` | `'Ordina questa colonna in senso ascendente (A → Z)'` | `title`/`aria-label` del pulsante di ordinamento: descrive l'azione del prossimo click |
| `sortDesc` | `'Ordina questa colonna in senso discendente (Z → A)'` | `title`/`aria-label` del pulsante di ordinamento: descrive l'azione del prossimo click |
| `sortNone` | `'Rimuovi l’ordinamento a questa colonna'` | `title`/`aria-label` del pulsante di ordinamento: descrive l'azione del prossimo click |

### <a id="parametri-infotext"></a>`infoText`

Definisce il contenuto dell'area info (`elements.resultInfo`), aggiornata a ogni cambio di pagina, ricerca, ordinamento o filtro. Può essere:

- `null` (default): viene usato il template `labels.info`, seguito da `labels.infoPages` quando c'è più di una pagina (es. `Righe 26–50 di 214 (pag. 2 di 9)`)
- una stringa mustache-like con i segnaposto elencati sotto, che sostituisce `labels.info` (e `labels.infoPages`)
- una funzione con argomenti posizionali, che restituisce il contenuto (testo, stringa HTML, Node o array domBuilder):

```javascript
infoText: (start, end, totRec, filteredRec, page, totPages) => contenuto
```

#### Segnaposto e argomenti

| Segnaposto / argomento | Valore |
|---|---|
| `{end}` | indice dell'ultimo record della pagina corrente (0 se non ci sono righe) |
| `{filteredRec}` | totale dei record dopo il filtro |
| `{page}` | pagina corrente |
| `{start}` | indice (da 1) del primo record della pagina corrente, nel set filtrato (0 se non ci sono righe) |
| `{totPages}` | numero di pagine |
| `{totRec}` | totale dei record non filtrati (dal JSON, vedi `totRecField`, o lunghezza dei dati) |

Nella stringa i segnaposto vengono sostituiti dai numeri formattati secondo `locale`, mentre la funzione riceve i numeri grezzi, da formattare se necessario.

Differenze tra stringa e funzione in assenza di righe (`filteredRec` pari a 0):

- con `labels.info` o una stringa vengono mostrati `labels.noResults` (ricerca attiva) o `labels.noRows`
- la funzione viene invocata comunque e deve quindi gestire anche questo caso

```javascript
infoText: (start, end, totRec, filteredRec) => {
  if (!filteredRec) {
    return 'Nessun ordine';
  }
  const fmt = n => n.toLocaleString('it-IT');
  return filteredRec < totRec
    ? `Ordini ${fmt(start)}–${fmt(end)} di ${fmt(filteredRec)} (filtrati da ${fmt(totRec)})`
    : `Ordini ${fmt(start)}–${fmt(end)} di ${fmt(totRec)}`;
}
```

La funzione è utilizzabile solo da `init()` (o `JsonTable.setDefaults()`); da attributo HTML `infoText` può essere solo una stringa.

### <a id="parametri-trcallback"></a>`trCallback`

**[solo JS]** Funzione invocata per ogni `<tr>` del body, dopo che tutte le sue celle sono state riempite (e quindi dopo i `render` delle colonne):

```javascript
trCallback: (tr, row, params, subIdx) => void
```

- `tr` – l'elemento `<tr>` appena generato (già con l'attributo `data-jt-idx`)
- `row` – l'oggetto dati del record, non modificato da eventuali `parse`
- `params` – i parametri risolti della tabella
- `subIdx` – l'indice del `<tr>` all'interno del record (sempre 0 se nessuna colonna usa [`rowspan`](#colonne-rowspan))

Il valore restituito viene ignorato. Serve a intervenire sulla riga nel suo insieme, mentre il `render` di una colonna è pensato per la singola cella (anche se riceve `tr`):

```javascript
// classe e attributo sulla riga in base ai dati
trCallback: (tr, row) => {
  tr.classList.toggle('text-muted', !row.active);
  tr.dataset.id = row.id;
}

// riga cliccabile che apre la scheda del record
trCallback: (tr, row) => {
  tr.style.cursor = 'pointer';
  tr.addEventListener('click', () => location.href = `/clienti/${row.id}`);
}
```

Accorgimenti:

- le righe vengono rigenerate a ogni cambio di pagina, ordinamento, ricerca o filtro (e in modalità server-side a ogni nuova richiesta): la funzione viene quindi invocata ogni volta sui nuovi `<tr>`, e gli eventuali listener vanno aggiunti lì, non una volta sola dopo `init()`. In alternativa, per tabelle con molte righe, si può usare un unico listener delegato sul `tbody` (`jtable.elements.tbody`) e risalire al record con `data-jt-idx`
- con [`rowspan`](#colonne-rowspan) la funzione viene invocata una volta per ogni `<tr>` del record: per agire una sola volta per record va usato `subIdx === 0`, mentre per applicare un'impostazione all'intero record (es. un colore di sfondo) va ripetuta su ogni `<tr>`
- non viene invocata per la cella unica mostrata in assenza di righe, né per le righe di `thead` e `tfoot`
- non è utilizzabile da attributo HTML, che non può contenere funzioni

### <a id="parametri-loader"></a>Spinner di caricamento (`loader`)

Lo spinner di caricamento viene mostrato:

- al **primo caricamento** (e a ogni `reload()`, che ricostruisce la tabella), in qualunque modalità: prima che la struttura della tabella venga costruita, al posto della tabella stessa;
- solo in modalità **server-side**, a ogni richiesta successiva (cambio pagina, ordinamento, ricerca, submit/reset di `filterForm`, `refresh()`): come overlay semitrasparente che copre la tabella, compresa la barra del footer con la paginazione, con lo spinner all'altezza del click che ha generato la richiesta (es. pulsante di paginazione o intestazione; da tastiera, all'altezza dell'elemento attivo), sempre entro i limiti dell'overlay, così da restare visibile anche con tabelle lunghe. Quando la richiesta non nasce da un'interazione con la tabella (ricerca, `filterForm`, `refresh()`) lo spinner segue `--jt-loader-justify-content` (predefinito: in alto, sopra l'intestazione). L'overlay blocca i click su intestazioni e paginazione finché la richiesta non termina; l'input di ricerca e il form di filtro restano utilizzabili.

In modalità client-side le richieste successive al primo caricamento (`refresh()`, `filterForm`) riducono soltanto l'opacità della tabella (`--jt-busy-opacity`).

Lo spinner predefinito è `.spinner` di minimo ([`src/css/spinner-circle-basic.css`](../../css/spinner-circle-basic.css), importato dal componente), le cui custom properties `--spinner-*` vengono ridefinite a partire dalle `--jt-loader-spinner-*`: colori, dimensioni e posizione si personalizzano con le [custom properties](#custom-properties) `--jt-loader-*`, le classi con `classes.loader` e `classes.loaderSpinner`, il testo per le tecnologie assistive con `labels.loading`.

```javascript
jtable.init({
  loaderDelay: 200,                         // server-side: nessun overlay per le risposte più rapide di 200ms
  loaderIcon: '<svg …>…</svg>',             // al posto dello spinner di minimo (anche '@icon:nome', Node, domBuilder)
  classes: { loader: 'my-loader' },
  labels: { loading: 'Caricamento clienti…' }
});
```

```css
json-table {
  --jt-loader-background-color: rgb(255 255 255 / .8);
  --jt-loader-backdrop-filter: blur(2px);
  --jt-loader-justify-content: center;
  --jt-loader-spinner-color: var(--accent);
  --jt-loader-spinner-size: 3rem;
}
```

Con `loader: false` non viene mostrato alcuno spinner: al primo caricamento l'elemento resta vuoto, durante le richieste server-side la tabella viene solo resa semitrasparente.

### <a id="parametri-hscrollindicator"></a>Indicatore di scroll orizzontale (`hScrollIndicator`)

Le tabelle più larghe del contenitore scorrono dentro il wrapper (`classes.tableWrapper`, `.table-responsive` di default), ma la barra di scroll nativa compare solo in fondo alla tabella e, su macOS, resta nascosta finché non si scorre. Per questo json-table collega al wrapper, per default, il componente [`h-scroll-indicator`](../../components/h-scroll-indicator/h-scroll-indicator-docs.md): un indicatore molto sottile, sopra la tabella, visibile solo quando c'è overflow orizzontale, che mostra la parte di tabella visibile e si può trascinare (o cliccare sulla traccia) per scorrere.

```javascript
jtable.init({ hScrollIndicator: false });                                  // disattivato
jtable.init({ hScrollIndicator: { position: 'both' } });                  // sopra e sotto la tabella
jtable.init({ hScrollIndicator: { sticky: true, className: 'my-hsi' } });  // resta visibile scorrendo la pagina
```

```html
<json-table hscrollindicator="false" ...></json-table>
<json-table hscrollindicator='{"position":"both","sticky":true}' ...></json-table>
```

- l'indicatore è un fratello del wrapper, dentro `tableOuter` (vedi [Struttura generata](#struttura)); il wrapper e la sua barra di scroll nativa non vengono modificati;
- cambi di pagina, ordinamento, ricerca, filtro, `refresh()` e le richieste server-side non ricostruiscono il wrapper: l'indicatore si aggiorna da solo quando cambia la larghezza della tabella. `init()`, `reload()` e `destroy()` rimuovono l'indicatore insieme alla struttura, e il successivo caricamento ne crea uno nuovo;
- con `sticky: true` l'indicatore resta visibile entro `tableOuter` (tabella e barra del footer);
- con `classes.tableWrapper: null` il wrapper non ha più `overflow-x: auto` e la tabella non scorre: l'indicatore resta nascosto (non serve disattivarlo). Se il wrapper scorre grazie a una classe diversa, l'indicatore funziona normalmente;
- l'istanza del componente si ottiene con `hScrollIndicator.get(jtable.elements.tableWrapper)`, ad esempio per chiamare `update()`;
- aspetto: custom properties `--hsi-*` del componente, ridefinibili per tutte le tabelle (`json-table { --hsi-thumb-color: … }`) o per una sola con `className`;
- da tastiera la tabella si scorre dal wrapper: se le celle non contengono elementi che ricevono il focus, conviene dare al wrapper `tabindex="0"` (vedi l'accessibilità del componente).

## <a id="colonne"></a>Parametri colonne

[⬆︎ Torna all'indice](#indice)

Parametro **obbligatorio**: array di oggetti, uno per colonna:

```javascript
cols: [
  {/* ...col1... */},
  {/* ...col...  */},
]
```

| Key | Tipo | Default | Descrizione |
|---|---|---|---|
| `boolFalseIcon` | icona | `null` (icona della tabella) | Solo tipo `bool`: icona dei valori `false` della colonna ([Icone bool di colonna](#colonne-bool-icone)) |
| `boolNullIcon` | icona | `null` (icona della tabella) | Solo tipo `bool`: icona dei valori nulli della colonna, al posto di `renderNullAs` |
| `boolTrueIcon` | icona | `null` (icona della tabella) | Solo tipi `bool` e `boolTrueOnly`: icona dei valori `true` della colonna |
| `cellClass` | string | `null` (classi del tipo di dato) | Classi delle celle body/tfoot, in sostituzione di quelle del tipo. Se solo una tra `headerClass` e `cellClass` è presente, l'altra assume lo stesso valore |
| `condition` | boolean o `params => boolean` | `true` | Se `false` la colonna non viene renderizzata ([Altre info](#colonne-condition)) |
| `dataType` | string | `'string'` (`'id'` se `key` è `'id'`) | Tipo di dato, una delle chiavi di `dataTypes`; `type` è un alias equivalente. Vedi [dataTypes](#datatypes) |
| `headerClass` | string | `null` (classi del tipo di dato) | Classi del `<th>`, in sostituzione di quelle del tipo di dato |
| `key` | string | – | **OBBLIGATORIO**: chiave dell'oggetto riga (ammessa la notazione con punto per valori annidati, es. `'owner.name'`) |
| `parse` | `(row, subIdx) => valore` | `null` | **[solo JS]** Preelabora il valore della cella prima del tipo di dato, vedi sotto |
| `render` | `(row, tr, td, subIdx) => contenuto` o stringa [Mustache](#sintassi-mustache) | `null` | Vedi sotto |
| `rowHeading` | boolean | `false` | Se `true` la cella è un'intestazione di riga (`th[scope=row]`) |
| `rowspan` | number o `row => number` | `null` | Numero di `<tr>` occupati dal record, vedi sotto |
| `searchable` | boolean | `true` | Abilita la ricerca sulla colonna |
| `searchKeys` | array di stringhe | `null` | Solo server-side: campi di ricerca inviati al posto di `key` ([vedi sotto](#colonne-ricerca)) |
| `searchValue` | valore o `row => valore` | non impostato (tipo di dato / valore grezzo) | Solo client-side: valore usato per la ricerca ([vedi sotto](#colonne-ricerca)) |
| `sortable` | boolean | `true` | Abilita l'ordinamento sulla colonna |
| `sortKeys` | array di stringhe | `null` | Solo server-side: chiavi di ordinamento inviate al posto di `key` ([vedi sotto](#colonne-ricerca)) |
| `sortValue` | valore o `row => valore` | non impostato (tipo di dato / valore grezzo) | Solo client-side: valore usato per l'ordinamento ([vedi sotto](#colonne-ricerca)) |
| `tfootRender` | `(rows, td) => contenuto`, aggregato `'@…'` o stringa statica | `null` | Contenuto della cella del tfoot (solo se `tfoot` è `true`). `null` = cella vuota. I numeri restituiti dalla funzione sono formattati dal tipo di dato |
| `title` | testo, HTML, Node, array domBuilder o funzione | la chiave | Contenuto del `<th>`. Nelle colonne ordinabili è il testo del pulsante |
| `virtual` | boolean o `null` | `null` (automatico) | Se `true` la `key` è solo un identificatore, non un campo dei dati (es. colonna azioni con `render`), e la sua assenza dal JSON non viene segnalata. Con `null` la colonna è virtuale se la `key` inizia con `_`; `false` rende reale anche una `key` con `_` iniziale. Vedi [Chiavi delle colonne assenti nei dati](#parametri) |

### <a id="colonne-ricerca"></a>Ricerca e ordinamento

Riepilogo dei parametri di colonna; descrizione completa, esempi e parametri di tabella (`initialSort`, `searchFields`) in [Ricerca e ordinamento](#ricerca-ordinamento).

| Parametri | Modalità | Funzione |
|---|---|---|
| `searchable`, `sortable` | entrambe | Includono o escludono la colonna da ricerca e ordinamento |
| `searchValue`, `sortValue` | solo client-side | Valore usato al posto di quello del tipo di dato |
| `searchKeys`, `sortKeys` | solo server-side | Nomi di campo inviati al server al posto di `key` |

Nella modalità sbagliata i parametri vengono ignorati con un avviso in console.

### <a id="colonne-condition"></a>`condition`

Determina se la colonna fa parte della tabella. Può essere un booleano o una funzione che riceve i parametri risolti della tabella e restituisce un booleano (il valore restituito viene convertito con `Boolean()`):

```javascript
condition: params => boolean
```

```javascript
// colonna visibile solo agli amministratori, in base a un attributo del markup
const isAdmin = jtable.dataset.admin === '1';

jtable.init({
  cols: [
    { key: 'name', title: 'Nome' },
    { key: 'margin', title: 'Margine', dataType: 'euro', condition: isAdmin },
    // in base a un parametro della tabella
    { key: 'internalCode', title: 'Codice', condition: params => !params.serverSide }
  ]
});
```

- viene valutata una sola volta per colonna, all'avvio (`init()` o `reload()`), non per ogni riga: per nascondere il contenuto di singole celle va usato [`render`](#colonne-render)
- una colonna con `condition` false viene eliminata del tutto: non genera `<th>`, celle né celle del `tfoot`, non partecipa a ricerca e ordinamento e non compare in `jtable.cols`
- non è un sistema di sicurezza: i dati della colonna restano comunque nel JSON ricevuto dal browser. Per i dati riservati il filtro va fatto lato server
- da attributo HTML è ammesso solo il valore booleano

### <a id="colonne-parse"></a>`parse`

Preelabora il valore della cella, che viene poi formattato dal tipo di dato della colonna: evita di scrivere un `render` che duplicherebbe la formattazione standard. Riceve l'oggetto dati della riga e `subIdx`, l'indice del `<tr>` all'interno del record (sempre 0 se nessuna colonna usa [`rowspan`](#colonne-rowspan)), e restituisce un valore invece del contenuto della cella.

```javascript
// data di scadenza calcolata, formattata dal tipo `date`
{
  key: 'dueDate',
  dataType: 'date',
  parse: row => {
    const date = new Date(row.issueDate);
    date.setDate(date.getDate() + row.paymentDays);
    return date.toISOString();
  }
}
```

- `key` può indicare un campo non presente nei dati: resta l'identificatore della colonna
- `undefined` (nessun `return`) lascia il valore grezzo, mentre `null` viene trattato come un valore nullo (`nullContent` del tipo di dato o `renderNullAs`)
- il valore restituito viene usato anche per ordinamento, ricerca, classi interne del tipo di dato e aggregati del `tfoot`. `sortValue` e `searchValue` della colonna, se definiti, continuano ad avere la precedenza
- la funzione può essere invocata più volte per la stessa cella e non deve quindi avere effetti collaterali; per decorare la cella va usato [`render`](#colonne-render)
- `row` non viene modificato: un `render` che restituisce un contenuto prevale su `parse` e riceve i dati originali, così come le stringhe mustache-like
- con [`rowspan`](#colonne-rowspan), nelle colonne senza `rowspan` il valore grezzo non viene passato alla funzione: l'elemento corrispondente si ottiene con `subIdx`, ad es. `(row, subIdx) => row.prices[subIdx] * 2`. Ricerca e aggregati invocano la funzione per ogni elemento solo se il campo `key` contiene un array
- in modalità server-side agisce solo sulla visualizzazione: ordinamento e ricerca restano a carico del server, che non conosce il valore calcolato. Con `debug` attivo, una colonna ordinabile con `parse` e senza `sortKeys` genera un avviso in console: vedi [Valori calcolati o condizionali](#valori-calcolati-o-condizionali)
- non è utilizzabile da attributo HTML, che non può contenere funzioni: un valore diverso da una funzione genera un errore

### <a id="colonne-render"></a>`render`

Funzione con argomenti posizionali, tutti facoltativi:

```javascript
render: (row, tr, td, subIdx) => contenuto
```

- `row` – l'oggetto dati della riga
- `tr` – l'elemento `<tr>` della riga
- `td` – l'elemento della cella (`<td>` o `<th scope="row">`)
- `subIdx` – l'indice del `<tr>` all'interno del record (sempre 0 se nessuna colonna usa [`rowspan`](#colonne-rowspan))

Il valore restituito è il contenuto della cella: testo, stringa HTML, numero, Node o array
domBuilder. Casi particolari:

- `undefined` (nessun `return`): la cella viene renderizzata dal tipo di dato, come se `render`
  non fosse definito. Utile per decorare soltanto `td`/`tr` (classi, attributi, `title`):

  ```javascript
  render: (row, tr, td) => { if (row.amount < 0) td.classList.add('text-danger'); }
  ```

- `null`: viene mostrato `renderNullAs`

Da attributo HTML (o da script, per i casi semplici) `render` può essere una stringa con la
[sintassi Mustache](#sintassi-mustache): `[[key]]` viene sostituito con il valore corrispondente della
riga, **con escape HTML** (chiavi annidate ammesse; i valori null diventano `renderNullAs`), `[[& key]]` senza escape;
sono disponibili anche le sezioni condizionali (`[[#key]]…[[/key]]`, `[[^key]]…[[/key]]`) e le icone (`[[@icon:nome]]`):

```javascript
render: '<a href="/users/[[id]]">[[owner.name]]</a>'
render: '[[#email]]<a href="mailto:[[email]]">[[email]]</a>[[/email]][[^email]]—[[/email]]'
```

Le stringhe HTML (anche quelle restituite dalla funzione) vengono inserite tramite la Sanitizer API
(`Element.setHTML`, dove supportata): script, attributi handler di eventi e URL `javascript:` vengono rimossi,
mentre `class`, `id`, `style` e `data-*` sono conservati. Dove la Sanitizer API non è disponibile viene usato
`innerHTML`: i valori dei dati inseriti in una stringa restituita da una funzione `render` vanno quindi trattati
con attenzione (con la sintassi Mustache l'escape di `[[key]]` è automatico).

La stringa Mustache è un ripiego per la configurazione da attributi: la strada principale resta `render` come funzione.

### <a id="colonne-rowspan"></a>`rowspan`

Permette di distribuire un record su più `<tr>`: le colonne con `rowspan` generano una sola cella con l'attributo `rowspan`, nel primo `<tr>` del record, mentre le altre generano una cella per ogni `<tr>`.

```javascript
data: [{ key1: 'aaa', key2: 'bbb', key3: ['riga1', 'riga2', 'riga3'] }],
cols: [
  { key: 'key1', rowspan: row => row.key3.length },
  { key: 'key2', rowspan: row => row.key3.length },
  { key: 'key3' }
]
```

```html
<tr data-jt-idx="0"><td rowspan="3" data-key="key1">aaa</td><td rowspan="3" data-key="key2">bbb</td><td data-key="key3">riga1</td></tr>
<tr data-jt-idx="0"><td data-key="key3">riga2</td></tr>
<tr data-jt-idx="0"><td data-key="key3">riga3</td></tr>
```

Per gli accorgimenti su `subIdx`, ordinamento e ricerca, lato client e server, vedi [Tabelle con `rowspan`](#tabelle-rowspan).

Regole:

- almeno una delle colonne visibili deve essere priva di `rowspan`, altrimenti viene lanciato un errore
- il numero di `<tr>` è il valore più alto restituito dalle colonne del record: tutte le celle con `rowspan` assumono questo valore. I valori non numerici o minori di 1 contano come 1
- nelle colonne senza `rowspan`, un valore array fornisce un elemento per ogni `<tr>` (gli elementi mancanti vengono resi come i valori `null`), mentre un valore non array viene ripetuto su ogni `<tr>`
- nelle colonne senza `rowspan` non sono ammesse le stringhe mustache-like per `render`: viene lanciato un errore, perché non possono selezionare l'elemento corrispondente al `<tr>`. Restano ammesse nelle colonne con `rowspan`, che hanno una sola cella
- con gli array di oggetti le chiavi annidate (`items.name`) non selezionano l'elemento: va usata una funzione `render`, dove `subIdx` indica l'elemento del `<tr>` corrente, ad es. `(row, tr, td, subIdx) => row.items[subIdx].name`
- la configurazione da attributo è sconsigliata: non può contenere funzioni, quindi `rowspan` può essere solo un numero fisso, uguale per tutti i record
- ordinamento, paginazione e conteggi operano sui record, non sui `<tr>`. Le colonne con valore array vengono ordinate in base al primo elemento, mentre la ricerca e gli aggregati del `tfoot` li considerano tutti

### <a id="colonne-tfootrender"></a>`tfootRender`

Con `tfoot: true` ogni colonna produce una cella nel footer, il cui contenuto è dato da
`tfootRender`:

- funzione `(rows, td) => contenuto`, dove `rows` è l'intero set filtrato (oppure i soli record
  della pagina corrente se `updateFooterOnPageChange` è true)
- uno degli aggregati predefiniti (vedi sotto)
- qualsiasi altra stringa: contenuto statico (es. l'etichetta `'Totale'`)
- `null`: cella vuota

Aggregati predefiniti, calcolati sui valori **numerici** della colonna (i valori non numerici
vengono ignorati) e, tranne `@count`, formattati dal tipo di dato della colonna (es. come valuta
per `euro`, con `%` per `perc`):

| Aggregato | Valore |
|---|---|
| `'@avg'` | media aritmetica |
| `'@count'` | numero di valori numerici (formattato con `locale`, senza il tipo di dato) |
| `'@max'` | massimo |
| `'@min'` | minimo |
| `'@sum'` | somma |

Un aggregato non riconosciuto viene segnalato in console e produce una cella vuota. Le celle del
footer ricevono le stesse classi (`cellClass`) delle celle del body.

Se la funzione restituisce un **numero**, questo viene formattato dal tipo di dato della colonna, come gli aggregati (con ripiego su `toLocaleString` con `locale` e `numbersLocaleOpts` se il tipo non ha un `render`). Stringhe, Node, array domBuilder e `null`/`undefined` (cella vuota) restano invariati: per mostrare un valore numerico non formattato basta restituire una stringa. È il modo più semplice per mostrare un totale calcolato fuori dalla tabella (ad es. restituito dal server insieme ai dati):

```javascript
cols: [
  { key: 'descrizione', tfootRender: 'Totale' },
  {
    key: 'importo',
    dataType: 'euro',
    tfootRender: () => totali.importo // 15942.239999999998 → '15.942,24 €'
  },
  {
    key: 'codice',
    tfootRender: () => String(totali.codice) // stringa: nessuna formattazione
  }
]
```

La funzione viene invocata prima che la cella sia inserita nel DOM, quindi `td.closest('json-table')` restituisce `null`: per formattare i valori conviene restituire un numero e lasciare il lavoro al tipo di dato.

Il `tfoot` non è disponibile in modalità server-side (il componente riceve solo la pagina
corrente, gli aggregati sarebbero parziali): se richiesto viene ignorato con un avviso in console.

### <a id="colonne-bool-icone"></a>Icone bool di colonna

Nelle colonne di tipo `bool` (e `boolTrueOnly`, e nei tipi personalizzati derivati con `inheritsFrom`) le proprietà `boolTrueIcon`, `boolFalseIcon` e `boolNullIcon` sostituiscono, per la sola colonna, le icone omonime della tabella. Accettano gli stessi valori delle icone della tabella (vedi la [nota sulle icone](#parametri)), in particolare:

- testo semplice, es. `'B'` / `'C'`
- markup, es. `'<span class="badge">sì</span>'`
- `'@icon:nome classi'`, con il file sprite [`iconFile`](#mustache-icone)

```html
<json-table
  iconfile="/build/icons.svg"
  cols='[
    { "key": "tipo", "title": "B/C", "dataType": "bool", "boolTrueIcon": "B", "boolFalseIcon": "C" },
    { "key": "verificato", "dataType": "bool", "boolTrueIcon": "@icon:seal-check", "boolNullIcon": "@icon:question" }
  ]'
></json-table>
```

```javascript
cols: [
  { key: 'tipo', dataType: 'bool', boolTrueIcon: 'B', boolFalseIcon: 'C' },
  { key: 'pagato', dataType: 'boolTrueOnly', boolTrueIcon: '@icon:currency-eur text-success' }
]
```

- senza valore (o con `null`) resta l'icona della tabella (`boolTrueIcon`/`boolFalseIcon`/`boolNullIcon` dei parametri, di default le icone `check-bold`/`x-bold` di minimo e nessuna icona per i valori nulli)
- `boolNullIcon` si applica ai valori `null`/`undefined` e a quelli non interpretabili come booleani (es. `'abc'`), al posto di `renderNullAs`
- con `boolTrueOnly` viene usata solo `boolTrueIcon`: `false` e i valori nulli restano celle vuote, anche se la colonna definisce `boolFalseIcon` o `boolNullIcon`
- classi e stili non cambiano: le celle mantengono le classi interne del tipo e le classi `boolTrue`/`boolFalse`/`boolNull` di [`classes`](#parametri-classes) in base al valore, quindi anche un testo come `'B'` assume i colori `--jt-bool-true-color`/`--jt-bool-false-color`/`--jt-bool-null-color` (quest'ultimo di default `currentColor`: per mostrare i nulli come i `false` impostare `--jt-bool-null-color: var(--jt-bool-false-color)`)
- ordinamento e ricerca non cambiano (le colonne `bool` sono ordinabili sul valore e non ricercabili)
- con un `render` di colonna che restituisce un contenuto le icone non vengono usate

## <a id="datatypes"></a>DataTypes

[⬆︎ Torna all'indice](#indice)

```javascript
cols: [
  {
    //...
    dataType: ...  
  },
  {
    //...
    type: ... // alias di dataType
  },
  // ...
]
```

Ogni colonna ha un tipo di dato (`dataType`, default `string`) che ne definisce classi, rendering
e valori di ordinamento/ricerca. Per le colonne con `key: 'id'` il default è invece `id`: per usare un altro tipo basta indicarlo esplicitamente (es. `{ key: 'id', dataType: 'string' }`). Tipi predefiniti:

| Tipo | Descrizione | Classi di default  delle celle |
|---|---|---|
| `bool` | icone `boolTrueIcon`/`boolFalseIcon` (accetta anche `1`/`0`, `'true'`/`'false'`); `null` → `boolNullIcon` se impostata, altrimenti `renderNullAs`; ordinabile, non ricercabile. Icone sovrascrivibili per colonna ([Icone bool di colonna](#colonne-bool-icone)) | stili interni delle icone |
| `boolTrueOnly` | come `bool`, ma mostra solo `boolTrueIcon`: le celle con valore `false` o `null` restano vuote | stili interni delle icone |
| `currency` | formato valuta `Intl` con `currency` | `textEnd numeric nowrap` |
| `date` | elemento `<time>`, `datesLocaleOpts`; accetta stringhe ISO, timestamp, `Date` e oggetti data Symfony | `textEnd nowrap` |
| `datetime` | come `date`, con la parte ora (`timesLocaleOpts`): `<time><span class="[nowrap]">data</span> <small>ora</small></time>` | `textEnd nowrap` |
| `email` | andate a capo facoltative attorno alla `@` | – |
| `euro` | come `currency`, EUR forzato | `textEnd numeric nowrap` |
| `euroNoDec` | come `euro`, senza decimali (arrotondato all'unità) | `textEnd numeric nowrap` |
| `id` | id numerico: valore grezzo, allineato a destra, non ricercabile | `textEnd numeric` |
| `num` | numero formattato con `numbersLocaleOpts` | `textEnd numeric nowrap` |
| `perc` | percentuale in scala 0–100, `currPercLocaleOpts` + `%` | `textEnd numeric nowrap` |
| `percDecimal` | percentuale in scala 0–1 (moltiplicata per 100) | `textEnd numeric nowrap` |
| `string` | valore così com'è | – |

I tipi numerici applicano `renderNaNAs` ai valori non numerici e `renderZeroAs` (se impostato)
agli zeri. I valori `null`/`undefined` vengono resi come `renderNullAs`, salvo i tipi che definiscono
`nullContent` (tra i predefiniti, `boolTrueOnly`).

### <a id="datatypes-tipi"></a>Tipi personalizzati

Il parametro `dataTypes` è unito ai tipi predefiniti: una chiave già esistente sovrascrive solo
le proprietà indicate, una chiave nuova può estendere un tipo esistente con `inheritsFrom`.

```javascript
dataTypes: {
  // modifica solo le classi del tipo predefinito `num`
  num: { cellClass: 'text-end fw-bold' },

  // nuovo tipo basato su `num` (stesse classi, ordinamento, ricerca e gestione NaN/zero)
  km: {
    inheritsFrom: 'num',
    render: (value, row, params) => `${value.toLocaleString(params.locale)} km`
  }
}
```

Proprietà di un tipo di dato (tutte facoltative):

```javascript
{
  headerClass,        // string – classi di default del <th>
  cellClass,          // string – classi di default delle celle
  internalCellClass,  // (value, row, params) => string – classi aggiunte sempre alle celle,
                      // indipendentemente da `cellClass` (usato dal tipo `bool` per le icone)
  render,             // (value, row, params) => contenuto – non invocato per i valori null
  nullContent,        // string – contenuto delle celle con valore null, al posto di `renderNullAs`
                      // (usato dal tipo `boolTrueOnly` per lasciarle vuote)
  sortValue,          // (value, row, params) => valore per l'ordinamento
  searchValue,        // (value, row, params) => stringa per la ricerca
  colDefaults,        // Object – default forzati per le colonne di questo tipo
                      // (es. { sortable: false }), comunque sovrascrivibili nella colonna
  inheritsFrom        // string – solo tipi nuovi: tipo predefinito da estendere
}
```

A differenza del `render` di colonna (`(row, tr, td)`), il `render` del tipo di dato riceve per
primo il **valore** della cella, perché il tipo è generico rispetto al campo.

## <a id="ricerca-rapida"></a>Input ricerca rapida

[⬆︎ Torna all'indice](#indice)

L'input di ricerca (`search: true`) filtra le righe dopo `searchDebounce` ms dall'ultimo tasto:
ogni parola del termine (separatore: spazi) deve essere contenuta nel testo di ricerca della riga,
composto dai valori delle colonne `searchable` (`searchValue` di colonna, poi del tipo di dato,
poi il valore grezzo), senza distinzione tra maiuscole e minuscole. La ricerca riporta alla prima
pagina; `setSearch(term)` la imposta via script.

## <a id="filterform"></a>Form di filtro collegato (`filterForm`)

[⬆︎ Torna all'indice](#indice)

Il parametro `filterForm` collega alla tabella un form costruito liberamente nella pagina: al submit il form non viene inviato, i suoi valori vengono aggiunti alla query string di `jsonUrl`, il server restituisce un nuovo JSON già filtrato e la tabella viene ridisegnata.

I campi del form sono indipendenti dalle colonne della tabella: possono filtrare su qualsiasi dato che il server sappia gestire (date, stati, categorie, intervalli di importo…). La tabella non interpreta i valori, si limita a inoltrarli: il filtro vero e proprio avviene **sempre lato server** (vedi [Lato server](#filterform-server)).

### <a id="filterform-utilizzo"></a>Utilizzo

Il valore è l'`id` del form; con `init()` si può passare anche l'elemento stesso. Il form può trovarsi in qualsiasi punto della pagina, anche dopo la tabella.

```html
<form id="jt-filter" method="post" data-disable-submit="false" data-no-was-validated class="d-print-none">
  <fieldset class="fset">
    <legend>Filtri</legend>

    <div class="grid grid-5">
      
      <!-- campi ricerca -->

    </div>

    <div class="flex justify-content-space-between mbs">
      <button id="submitButton" type="submit" class="btn btn-primary">Avvia ricerca</button>
      <button type="reset" class="btn btn-secondary btn-hollow">Reset</button>
    </div>

  </fieldset>
</form>

<json-table
  jsonurl="/clienti-json"
  serverside="true"
  filterform="jt-filter"
  cols='[...]'
></json-table>
```

```javascript
jtable.init({
  jsonUrl: '/clienti-json',
  serverSide: true,
  filterForm: 'jt-filter', // oppure document.getElementById('jt-filter')
  cols: [...]
});
```

Funziona sia in modalità server-side sia in modalità client-side (vedi [Modalità client-side](#filterform-client)). Richiede `jsonUrl`: con `data` inline il parametro viene ignorato con un avviso in console. Se `jsonUrl` non è impostato viene usato l'URL indicato nell'attributo `action` del form (risolto in URL assoluto); se mancano entrambi viene segnalato un errore in console.

### <a id="filterform-invio"></a>Cosa viene inviato

A ogni richiesta (compresa la prima) i valori del form vengono letti con `FormData` e aggiunti alla query string di `jsonUrl`:

- i campi con valore vuoto (select senza scelta, input vuoti) non vengono inviati: per il server un parametro assente significa "nessun filtro";
- i campi con lo stesso nome (checkbox, `<select multiple>`) vengono inviati come parametri ripetuti; per riceverli come array in PHP il nome deve terminare con `[]` (es. `zone[]`);
- i campi `file` vengono ignorati;
- al submit viene incluso anche il pulsante che ha inviato il form, se ha un attributo `name` (es. `<button name="azione" value="esporta">`);
- un campo del form con lo stesso nome di un parametro già presente in `jsonUrl` lo sostituisce;
- la richiesta è sempre in GET, indipendentemente da `method` e `action` del form, che vengono ignorati.

In modalità server-side vengono aggiunti anche i parametri di paginazione, ordinamento e ricerca (`serverParams`), che **prevalgono** sui campi del form con lo stesso nome: in questo caso viene segnalato un avviso in console. I campi del form non devono quindi usare i nomi di `serverParams` (con i default: `page`, `start`, `perPage`, `sort`, `dir`, `search`, `searchFields`).

Esempio, con il form sopra compilato e la tabella ordinata per nome:

```
GET /clienti-json?stato=attivo&dal=2025-01-01&zone[]=nord&zone[]=sud&page=1&start=0&perPage=25&sort=nome&dir=asc
```

### <a id="filterform-comportamento"></a>Comportamento

**Primo caricamento.** La prima richiesta contiene già i valori presenti nel form: filtri precompilati dal server (es. un template Twig con valori di default) o ripristinati dal browser vengono applicati da subito.

**Submit.** L'invio del form viene bloccato (`preventDefault`) e la tabella:

- richiede di nuovo i dati con i nuovi valori;
- torna alla prima pagina;
- **azzera la ricerca** dell'input interno alla tabella, per evitare che un termine rimasto attivo dalla ricerca precedente restringa i nuovi risultati senza che sia evidente;
- **mantiene l'ordinamento** corrente;
- ridisegna corpo, footer, paginazione e testo informativo, senza ricostruire la struttura. Durante l'attesa il contenitore ha `aria-busy="true"`; in modalità server-side viene mostrato anche l'[overlay di caricamento](#parametri-loader).

La validazione nativa del form resta attiva: con campi non validi (`required`, `min`, `pattern`…) l'evento `submit` non viene emesso e la tabella non cambia.

**Listener di submit della pagina.** L'invio viene bloccato subito (`preventDefault()` sincrono), ma i valori vengono letti in un task successivo (`setTimeout`), dopo tutti i listener di `submit`: anche quelli che la pagina registra dopo la tabella per sistemare i campi al momento dell'invio (autocomplete, campi nascosti valorizzati al submit…) vengono quindi eseguiti prima della lettura. Il pulsante che ha inviato il form viene comunque incluso. Non serve quindi preoccuparsi dell'ordine di registrazione dei listener; i listener della pagina non devono però rimandare a loro volta la modifica dei campi (ad es. dopo un `await`), perché la lettura avverrebbe prima.

**Reset.** Un `<button type="reset">` (o `form.reset()`) riporta i campi ai valori iniziali e aggiorna la tabella allo stesso modo del submit. Con [`stateSave`](#statesave) attivo cancella anche lo stato salvato, compresi i dati extra della pagina.

**Richieste sovrapposte.** Se si invia il form più volte prima che arrivi la risposta, viene mostrata solo l'ultima.

**Evento.** Al termine viene emesso `jt:update` con `reason: 'filter'`:

```javascript
jtable.addEventListener('jt:update', e => {
  if (e.detail.reason === 'filter') {
    contatore.textContent = e.detail.jsonTable.state.filteredRec;
  }
});
```

**`reload()` e `destroy()`.** `reload()` ricollega il form (anche con un `filterForm` diverso passato negli `overrides`) e ne rilegge i valori; `destroy()` lo scollega.

### <a id="filterform-refresh"></a>`refresh()`

Il metodo `refresh()` richiede di nuovo i dati con lo stato corrente (pagina, ordinamento, ricerca e valori **già applicati** del form) e ridisegna la tabella senza ricostruirla. È utile per aggiornare i dati dopo una modifica sul server o a intervalli regolari, ed emette `jt:update` con `reason: 'refresh'`. Le modifiche al form non ancora inviate non vengono considerate.

```javascript
await jtable.refresh();
```

### <a id="filterform-client"></a>Modalità client-side

Senza `serverSide` il form funziona allo stesso modo: a ogni submit viene richiesto l'intero insieme di dati filtrato (la query string contiene solo `jsonUrl` più i campi del form), mentre ricerca, ordinamento e paginazione restano locali. È la scelta adatta quando i record filtrati sono pochi; per insiemi grandi conviene la modalità server-side.

### <a id="filterform-server"></a>Lato server

L'endpoint riceve i campi del form come normali parametri GET, accanto a quelli della tabella. Le indicazioni per Symfony + Doctrine (lettura tipizzata dei valori, campi vuoti, array, effetto su `totRec`, sicurezza) sono nel capitolo [Filtri esterni alla tabella](#filtri-esterni-alla-tabella-filterform) del backend Symfony.

In sintesi:

- un parametro assente significa "nessun filtro" (i campi vuoti non vengono inviati);
- leggere i valori con i metodi tipizzati e validarli; i valori usati come nomi di campo o di colonna vanno tradotti con una whitelist;
- applicare i filtri **dopo** il conteggio di `totRec` se il "totale generale" non deve risentirne, prima di quello di `filteredRec` in ogni caso;
- in modalità client-side l'endpoint applica solo i filtri del form e restituisce tutte le righe, senza paginazione.

## <a id="statesave"></a>Persistenza dello stato (`stateSave`)

[⬆︎ Torna all'indice](#indice)

Con `stateSave` attivo (è il default) la tabella salva il proprio stato a ogni aggiornamento e lo ripristina al caricamento successivo della pagina: tornando all'elenco, ad esempio dopo aver aperto la scheda di un record, si ritrovano la stessa pagina, lo stesso ordinamento, la stessa ricerca e gli stessi filtri. È l'equivalente di `stateSave` di jQuery DataTables (vedi la [nota di migrazione](#statesave-migrazione)).

```html
<json-table id="elenco-clienti" jsonurl="/clienti/json" serverside="true" filterform="filtri-clienti"
  statereferrers="/clienti/scheda" cols='[...]'></json-table>
```

```javascript
// attivazione o disattivazione per tutto il progetto
JsonTable.setDefaults({ stateSave: !isSuperAdmin });
```

Il ripristino avviene **prima della prima richiesta**, quindi in modalità server-side (anche con `jqDatatableMode`) non viene inviata una richiesta in più: la prima contiene già pagina, ordinamento, ricerca e valori del form salvati. Lo stato ripristinato ha la precedenza su `initialSort`, che resta il valore usato in sua assenza; un ordinamento rimosso dall'utente (nessun criterio) resta rimosso.

Ogni accesso allo storage è protetto: se lo storage non è disponibile o lancia un'eccezione (navigazione privata, quota esaurita, cookie bloccati) la tabella funziona normalmente senza persistenza (con un avviso se `debug` è attivo).

### <a id="statesave-chiave"></a>Chiave e storage

| Parametro | Default | Descrizione |
|---|---|---|
| `stateSave` | `true` | Attiva la persistenza |
| `stateStorage` | `'session'` | `'session'` (`sessionStorage`: lo stato dura quanto la scheda del browser) o `'local'` (`localStorage`: lo stato sopravvive alla chiusura del browser, conviene impostare `stateMaxAge`) |
| `statePageStorage` | `'session'` | Solo con `stateStorage: 'local'`: dove salvare la pagina corrente, `'session'` (solo in `sessionStorage`) o `'local'` (anche in `localStorage`). Vedi sotto |
| `stateKey` | `null` | Chiave nello storage. Con `null` viene usata `json-table:<pathname>:<id>`, dove `id` è l'id dell'elemento `<json-table>` (o, in sua assenza, `tableId`, o l'id generato) |
| `stateMaxAge` | `0` | Durata dopo la quale lo stato salvato viene scartato, in secondi o come stringa (vedi sotto); `0` = nessuna scadenza |

Senza `id`, `tableId` e `stateKey` all'elemento viene assegnato un id `json-table-<n>`, dove `n` è la sua posizione tra i `<json-table>` della pagina (da 1; con un suffisso se l'id è già usato). Non è casuale, così resta lo stesso a ogni caricamento e lo stato salvato viene ritrovato. Se le tabelle della pagina cambiano numero o ordine, lo stato può finire a una tabella diversa, dove di norma viene scartato perché le colonne non corrispondono. Con `sessionStorage` (default) è un caso raro, limitato in pratica alla fase di sviluppo; con `stateStorage: 'local'` conviene invece indicare un `id` esplicito. Il pathname nella chiave predefinita evita collisioni tra pagine diverse che usano lo stesso id; per condividere lo stato tra URL diversi indicare una `stateKey` esplicita.

**Pagina corrente con `localStorage` (`statePageStorage`).** Tornando su un elenco a distanza di giorni ha senso ritrovare ricerca, ordinamento e filtri, meno la pagina visualizzata allora. Per questo, con `stateStorage: 'local'` e `statePageStorage: 'session'` (default), lo stato viene salvato in due copie con la stessa chiave:

- in `sessionStorage` lo stato completo, pagina compresa;
- in `localStorage` lo stato con pagina 1.

Al caricamento viene letta prima la copia di `sessionStorage` (il caso tipico: ritorno all'elenco dalla scheda di un record, nella stessa scheda del browser), e solo se assente o non valida quella di `localStorage`. Le due copie vengono verificate separatamente (colonne, versione, `stateMaxAge`); `stateReferrers`, `clearState()` e il reset del form agiscono su entrambe, mentre `jt:statesave` viene emesso una sola volta. Con `statePageStorage: 'local'` la pagina viene salvata anche in `localStorage` e `sessionStorage` non viene usato. Con `stateStorage: 'session'` il parametro è ignorato.

```html
<json-table id="clienti" statestorage="local" statemaxage="30d" …></json-table>                          <!-- pagina solo nella sessione -->
<json-table id="clienti" statestorage="local" statepagestorage="local" statemaxage="30d" …></json-table> <!-- pagina anche in localStorage -->
```

### <a id="statesave-scadenza"></a>Scadenza dello stato (`stateMaxAge`)

`stateMaxAge` accetta un numero di secondi oppure una stringa formata da uno o più gruppi `<numero><unità>`, eventualmente separati da spazi:

| Unità | Significato | Esempi |
|---|---|---|
| `s`, `sec` | secondi | `'90s'` |
| `m`, `min` | minuti | `'30m'`, `'30min'` |
| `h`, `ore` | ore | `'12h'`, `'1,5h'` |
| `d`, `g`, `gg` | giorni | `'3d'`, `'3gg'` |
| `w`, `sett` | settimane | `'2w'`, `'2sett'` |

Le unità si possono combinare (`'1d 12h'`), maiuscole e minuscole sono equivalenti e i decimali sono ammessi, anche con la virgola. Una stringa senza unità vale come secondi (`'3600'`). Mesi e anni non sono previsti, perché non hanno una durata fissa (usare ad es. `'30d'` o `'52w'`). Un valore non valido viene ignorato (lo stato non scade) con un avviso in console.

La scadenza vale con entrambi gli storage, ma è utile soprattutto con `localStorage`, dove lo stato sopravvive alla chiusura del browser:

```js
JsonTable.setDefaults({ stateStorage: 'local', stateMaxAge: '3gg' });
```

```html
<json-table id="clienti" statestorage="local" statemaxage="12h" …></json-table>
```

### <a id="statesave-referrers"></a>Pagina di provenienza (`stateReferrers`)

Con `stateReferrers: null` (default) lo stato viene ripristinato qualunque sia la pagina di provenienza. Indicando una o più pagine, lo stato viene ripristinato solo arrivando da una di queste, e **cancellato** in tutti gli altri casi: così si ritrova lo stato tornando dalla scheda di un record, ma non arrivando all'elenco dal menu.

Ogni voce può essere:

- una **stringa**: prefisso del path del referrer. `'/clienti/scheda'` ammette `/clienti/scheda`, `/clienti/scheda/12` e `/clienti/scheda?id=12`;
- una **`RegExp`** (solo da `init()`): verificata su path + query string del referrer, utile quando l'id è in mezzo al path (`/^\/clienti\/\d+\/scheda/`);
- una **funzione** (solo da `init()`): riceve l'oggetto `URL` del referrer e restituisce `true` se la pagina è ammessa.

```html
<json-table id="clienti" statereferrers="/clienti/scheda, /clienti/modifica" ...></json-table>
<json-table id="clienti" statereferrers='["/clienti/scheda"]' ...></json-table>
```

```javascript
el.init({ stateReferrers: ['/clienti/scheda', /^\/clienti\/\d+\/allegati/, url => url.searchParams.has('cliente')] });
```

Il referrer deve avere la stessa origine della pagina. Lo stato viene comunque ripristinato:

- quando il referrer è vuoto (pagina aperta da un segnalibro o con `rel="noreferrer"`), come in auto-datatables-bs5;
- quando la pagina viene ricaricata o raggiunta con i pulsanti avanti/indietro del browser: in questi casi `document.referrer` è quello originale della voce di cronologia, non la pagina appena lasciata, e il controllo non sarebbe affidabile.

### <a id="statesave-contenuto"></a>Cosa viene salvato e ripristinato

Lo stato viene salvato dopo il primo rendering e dopo ogni aggiornamento (cambio pagina, ordinamento, ricerca, submit/reset del form, `refresh()`), in questo formato:

```javascript
{
  v: 1,                             // versione del formato
  sig: 'id,ragione_sociale,citta',  // firma delle colonne
  savedAt: 1763380000000,           // timestamp del salvataggio
  page: 3,
  perPage: 25,
  sort: [{ key: 'citta', dir: 'asc' }],
  search: 'mar',
  filters: [['anno', '2025'], ['stato[]', '1'], ['stato[]', '2']], // null senza filterForm
  extra: null                       // dati della pagina, vedi sotto
}
```

- **Colonne**: uno stato salvato con colonne diverse (aggiunte, rimosse, riordinate, anche per una `condition`) o con una versione del formato diversa viene scartato. I criteri di ordinamento sono salvati per chiave; quelli su colonne non più ordinabili vengono ignorati.
- **Pagina**: se `perPage` è cambiato dal salvataggio, la pagina viene ricalcolata in modo che resti visibile lo stesso primo record. In modalità server-side, se la pagina salvata non esiste più (i dati si sono ridotti), viene richiesta l'ultima pagina disponibile: solo in questo caso le richieste sono due.
- **Ricerca**: il termine viene ripristinato anche nell'input di ricerca.
- **Form di filtro**: vengono salvati i valori **applicati** (quelli dell'ultimo submit), non quelli digitati senza inviare il form. Al ripristino il form viene ripopolato prima della prima richiesta: i campi con lo stesso nome (checkbox, `select multiple`, campi ripetuti) sono gestiti, e un campo assente dallo stato viene svuotato (i campi vuoti non vengono salvati). Campi disabilitati, file e pulsanti non vengono toccati; una `select` singola il cui valore salvato non è tra le opzioni resta invariata. Non vengono emessi eventi `input`/`change`.
- **`reload()`** non ripristina lo stato: azzera ricerca, ordinamento e pagina come di consueto e salva il nuovo stato.

### <a id="statesave-extra"></a>Dati extra della pagina

I dati che il form non contiene (ad esempio il testo visibile di un autocomplete, il cui id è in un campo nascosto) si salvano e ripristinano con due eventi, emessi sull'elemento con `bubbles: true` e annullabili:

| Evento | Quando | `event.detail` | `preventDefault()` |
|---|---|---|---|
| `jt:statesave` | prima di ogni salvataggio | `{ jsonTable, state }` | il salvataggio viene saltato |
| `jt:stateload` | quando c'è uno stato da ripristinare, dopo il ripopolamento del form e prima della prima richiesta | `{ jsonTable, state }` | lo stato viene scartato e cancellato, il form torna ai valori precedenti |

In `jt:statesave` si imposta `event.detail.state.extra` (qualunque valore serializzabile in JSON); se non viene modificato resta quello precedente. In `jt:stateload` lo si legge: le modifiche fatte al form dentro l'handler (che deve essere sincrono) vengono incluse nella prima richiesta.

```javascript
const jtable = document.getElementById('elenco-clienti');

jtable.addEventListener('jt:statesave', e => {
  e.detail.state.extra = { clienteLabel: document.getElementById('cliente-ac').value };
});

jtable.addEventListener('jt:stateload', e => {
  document.getElementById('cliente-ac').value = e.detail.state.extra?.clienteLabel ?? '';
});
```

`jt:stateload` viene emesso nel microtask successivo a `init()`, quindi un listener registrato subito dopo `init()` lo riceve comunque; per gestire tutte le tabelle di un progetto si può anche ascoltare su `document`.

#### <a id="statesave-extra-autocomplete"></a>Esempio completo: autocomplete in un form di filtro

Caso tipico: un [form di filtro](#filterform) con un autocomplete per scegliere un cliente. L'autocomplete è composto da due campi:

- un input di testo visibile, in cui l'utente digita e che mostra la scelta (es. "Rossi S.r.l.");
- un campo nascosto con l'id del cliente scelto, scritto dallo script dell'autocomplete alla selezione.

Al server serve solo l'id, quindi solo il campo nascosto ha `name`. Lo stato salvato contiene già l'id (in `filters`), ma non il testo visibile: senza `extra`, al ritorno sulla pagina la tabella risulterebbe filtrata sul cliente ma l'input sarebbe vuoto.

Si potrebbe dare un `name` anche all'input visibile, così da farlo finire in `filters` e ripopolare automaticamente. Funziona, ma tutti i campi con `name` vengono aggiunti alla query string di ogni richiesta (vedi [Cosa viene inviato](#filterform-invio)), quindi il server riceverebbe sempre anche il testo, che non gli serve e che potrebbe entrare in conflitto con parametri omonimi. Con `extra` il testo resta solo nello stato salvato.

```html
<form id="jt-filter" class="d-print-none">
  <fieldset class="fset">
    <legend>Filtri</legend>

    <div class="grid grid-3">
      <div class="form-group">
        <label class="form-label" for="cliente-ac">Cliente</label>
        <!-- testo visibile: niente name, non viene inviato al server -->
        <input type="text" id="cliente-ac" class="form-control" autocomplete="off">
        <!-- valore effettivo del filtro, scritto dall'autocomplete alla selezione -->
        <input type="hidden" id="cliente-id" name="cliente_id">
      </div>

      <div class="form-group">
        <label class="form-label" for="anno">Anno</label>
        <select id="anno" name="anno" class="form-select">
          <option value="">Tutti</option>
          <option>2026</option>
          <option>2025</option>
        </select>
      </div>
    </div>

    <div class="flex justify-content-space-between mbs">
      <button type="submit" class="btn btn-primary">Avvia ricerca</button>
      <button type="reset" class="btn btn-secondary btn-hollow">Reset</button>
    </div>
  </fieldset>
</form>

<json-table
  id="elenco-ordini"
  jsonurl="/ordini-json"
  serverside="true"
  filterform="jt-filter"
  cols='[...]'
></json-table>
```

```javascript
const jtable = document.getElementById('elenco-ordini');
const clienteAc = document.getElementById('cliente-ac');
const clienteId = document.getElementById('cliente-id');

// prima di ogni salvataggio: il testo visibile va in `extra`
jtable.addEventListener('jt:statesave', e => {
  e.detail.state.extra = { clienteLabel: clienteAc.value };
});

// al ripristino: il form (compreso `cliente_id`) è già stato ripopolato da json-table,
// resta da riscrivere il testo visibile. L'handler deve essere sincrono
jtable.addEventListener('jt:stateload', e => {
  clienteAc.value = e.detail.state.extra?.clienteLabel ?? '';
});

// se l'utente cancella il testo, va svuotato anche l'id: altrimenti il filtro resterebbe attivo
clienteAc.addEventListener('input', () => {
  if (clienteAc.value.trim() === '') {
    clienteId.value = '';
  }
});
```

Note:

- `stateSave` è attivo di default, ma la chiave dello stato si basa sull'`id` dell'elemento (vedi [Chiave e storage](#statesave-chiave)): conviene sempre assegnarne uno stabile.
- Lo stato viene salvato dopo ogni aggiornamento della tabella, quindi `extra` riflette il testo presente al momento dell'ultimo submit, di un cambio pagina o di un ordinamento. Se il testo cambia senza che la tabella si aggiorni e lo si vuole salvare subito, chiamare `jtable.saveState()`.
- Il reset del form svuota anche l'input visibile (il reset agisce su tutti i campi, con o senza `name`) e cancella lo stato salvato, `extra` compreso.
- I campi hidden valorizzati da JS, invece, **non tornano vuoti da soli**: per un `<input type="hidden">` la proprietà `value` riscrive anche l'attributo `value` (il valore iniziale), quindi il reset li riporta all'ultimo valore assegnato e il filtro resterebbe attivo. L'autocomplete di minimo (`@massimo-cassandro/minimo/autocomplete`) li azzera da sé al reset del form (insieme alle select e ai badge), prima che json-table rilegga il form; con script propri occorre farlo in un listener `reset` sincrono.
- Con più autocomplete nello stesso form basta usare un oggetto con più proprietà in `extra`, es. `{ clienteLabel, agenteLabel }`.

### <a id="statesave-reset"></a>Azzerare lo stato

| Metodo | Descrizione |
|---|---|
| `clearState()` | Cancella lo stato salvato (entrambe le copie con `statePageStorage: 'session'`), compresi i dati extra. La tabella non cambia e al prossimo aggiornamento viene salvato un nuovo stato; per tornare anche alla situazione iniziale chiamare poi `reload()` |
| `saveState()` | Salva subito lo stato corrente (emette `jt:statesave`), ad es. dopo una modifica dei dati extra |
| `getSavedState()` | Restituisce lo stato salvato (formato sopra) oppure `null`; con `statePageStorage: 'session'` la copia che verrebbe ripristinata (vedi [Chiave e storage](#statesave-chiave)) |

Il reset del [form di filtro](#filterform) cancella lo stato salvato prima di aggiornare la tabella.

```javascript
jtable.clearState();
await jtable.reload(); // pagina 1, initialSort, ricerca vuota
```

## <a id="ricerca-ordinamento"></a>Ricerca e ordinamento

[⬆︎ Torna all'indice](#indice)

### <a id="ricerca-esempi"></a>Esempi rapidi

Di default tutte le colonne sono ricercabili e ordinabili (salvo i tipi di dato che lo escludono, vedi [DataTypes](#datatypes)). Negli esempi seguenti la colonna `azioni` è esclusa da ricerca e ordinamento, la tabella parte ordinata per `cognome` e la ricerca considera anche campi del JSON che non sono colonne della tabella (`searchFields`).

Dati di esempio (una riga):

```json
{ "id": 12, "cognome": "Rossi", "nome": "Mario", "note": "cliente storico", "comune": { "nome": "Bologna" }, "tags": ["vip", "newsletter"] }
```

#### Client-side, da script

```javascript
jtable.init({
  jsonUrl: '/api/clienti.json',
  initialSort: { cognome: 'asc' },
  // campi su cui cercare oltre alle colonne: percorsi del JSON e funzioni
  searchFields: [
    'note',
    'comune.nome',                         // valore annidato
    'tags',                                // array: viene considerato ogni elemento
    row => `${row.nome} ${row.cognome}`    // valore calcolato (solo da script)
  ],
  cols: [
    { key: 'cognome', title: 'Cognome' },
    { key: 'nome', title: 'Nome' },
    { key: 'azioni', title: '', searchable: false, sortable: false, render: row => `<a href="/clienti/${row.id}">Modifica</a>` }
  ]
});
```

#### Client-side, da HTML

```html
<json-table
  jsonurl="/api/clienti.json"
  initialsort='{ "cognome": "asc" }'
  searchfields="note, comune.nome, tags"
  cols='[
    { "key": "cognome", "title": "Cognome" },
    { "key": "nome", "title": "Nome" },
    { "key": "azioni", "title": "", "searchable": false, "sortable": false, "render": "<a href=\"/clienti/[[id]]\">Modifica</a>" }
  ]'
></json-table>
```

`searchfields` accetta anche un array JSON (`searchfields='["note", "comune.nome", "tags"]'`); le funzioni sono disponibili solo da script.

#### Server-side, da script

```javascript
jtable.init({
  jsonUrl: '/api/clienti',
  serverSide: true,
  initialSort: { cognome: 'asc' },
  // nomi dei campi inviati al server (le tabelle devono essere in join nella query);
  // `clienti.nome` è necessario perché `comuni.nome` farebbe scartare la key `nome` della colonna
  searchFields: ['clienti.nome', 'clienti.note', 'comuni.nome'],
  cols: [
    { key: 'cognome', title: 'Cognome', sortKeys: ['clienti.cognome', 'clienti.nome'] },
    { key: 'nome', title: 'Nome' },
    { key: 'azioni', title: '', searchable: false, sortable: false, render: row => `<a href="/clienti/${row.id}">Modifica</a>` }
  ]
});
// cercando "rossi":
// GET /api/clienti?page=1&start=0&perPage=25&sort=clienti.cognome,clienti.nome&dir=asc,asc&search=rossi&searchFields=cognome,clienti.nome,clienti.note,comuni.nome
```

#### Server-side, da HTML

```html
<json-table
  jsonurl="/api/clienti"
  serverside
  initialsort='{ "cognome": "asc" }'
  searchfields="clienti.nome, clienti.note, comuni.nome"
  cols='[
    { "key": "cognome", "title": "Cognome", "sortKeys": ["clienti.cognome", "clienti.nome"] },
    { "key": "nome", "title": "Nome" },
    { "key": "azioni", "title": "", "searchable": false, "sortable": false, "render": "<a href=\"/clienti/[[id]]\">Modifica</a>" }
  ]'
></json-table>
```

In server-side il server riceve solo i nomi dei campi: è suo compito cercare sul termine e ordinare (vedi [Server-side](#ricerca-server) e [Backend Symfony](#backend-symfony)). Le funzioni in `searchFields` vengono ignorate con un avviso, e un nome semplice viene scartato se è presente anche nella forma `tabella.nome` (vedi [`searchFields`](#searchfields)).

### <a id="ordinamento"></a>Ordinamento: pulsanti e `initialSort`

Ogni colonna con `sortable: true` (default) ha un pulsante nel
`<th>` che cicla tra nessun ordinamento → ascendente → discendente → nessuno; l'attributo
`aria-sort` del `<th>` e l'icona riflettono lo stato, `title`/`aria-label` del pulsante
descrivono l'azione del click successivo (`labels.sortAsc/sortDesc/sortNone`). Il click ordina
per la sola colonna cliccata, sostituendo gli eventuali criteri multipli di `initialSort`; il cambio
di ordinamento riporta alla prima pagina.

`initialSort` applica al caricamento uno o più criteri, in ordine di priorità: il secondo decide
solo tra le righe uguali per il primo, e così via.

```javascript
initialSort: { city: 'asc', name: 'desc' }
```

```html
<json-table initialSort='{ "city": "asc", "name": "desc" }' …></json-table>
```

Ogni colonna deve esistere ed essere ordinabile: i criteri non validi vengono ignorati con un
errore in console. La priorità segue l'ordine delle chiavi nell'oggetto, con un'eccezione propria di
JavaScript: le chiavi di tipo intero (es. `'2024'`) vengono sempre enumerate per prime, in ordine
numerico. Tutte le colonne dei criteri attivi ricevono l'attributo `data-jt-sort` (`asc`/`desc`),
usato dal CSS per evidenziarle, e l'icona della propria direzione; `aria-sort` compare invece solo sulla
colonna del primo criterio, perché le specifiche ARIA lo prevedono su una sola intestazione per volta.
Il click su una colonna parte dalla direzione del suo criterio, anche se non è il principale. `setSort(key, dir)` imposta via script l'ordinamento per una sola colonna.

### <a id="ricerca-parametri"></a>Parametri per modalità

I parametri da usare dipendono dalla modalità: in client-side il componente elabora tutti i dati in locale, in server-side riceve solo la pagina corrente e ricerca e ordinamento spettano al server.

| Parametro | Livello | Client-side | Server-side |
|---|---|---|---|
| `searchable` | colonna | sì | sì |
| `sortable` | colonna | sì | sì |
| `searchValue` | colonna | sì | ignorato, con avviso |
| `sortValue` | colonna | sì | ignorato, con avviso |
| `searchFields` | tabella | sì (percorsi del JSON e funzioni) | sì (nomi di campo; funzioni ignorate con avviso) |
| `searchKeys` | colonna | ignorato, con avviso | sì |
| `sortKeys` | colonna | ignorato, con avviso | sì |

La [modalità jQuery DataTables](#server-side-datatables) è pensata per la compatibilità con gli endpoint esistenti: `searchKeys` e `sortKeys` non sono disponibili e vengono ignorati con un avviso, mentre i campi di `searchFields` vengono inviati come colonne aggiuntive di `columns[i]` (vedi [`searchFields` con `jqDatatableMode`](#searchfields-jq)).

### <a id="ricerca-client"></a>Client-side

#### Ricerca

Ogni parola del termine di ricerca, senza distinzione tra maiuscole e minuscole, deve comparire nel testo di ricerca della riga. Il testo è composto dai valori delle colonne con `searchable: true`, scelti in quest'ordine:

1. `searchValue` della colonna (valore o funzione `row => valore`)
2. `searchValue` del tipo di dato
3. valore della cella (il risultato di `parse`, se definito, altrimenti il valore grezzo)

Al testo vengono poi aggiunti i valori di [`searchFields`](#searchfields-client).

Una colonna con `condition: false` viene eliminata e non partecipa alla ricerca: se serve, il suo campo va indicato in `searchFields`.

##### <a id="searchfields-client"></a>`searchFields`

Aggiunge alla ricerca campi del JSON che non sono colonne della tabella (o che lo sono, ma con `searchable: false`). Ogni voce può essere:

- un **percorso** nel JSON della riga: il punto indica un valore annidato, come in `key` (`'comune.nome'`)
- una **funzione** `row => valore`, che può restituire una stringa, un numero o un array di valori (solo da script o da `JsonTable.setDefaults()`)

```javascript
searchFields: [
  'codiceInterno',
  'comune.nome',
  'tags',                                  // ['vip', 'newsletter'] → entrambi i valori
  row => row.contatti.map(c => c.email)    // valori dentro un array di oggetti
]
```

```html
<json-table searchfields="codiceInterno, comune.nome, tags" …></json-table>
```

Accorgimenti:

- vengono usati i **valori grezzi** del JSON, senza la formattazione del tipo di dato: una data `2026-11-17` si trova cercando `2026-11`, non `17/11`. Se serve il valore formattato, usare una funzione
- i valori array vengono appiattiti; `null`, stringhe vuote e oggetti vengono scartati (per un oggetto va indicato il percorso fino al valore, es. `comune.nome`, non `comune`)
- un percorso non attraversa gli array: per `contatti.email`, con `contatti` array di oggetti, va usata una funzione come nell'esempio
- da attributo HTML il valore può essere un array JSON o una stringa con i campi separati da virgola
- un valore che non è un array (o una stringa) viene ignorato con un avviso in console, come ogni voce che non sia una stringa non vuota o una funzione

In alternativa, per un campo legato a una sola colonna si può usare il `searchValue` della colonna, ricordando che sostituisce il valore di ricerca della colonna stessa:

```javascript
{ key: 'nome', searchValue: row => `${row.nome} ${row.codiceInterno}` }
```

#### Ordinamento

Il valore di confronto di una colonna con `sortable: true` viene scelto in quest'ordine:

1. `sortValue` della colonna (valore o funzione `row => valore`)
2. `sortValue` del tipo di dato
3. valore della cella (il risultato di `parse`, se definito, altrimenti il valore grezzo)

I valori vuoti (`null`, `''`, `NaN`) vanno sempre in coda, i numeri vengono confrontati numericamente e il resto con `localeCompare` (`locale`, collazione numerica, insensibile a maiuscole e accenti). L'ordinamento è stabile. La funzione può contenere una condizione, perché viene eseguita su tutte le righe:

```javascript
{
  key: 'nominativo',
  sortValue: row => row.personaGiuridica ? row.denominazioneSociale : row.cognome
}
```

### <a id="ricerca-server"></a>Server-side

Il server riceve solo i nomi dei campi, non i valori calcolati dal client.

#### Ricerca

A ogni ricerca vengono inviati il termine e l'elenco dei campi:

```
GET /api/clienti?…&search=rossi&searchFields=codice,citta
```

L'elenco contiene la `key` delle colonne con `searchable: true` e i campi indicati con i parametri descritti di seguito. Il nome del parametro di query si cambia con `serverParams.searchFields`, e `null` lo omette.

##### <a id="searchfields"></a>`searchFields`

È il modo preferibile per indicare i campi di ricerca: si definisce una sola volta per la tabella e aggiunge i campi indicati a quelli delle colonne ricercabili, anche se non sono visualizzati. Sono ammessi i nomi nella forma `tabella.campo`, ma le tabelle devono essere già in join nella query del server.

```javascript
jtable.init({
  serverSide: true,
  searchFields: ['clienti.denominazione_sociale', 'clienti.nome', 'clienti.cognome', 'comuni.nome'],
  cols: [
    { key: 'nominativo', title: 'Nome / Denominazione sociale', searchable: false },
    { key: 'codice' }
  ]
});
```

```
?search=rossi&searchFields=codice,clienti.denominazione_sociale,clienti.nome,clienti.cognome,comuni.nome
```

Da attributo HTML il valore può essere un array JSON o una stringa con i campi separati da virgola (`searchfields="clienti.nome, comuni.nome"`). Le funzioni, ammesse in client-side, qui vengono ignorate con un avviso, come ogni voce che non sia una stringa non vuota; un valore che non è un array (o una stringa) viene ignorato del tutto.

**Campi già presenti in `cols`.** Ogni campo viene inviato una sola volta:

| Colonne ricercabili | `searchFields` | Campi inviati | Regola |
|---|---|---|---|
| `cognome` | `['cognome']` | `cognome` | I duplicati vengono eliminati |
| `cognome` | `['clienti.cognome']` | `clienti.cognome` | Prevale il nome con la tabella |
| `nome` | `['clienti.nome', 'comuni.nome']` | `clienti.nome,comuni.nome` | Prevalgono tutti i nomi con la tabella |
| `nome` | `['comuni.nome']` | `comuni.nome` | Va indicato anche `clienti.nome`, se serve |
| nessuna (`cognome` con `searchable: false`) | `['cognome']` | `cognome` | `searchFields` vale anche per le colonne non ricercabili |

Nell'ultimo esempio `searchable: false` esclude la `key` dall'elenco, ma non il campo indicato esplicitamente.

**Quando usare `searchable: false`.** Non sempre la `key` di una colonna è un campo su cui il database può cercare. In questi casi va messo `searchable: false` sulla colonna e il campo reale in `searchFields`:

- alias calcolati, come `nominativo`, che in genere non sono utilizzabili nel `WHERE`
- nomi diversi dal database, come `denominazioneSociale` e `denominazione_sociale`

Nella `key` il punto indica un valore annidato del JSON (`owner.name`), quindi non può indicare una tabella: per i campi presenti in più tabelle si usa `searchFields`.

##### `searchKeys`

Sostituisce la `key` di una singola colonna nell'elenco dei campi, ed è comodo quando i campi dipendono da poche colonne. In genere è preferibile `searchFields`, che raccoglie tutta la configurazione in un solo punto.

```javascript
{ key: 'nominativo', searchKeys: ['denominazione_sociale', 'nome', 'cognome'] }
```

Può essere usato insieme a `searchFields`, ma non ha effetto sulle colonne con `searchable: false`.

#### Ordinamento

Al clic sull'intestazione vengono inviati la `key` della colonna e la direzione:

```
GET /api/clienti?…&sort=codice&dir=asc
```

##### `sortKeys`

Sostituisce la `key` nel parametro `sort`, separando le chiavi con una virgola; in `dir` la direzione della colonna viene ripetuta per ogni chiave. Serve quando la `key` è diversa dal campo da ordinare, oppure per ordinare su più campi in sequenza:

```javascript
{ key: 'cognome', sortKeys: ['clienti.cognome', 'clienti.nome'] }
// → sort=clienti.cognome,clienti.nome&dir=asc,asc
```

##### Più criteri con `initialSort`

Con più criteri in `initialSort` le chiavi vengono inviate in ordine di priorità, con una direzione per chiave:

```javascript
initialSort: { citta: 'asc', cognome: 'desc' }
// con sortKeys: ['clienti.cognome', 'clienti.nome'] sulla colonna cognome
// → sort=citta,clienti.cognome,clienti.nome&dir=asc,desc,desc
```

##### Valori calcolati o condizionali

Il client non può esprimere una condizione da valutare riga per riga, perché ha solo la pagina corrente: la condizione va scritta sul server, esponendo un campo con un nome dedicato.

```javascript
{
  key: 'nominativo', // campo del JSON: denominazione sociale oppure cognome e nome
  title: 'Nome / Denominazione sociale',
  searchable: false
}
```

```php
$sortMap = ['nominativo' => "COALESCE(NULLIF(denominazione_sociale, ''), cognome)"];
```

Più chiavi in `sortKeys` non equivalgono a un valore condizionale: `ORDER BY denominazione_sociale, cognome` tiene separati i record con e senza denominazione.

Lo stesso vale per [`parse`](#colonne-parse): il valore viene calcolato dopo la risposta del server, che ordina in base alla `key` e può ignorarla se non corrisponde a un campo previsto. Il componente non può sapere se il server gestisce la `key`: con `debug` attivo, le colonne ordinabili con `parse` generano quindi un avviso in console, a meno che `sortKeys` non indichi il campo da usare (anche la `key` stessa, se il server la gestisce):

```javascript
{
  key: 'dueDate',
  dataType: 'date',
  parse: row => calcDueDate(row),
  sortKeys: ['due_date'] // oppure sortable: false, se il server non può ordinare questo valore
}
```

#### Cosa deve fare il server

**Accettare solo campi previsti.** `sort` e `searchFields` arrivano dal client e possono essere modificati da chiunque, quindi il server deve confrontarli con una whitelist. I nomi di campo non si possono passare come parametri di un prepared statement e finirebbero direttamente nell'SQL. Anche controllandone il formato, una richiesta come `search=abc&searchFields=utenti.password` permetterebbe di dedurre il contenuto di un campo riservato dal valore di `filteredRec`.

La whitelist può essere unica per l'intera query, mentre il client sceglie quali campi usare per ogni tabella:

```php
$allowed = ['clienti.nome', 'clienti.cognome', 'clienti.denominazione_sociale', 'comuni.nome', 'codice'];
$fields = array_intersect(explode(',', $_GET['searchFields'] ?? ''), $allowed);
```

**Cercare ogni parola su tutti i campi.** Per ottenere lo stesso risultato della modalità client-side il server deve dividere il termine di ricerca e cercare ogni parola su tutti i campi: `LIKE '%mario rossi%'` non trova nulla se nome e cognome sono in campi separati.

## <a id="tabelle-rowspan"></a>Tabelle con `rowspan`

[⬆︎ Torna all'indice](#indice)

Con `rowspan` un record occupa più `<tr>`: è il caso tipico di un record con un subarray, come un ordine con i suoi articoli. Le regole del parametro sono in [Parametri colonne](#colonne-rowspan), questa pagina raccoglie gli accorgimenti da adottare in fase di configurazione.

Tutti gli esempi usano questi dati:

```javascript
{
  id: 70,
  cliente: 'Rossi',
  articoli: [
    { codice: 'B20', prezzo: 40 },
    { codice: 'A10', prezzo: 15 }
  ]
}
```

### <a id="rowspan-subidx"></a>`subIdx`

`subIdx` è l'indice del `<tr>` all'interno del record, quindi anche dell'elemento del subarray da mostrare in quel `<tr>`.

| Dove | Firma |
|---|---|
| `parse` | `(row, subIdx) => valore` |
| `render` | `(row, tr, td, subIdx) => contenuto` |
| `trCallback` | `(tr, row, params, subIdx) => void` |

Non è disponibile in `rowspan`, `sortValue`, `searchValue`, `sortKeys`, `searchKeys` e `tfootRender`, perché riguardano l'intero record e non un singolo `<tr>`. Nelle colonne con `rowspan` vale sempre 0, perché la cella è una sola.

```javascript
const span = row => row.articoli.length;

cols: [
  { key: 'id', dataType: 'id', rowspan: span },
  { key: 'cliente', rowspan: span },
  { key: 'articoli.codice', title: 'Codice', parse: (row, subIdx) => row.articoli[subIdx]?.codice ?? null },
  { key: 'articoli.prezzo', title: 'Prezzo', dataType: 'euro', parse: (row, subIdx) => row.articoli[subIdx]?.prezzo ?? null }
]
```

Le chiavi annidate non selezionano da sole l'elemento di un array di oggetti: senza `parse` o `render`, `articoli.codice` non produce alcun valore.

### <a id="rowspan-accorgimenti"></a>Accorgimenti comuni

- **Subarray vuoti:** un record senza elementi occupa comunque un `<tr>`, con `subIdx` 0. Senza `?.`, `row.articoli[subIdx].codice` lancia un `TypeError`
- **`key` univoche:** due colonne con la stessa `key` si sovrascrivono i valori di ordinamento. Per questo, con più colonne sullo stesso subarray, si usano chiavi distinte come `articoli.codice` e `articoli.prezzo`
- **Paginazione e conteggi:** `perPage`, `totRec` e `filteredRec` contano i record, non i `<tr>`, quindi l'altezza delle pagine può variare
- **Identificare il record:** tutti i `<tr>` di un record hanno lo stesso `data-jt-idx`

### <a id="rowspan-client"></a>Client-side

Ordinamento, ricerca e aggregati del `tfoot` considerano il subarray solo in parte. Il risultato dipende dalla `key` della colonna:

| `key` della colonna | Ordinamento | Ricerca e aggregati |
|---|---|---|
| Campo array, ad es. `articoli` con `parse` | Primo elemento | Tutti gli elementi |
| Chiave annidata, ad es. `articoli.codice` con `parse` | Primo elemento | **Solo il primo elemento** |

Una chiave annidata non è un array, quindi `parse` viene invocata una sola volta, con `subIdx` 0. Per considerare tutti gli elementi vanno indicati `sortValue` e `searchValue`, che ricevono l'intero record:

```javascript
{
  key: 'articoli.codice',
  parse: (row, subIdx) => row.articoli[subIdx]?.codice ?? null,
  sortValue: row => row.articoli.map(a => a.codice).sort()[0] ?? null, // codice più basso
  searchValue: row => row.articoli.map(a => a.codice).join(' ')
}
```

`sortValue` è unico per entrambe le direzioni: a differenza dell'esempio server-side qui sotto, in ordine decrescente il confronto usa lo stesso valore.

Allo stesso modo, gli aggregati su una chiave annidata vanno calcolati con una funzione `tfootRender`:

```javascript
{
  key: 'articoli.prezzo',
  dataType: 'euro',
  parse: (row, subIdx) => row.articoli[subIdx]?.prezzo ?? null,
  tfootRender: rows => rows.flatMap(row => row.articoli).reduce((tot, a) => tot + a.prezzo, 0)
}
```

Il numero restituito viene formattato dal tipo di dato della colonna (qui `euro`), come gli aggregati predefiniti.

### <a id="rowspan-server"></a>Server-side

Il server ordina e pagina i record prima che il client calcoli i `<tr>`, quindi deve conoscere da solo il criterio da applicare a ogni colonna del subarray.

#### Ordinamento

Il client invia `sort=articoli.codice&dir=asc`. Se il server non gestisce quella chiave, l'ordinamento non ha effetto e, in genere, senza alcun errore.

`sortKeys` non può selezionare un elemento del subarray: indica solo il nome del campo inviato al server. Il criterio va quindi scritto sul server. In genere ogni record si ordina in base al suo primo elemento nella direzione richiesta, cioè il minimo in ordine crescente e il massimo in decrescente:

```php
// esempio con Doctrine: `a` è un articolo, `o` l'ordine
$sortFields = array(
  'articoli.codice' => 'a.codice',
  'articoli.prezzo' => 'a.prezzo',
);

if (isset($sortFields[$sort])) {
  $qb
    ->addSelect(sprintf(
      '(SELECT %s(%s) FROM %s a WHERE a.ordine = o) AS HIDDEN articoliSort',
      $direction === 'DESC' ? 'MAX' : 'MIN',
      $sortFields[$sort],
      Articolo::class
    ))
    ->addOrderBy('articoliSort', $direction);
}
```

Va considerato che:

- **La colonna può sembrare fuori sequenza:** l'ordine riguarda i record, e gli elementi di un record restano nell'ordine in cui li restituisce il server. Un ordine con `100` e `900` precede uno con `200`
- **I campi di testo si confrontano in ordine alfabetico:** se contengono numeri, `9` viene dopo `12504126`
- **Le subquery non possono riutilizzare gli alias:** con Doctrine, gli alias devono essere diversi da quelli usati per ricerca e filtri nella stessa query
- **Se il server non può ordinare un campo:** va impostato `sortable: false`

Con `debug` attivo, le colonne ordinabili con `parse` e senza `sortKeys` generano un avviso in console. Se il server gestisce già la `key`, l'avviso si elimina indicandola in `sortKeys`:

```javascript
{ key: 'articoli.codice', parse: (row, subIdx) => row.articoli[subIdx]?.codice ?? null, sortKeys: ['articoli.codice'] }
```

L'avviso riguarda solo `parse`: una colonna che usa soltanto `render` non lo genera, ma ha lo stesso problema.

#### Ricerca e filtri

Anche `searchFields` contiene solo nomi di campo. Per i campi del subarray conviene una condizione `EXISTS`, che seleziona il record senza moltiplicarne le righe:

```sql
WHERE EXISTS (SELECT 1 FROM articoli a WHERE a.ordine_id = o.id AND a.codice LIKE :search)
```

Il record trovato viene restituito con tutti i suoi elementi, non solo con quelli che corrispondono alla ricerca: se serve il contrario, va ridotto anche il subarray nella risposta.

#### Recupero dei dati

Il subarray non va recuperato con una `JOIN` nella query paginata: ogni elemento diventerebbe una riga, falsando `LIMIT` e conteggi. Conviene paginare i record e recuperare gli elementi con una seconda query, filtrando sugli id della pagina:

```php
$ordini = $qb->setFirstResult($start)->setMaxResults($perPage)->getQuery()->getArrayResult();
$articoli = $this->getArticoli(array_column($ordini, 'id')); // WHERE a.ordine IN (:ids), raggruppati per ordine
```

L'ordine degli elementi nel JSON determina il `subIdx`, quindi va definito esplicitamente nella seconda query.

Il `tfoot` non è disponibile in questa modalità: vedi [Modalità server-side](#modalita-server-side).

## <a id="set-defaults"></a>Default di progetto – `JsonTable.setDefaults()`

[⬆︎ Torna all'indice](#indice)

Imposta valori validi per tutte le istanze create successivamente, evitando di ripetere gli
stessi parametri. Da invocare una sola volta, in uno script condiviso eseguito prima degli altri.
I valori vengono uniti a quelli impostati in chiamate precedenti.

```javascript
import { JsonTable } from '.../json-table-component.js';

JsonTable.setDefaults({
  perPage: 50,
  classes: { searchInput: 'form-control', table: 'table' },
  labels: { searchPlaceholder: 'Cerca…', noRows: 'Nessun elemento' },
  infoText: (start, end, totRec, filteredRec) => `${filteredRec} di ${totRec} record`
});

JsonTable.getDefaults();   // default interni + default di progetto
JsonTable.resetDefaults(); // azzera i default di progetto
```

## <a id="modalita-server-side"></a>Server Side

[⬆︎ Torna all'indice](#indice)

Con `serverSide: true` il componente non elabora i dati in locale: a ogni cambio pagina,
ordinamento o ricerca invia una nuova richiesta GET a `jsonUrl`, aggiungendo alla query string i
parametri definiti in `serverParams` (quelli già presenti in `jsonUrl` vengono conservati):

```javascript
serverParams: {
  page: 'page',        // pagina richiesta (da 1)
  start: 'start',      // indice (da 0) del primo record richiesto = (page - 1) * perPage,
                       // comodo per `LIMIT start, perPage`
  perPage: 'perPage',  // record per pagina
  sort: 'sort',        // chiavi delle colonne ordinate, o i loro `sortKeys`, unite da virgola (omesso senza ordinamento)
  dir: 'dir',          // 'asc' | 'desc', una per ogni chiave di `sort`, unite da virgola (omesso senza ordinamento)
  search: 'search',    // termine di ricerca (omesso se vuoto)
  searchFields: 'searchFields' // campi su cui cercare (omesso senza termine di ricerca)
}
```

Un valore `null` omette il parametro (es. `serverParams: { start: null }` per inviare solo `page`).

Ai parametri della tabella si aggiungono gli eventuali campi del form collegato con `filterForm` (vedi [Form di filtro collegato](#filterform)), che non devono usare gli stessi nomi.
Richiesta di esempio, seconda pagina ordinata per nome con ricerca attiva:

```
GET /api/rows.json?page=2&start=25&perPage=25&sort=name&dir=desc&search=mar&searchFields=name,city
```

Con più criteri di ordinamento (vedi `initialSort`) `sort` e `dir` contengono liste della stessa lunghezza, da leggere in parallelo:

```
?sort=city,name&dir=asc,desc
```

Se il nome di `sort` o `dir` contiene `{i}` (es. `serverParams: { sort: 'order[{i}][key]', dir: 'order[{i}][dir]' }`) viene inviato invece un parametro per ogni criterio, con `{i}` sostituito dall'indice (da 0).

Il JSON di risposta deve contenere le **sole righe della pagina richiesta** in `jsonDataField`,
il totale dei record in `totRecField` e il numero di record che soddisfano la ricerca in
`filteredRecField` (se assente vale il totale):

```json
{ "data": [ ...25 righe... ], "totRec": 1500, "filteredRec": 40 }
```

Durante la richiesta il contenitore principale ha `aria-busy="true"` e la tabella è coperta
dall'[overlay di caricamento](#parametri-loader) (con `loader: false` viene invece resa
semitrasparente); le risposte superate da una richiesta più recente vengono ignorate. Se la
pagina richiesta non esiste più (il set di dati si è ridotto), viene richiesta l'ultima
disponibile. In questa modalità `data`, `filtered` e `pageRows` dello stato contengono solo la
pagina corrente e il `tfoot` non è disponibile. `serverSide` richiede `jsonUrl`: con `data` inline
viene ignorato con un avviso in console.

### <a id="server-side-ordinamento"></a>Ordinamento e ricerca

Per maggiori dettagli ed esempi vedi  [Ricerca e ordinamento → Server-side](#ricerca-server).

* Ricerca e ordinamento sono eseguiti dal server, che riceve il termine (`search`), i campi su cui cercare (`searchFields`) e i criteri di ordinamento (`sort`, `dir`)
* I campi inviati si definiscono con `searchFields` (tabella), `searchKeys` e `sortKeys` (colonna); in loro assenza viene usata la `key` delle colonne
* `sortValue`, `searchValue` e le funzioni in `searchFields` vengono ignorati con un avviso in console

### <a id="server-side-datatables"></a>Modalità jQuery DataTables

> La modalità serve alla compatibilità con gli endpoint esistenti nel formato di jQuery DataTables, il cui formato è fissato: per i nuovi endpoint è preferibile la modalità server-side standard ([Server Side](#modalita-server-side), [Backend Symfony](#backend-symfony)), che dispone anche di `sortKeys` e `searchKeys`. Il codice della modalità non fa parte del core del componente ma è un modulo opzionale, caricato solo dalle tabelle che lo usano (vedi [Caricamento del modulo](#jq-caricamento)).

Con `jqDatatableMode: true` (o l'attributo `jqdatatablemode="true"`) i default dei parametri server-side diventano quelli del formato di jQuery DataTables, utile per riutilizzare endpoint già esistenti:

| Parametro | Default con `jqDatatableMode` |
|---|---|
| `filteredRecField` | `'recordsFiltered'` |
| `jsonDataField` | `'data'` |
| `serverParams` | `{ page: null, start: 'start', perPage: 'length', sort: 'order[{i}][column]', dir: 'order[{i}][dir]', search: 'search[value]' }` |
| `serverSide` | `true` |
| `totRecField` | `'recordsTotal'` |

Precedenza: `init()` > attributo HTML > `JsonTable.setDefaults()` > modalità jQuery DataTables > default predefiniti. Ogni parametro può quindi essere sovrascritto singolarmente, e `serverParams` viene unito chiave per chiave.

Oltre ai `serverParams`, in questa modalità vengono inviati anche `draw=1` e, per ogni colonna visualizzata, `columns[i][name]` (la `key`), `columns[i][searchable]` e `columns[i][orderable]`. `order[i][column]` riceve l'**indice** della colonna ordinata (tra quelle visualizzate), non la chiave, con un `order[i]` per ogni criterio di ordinamento.

Paginazione: con `perPage` > 0 vengono inviati `start` (`(page - 1) * perPage`) e `length` (`perPage`). Con `perPage: 0` (nessuna paginazione) vengono inviati `start=0` e `length=-1`: nel protocollo di jQuery DataTables -1 indica "tutte le righe" (è ciò che inviava `paging: false`), mentre i backend compatibili (es. ADA, `App\Service\DataTable`) trattano `length=0` come limite zero e non restituiscono righe. Fuori da questa modalità `perPage: 0` viene inviato così com'è.

| `perPage` | `start` | `length` |
|---|---|---|
| > 0 (es. `25`, pagina 3) | `(page - 1) * perPage` (`50`) | `perPage` (`25`) |
| `0` | `0` | `-1` |

In questa modalità `sortKeys` e `searchKeys` non sono disponibili e vengono ignorati con un avviso in console. `searchFields` è invece disponibile, con le modalità descritte di seguito.

```html
<json-table jsonurl="/api/rows" jqdatatablemode="true" cols='[{"key":"id"},{"key":"name"}]'></json-table>
```

```
GET /api/rows?draw=1&columns[0][name]=id&columns[0][searchable]=true&columns[0][orderable]=true&columns[1][name]=name&…&start=25&length=25&order[0][column]=1&order[0][dir]=desc&search[value]=mar
```

#### <a id="jq-caricamento"></a>Caricamento del modulo

Il codice specifico della modalità (default di modalità, parametri `columns[i]`, `draw` e indici di `order[i][column]`) è nel modulo opzionale `jq-datatable-mode.js`, separato dal core: chi non usa la modalità non lo scarica.

- **Caricamento automatico.** Una tabella con `jqDatatableMode` attivo carica il modulo con un `import()` dinamico prima della prima richiesta. Con webpack il modulo diventa un chunk separato (`json-table-jq-mode`), scaricato una sola volta anche con più tabelle nella pagina. Richiede che il `publicPath` di webpack consenta di caricare i chunk (con il default `'auto'` e con la configurazione dello starter-kit non serve altro).
- **Precaricamento.** Per evitare la richiesta aggiuntiva al primo caricamento della tabella, il modulo si può includere nel bundle con un import statico, ad esempio nello script condiviso in cui si usa `JsonTable.setDefaults()`:

  ```javascript
  import '@massimo-cassandro/minimo/json-table';
  import '@massimo-cassandro/minimo/json-table/jq-datatable-mode'; // incluso nel bundle, nessun chunk separato
  ```

  L'import si registra da solo e non attiva la modalità: le tabelle la usano comunque solo con `jqDatatableMode: true`. Non va impostato `jqDatatableMode: true` in `setDefaults()` a questo scopo, perché attiverebbe la modalità su tutte le tabelle.
- **Errore di caricamento.** Se il chunk non può essere scaricato (es. `publicPath` errato) la tabella non viene generata e l'errore viene segnalato in console; un caricamento successivo (`reload()`) riprova. In generale, ogni volta che `jqDatatableMode` è attivo ma il modulo non è disponibile viene mostrato un errore in console (`modulo jq-datatable-mode.js non caricato`) e la tabella non viene generata, invece di ripiegare in silenzio sulla modalità server-side standard.

#### <a id="searchfields-jq"></a>`searchFields` con `jqDatatableMode`

Il parametro di query `searchFields` non viene inviato. Ogni campo indicato viene invece accodato alle colonne visualizzate come colonna aggiuntiva, con `searchable=true` e `orderable=false`. È lo stesso meccanismo delle colonne `visible: false` di jQuery DataTables, quindi un endpoint che già le gestisce non richiede modifiche:

```html
<json-table
  jsonurl="/api/zone"
  jqdatatablemode="true"
  searchfields="comune, note"
  cols='[{"key":"id"},{"key":"zona"}]'
></json-table>
```

```
GET /api/zone?draw=1&columns[0][name]=id&…&columns[1][name]=zona&…
  &columns[2][name]=comune&columns[2][searchable]=true&columns[2][orderable]=false
  &columns[3][name]=note&columns[3][searchable]=true&columns[3][orderable]=false
  &start=0&length=25&order[0][column]=1&order[0][dir]=asc&search[value]=rossi
```

* Le colonne aggiuntive seguono quelle visualizzate, quindi gli indici di `order[i][column]` restano validi
* Un campo che coincide con la `key` di una colonna visualizzata ricercabile non viene ripetuto
* I nomi vengono inviati così come sono e devono essere quelli che il server accetta per le colonne. La regola che scarta `cognome` quando c'è anche `clienti.cognome` (vedi [`searchFields`](#searchfields)) non si applica
* Le funzioni vengono ignorate con un avviso, come in server-side

**Backend ADA** (`App\Service\DataTable`): la ricerca considera ogni `columns[i]` il cui `name` è una chiave di `$fields` con `'searchable' => true`, e aggiunge al campo il `tableAlias` definito nel controller. I nomi in `searchFields` vanno quindi indicati senza alias (`comune`, non `rp.comune`). Un campo che non è in `$fields` viene ignorato senza errori: per usarlo va aggiunto a `$fields` nel controller.

Il servizio confronta `columns[i][searchable]` con `== true`. In PHP la stringa `"false"` vale `true`, quindi una colonna con `searchable: false` viene cercata comunque se `$fields` lo consente (e lo stesso vale per `orderable`). Per escluderla va impostato `'searchable' => false` in `$fields`, oppure va corretta la lettura del parametro (vedi [`searchable` e `orderable`](#jq-booleani)).

#### <a id="jq-colonne"></a>Migrazione delle colonne: `key` e `name`

In jQuery DataTables una colonna definita solo con `data` (senza `name`) inviava `columns[i][name]=""`: il server non la riconosceva e la ignorava per ordinamento e ricerca, anche se `searchable`/`orderable` erano attivi. Con json-table la `key` diventa sempre il `name` inviato, quindi la stessa colonna, convertita, **viene usata** dal server.

Per ogni colonna migrata:

- se il backend conosce il campo con quel nome (con ADA, una chiave di `$fields`), verificare che sia l'alias giusto e che ordinamento e ricerca su quel campo siano voluti
- se il backend non deve usarla (come prima), indicare una `key` che non corrisponde a nessun campo del backend e ricavare il contenuto con `render`, disattivando l'ordinamento:

```javascript
// prima: { data: 'nominativo' } → columns[i][name]="" (colonna ignorata dal server)
// dopo:
{ key: '_nominativo', title: 'Nominativo', render: '[[nominativo]]', sortable: false }
// oppure, da script:
{ key: '_nominativo', title: 'Nominativo', render: row => row.nominativo, sortable: false }
```

Con `searchable: true` (default) la colonna viene comunque inviata con `searchable=true`, ma un `name` sconosciuto viene ignorato dal backend; per chiarezza si può impostare anche `searchable: false`.

#### <a id="jq-booleani"></a>`searchable` e `orderable`: stringhe `"true"`/`"false"`

`columns[i][searchable]` e `columns[i][orderable]` vengono inviati come stringhe `"true"`/`"false"`, come fa jQuery DataTables: il formato resta questo per compatibilità (`ssp.class.php`, l'esempio ufficiale di DataTables, confronta con `'true'`).

Un backend PHP che li confronta con `== true` (o li usa come condizione, `if ($col['searchable'])`) tratta la stringa `"false"` come vera, quindi cerca e ordina anche sulle colonne escluse. Il valore va convertito con `filter_var`:

```php
foreach ($request->query->all('columns') as $i => $col) {
  $searchable = filter_var($col['searchable'] ?? false, FILTER_VALIDATE_BOOLEAN);
  $orderable  = filter_var($col['orderable'] ?? false, FILTER_VALIDATE_BOOLEAN);
  // …
}
```

La conversione va comunque sempre combinata con la whitelist dei campi sul server (vedi [Sicurezza](#sicurezza)): il client può inviare qualsiasi valore.

#### <a id="jq-paging"></a>Migrazione di `paging: false`

L'opzione `paging: false` di jQuery DataTables (tabella senza paginazione, tutte le righe) corrisponde a `perPage: 0` (attributo `perpage="0"`):

```javascript
// prima (jQuery DataTables)
{ paging: false }
// dopo (json-table)
{ perPage: 0 }
```

```html
<json-table jsonurl="/api/rows" jqdatatablemode="true" perpage="0" cols='…'></json-table>
```

Con `jqDatatableMode` la richiesta contiene `start=0&length=-1`, come con `paging: false`, quindi l'endpoint non richiede modifiche.

#### <a id="statesave-migrazione"></a>Migrazione di `stateSave` / `storageAllowedReferrers` / `bindToForm`

La persistenza dello stato di jQuery DataTables + auto-datatables-bs5 corrisponde a [`stateSave`](#statesave) di json-table:

| auto-datatables-bs5 | json-table |
|---|---|
| `stateSave: true` (default) | `stateSave: true` (default); per escludere alcuni utenti `JsonTable.setDefaults({ stateSave: false })` |
| `stateDuration: -1` (sessionStorage) | `stateStorage: 'session'` (default) |
| `stateDuration` > 0 (localStorage) | `stateStorage: 'local'` + `stateMaxAge` (secondi, o durata come `'3gg'`); la pagina corrente resta solo nella sessione, salvo `statePageStorage: 'local'` |
| chiave `DataTables_<id>` | `json-table:<pathname>:<id>` (o `stateKey`) |
| `storageAllowedReferrers: [path('…_scheda', { id: null })]` | `stateReferrers: ['/…/scheda']` |
| `storageAllowedReferrers: null` | `stateReferrers: null` (default) |
| `search_form_data` (valori di `bindToForm`) | salvati e ripristinati automaticamente con `filterForm` |
| lettura diretta di `sessionStorage['DataTables_…']` dal JS della pagina | eventi `jt:statesave` / `jt:stateload` con `state.extra` |

Differenze:

- `storageAllowedReferrers` era una lista di regexp verificate sull'URL completo del referrer, quindi un path veniva trovato in qualunque punto dell'URL; in `stateReferrers` una stringa è un **prefisso del path**. Per i valori generati con `path()` di Symfony (path assoluti) basta usare la stessa stringa; per casi diversi usare una `RegExp` da `init()`.
- Il vecchio sistema salvava i valori del form con `Object.fromEntries(new FormData(form))`, che conservava un solo valore per ogni nome; json-table gestisce anche checkbox e `select multiple` con lo stesso nome, e salva i valori applicati con l'ultimo submit (non quelli presenti nel form al momento del salvataggio).
- Gli stati salvati dal vecchio sistema non vengono letti: alla prima apertura dopo la conversione la tabella parte dallo stato iniziale.

## <a id="api"></a>API dell'istanza

[⬆︎ Torna all'indice](#indice)

| Metodo | Descrizione |
|---|---|
| `clearState()` | Cancella lo stato salvato (vedi [Persistenza dello stato](#statesave-reset)) |
| `destroy()` | Svuota il componente; `init()` può essere richiamato in seguito |
| `getSavedState()` | Restituisce lo stato salvato oppure `null` (vedi [Persistenza dello stato](#statesave-contenuto)) |
| `goToPage(page)` | Mostra la pagina indicata (limitata all'intervallo disponibile) |
| `init(config)` | Avvia il componente (prima o dopo l'inserimento nel DOM) |
| `refresh()` | Richiede di nuovo i dati con lo stato corrente (pagina, ordinamento, ricerca, valori applicati di [`filterForm`](#filterform)) e ridisegna la tabella senza ricostruirla (`Promise`) |
| `reload(overrides)` | Ricarica i dati e ricostruisce la struttura, con eventuali parametri sovrascritti (`Promise`); ricerca, ordinamento e pagina vengono azzerati (lo stato salvato non viene ripristinato) |
| `saveState()` | Salva subito lo stato corrente (vedi [Persistenza dello stato](#statesave-reset)) |
| `setSearch(term)` | Filtra le righe con il termine indicato (stringa vuota = nessun filtro) e torna alla prima pagina; l'input di ricerca viene aggiornato |
| `setSort(key, dir)` | Ordina per la colonna `key` (`'asc'`, `'desc'`, oppure `null` per rimuovere l'ordinamento) e torna alla prima pagina |

In modalità server-side `goToPage`, `setSort` e `setSearch` generano una nuova richiesta; `refresh()` la genera in entrambe le modalità.

Proprietà disponibili dopo il caricamento:

| Proprietà | Descrizione |
|---|---|
| `cols` | colonne dopo il parsing (solo quelle visibili, con classi e tipo di dato risolti) |
| `data` | righe grezze (array di oggetti; in modalità server-side solo quelle della pagina corrente) |
| `dataTypes` | mappa dei tipi di dato (predefiniti + personalizzati) |
| `elements` | elementi generati: `wrapper`, `infoOuter`, `info`, `resultInfo`, `miniNav`, `miniNavInput`, `miniNavPopover`, `searchInput`, `tableWrapper`, `table`, `thead`, `tbody`, `tfoot`, `tableFooter`, `caption`, `pagination` |
| `params` | parametri risolti |
| `state` | stato del rendering: `totRec`, `filteredRec`, `rows`, `filtered`, `pageRows`, `searchTerm`, `sort` (`{ key, dir }` o `null`), `page`, `totPages` |

```javascript
await jtable.reload({ jsonUrl: '/api/rows.json?anno=2025' });
await jtable.reload({ data: [...] });
jtable.setSort('name', 'desc');
jtable.goToPage(3);
```

## <a id="backend-symfony"></a>Backend Symfony per la modalità server-side

[⬆︎ Torna all'indice](#indice)

Linee guida per costruire, in Symfony + Doctrine, l'endpoint JSON di una `<json-table>` con
`serverSide: true`. Il protocollo (parametri inviati e formato della risposta) è descritto in
[Modalità server-side](#modalita-server-side) e [Ricerca e ordinamento](#ricerca-ordinamento); qui si
assumono i nomi di default di `serverParams` e dei campi di risposta.

### <a id="backend-contratto"></a>Il contratto in breve

Richiesta (GET, tutti i parametri sono facoltativi):

| Parametro | Contenuto |
|---|---|
| `page` | pagina richiesta, da 1 |
| `start` | indice del primo record, da 0 (`(page - 1) * perPage`) |
| `perPage` | record per pagina |
| `sort` | chiavi di ordinamento separate da virgola (`key` delle colonne o loro `sortKeys`) |
| `dir` | `asc`/`desc` separati da virgola, uno per ogni chiave di `sort` |
| `search` | termine di ricerca |
| `searchFields` | campi su cui cercare, separati da virgola |
| altri | campi del form di filtro (`filterForm`) e parametri già presenti in `jsonUrl`, vedi [Filtri esterni alla tabella](#filtri-esterni-alla-tabella-filterform) |

Risposta:

```json
{ "data": [ ...righe della pagina... ], "totRec": 1500, "filteredRec": 40 }
```

### <a id="backend-struttura"></a>Struttura dell'azione

Le fasi sono sempre le stesse, nell'ordine:

1. **controllo accessi**
2. **query base** – condizioni sempre valide (record non cancellati, visibilità per l'utente…)
3. **`totRec`** – conteggio della query base
4. **filtri di pagina** – campi del form collegato con `filterForm` e parametri aggiuntivi di `jsonUrl`
5. **ricerca** – `search` + `searchFields`
6. **`filteredRec`** – conteggio dopo filtri e ricerca
7. **select** – solo i campi necessari, più eventuali campi `HIDDEN` per l'ordinamento
8. **ordinamento** – `sort` + `dir`, con chiave finale univoca
9. **paginazione** – `start` + `perPage`, con un massimo
10. **dati collegati** (relazioni *to-many*) caricati a parte per gli id della pagina
11. **normalizzazione** delle righe e `JsonResponse`

```php
#[Route(path: '/clienti-json', name: 'clienti_elenco_json', methods: ['GET'])]
public function elencoJson(Request $request, JsonTableHelper $jt): JsonResponse
{
  $this->denyAccessUnlessGranted('ROLE_CLIENTI');

  $qb = $this->em->getRepository(Cliente::class)
    ->createQueryBuilder('c')
    ->leftJoin('c.comune', 'com')
    ->andWhere('c.cancellato = 0');

  $totRec = $jt->count($qb, 'c.id');

  $this->applyFilters($qb, $request);

  $jt->applySearch($qb, $request, [
    'codice'                         => 'c.codice',
    'clienti.cognome'                => 'c.cognome',
    'clienti.nome'                   => 'c.nome',
    'clienti.denominazione_sociale'  => 'c.denominazioneSociale',
    'comuni.nome'                    => 'com.nome',
  ]);

  $filteredRec = $jt->count($qb, 'c.id');

  $qb
    ->select('c.id, c.codice, c.personaGiuridica, com.nome AS comune')
    ->addSelect("CASE WHEN c.personaGiuridica = 1 THEN c.denominazioneSociale
                 ELSE TRIM(CONCAT(COALESCE(c.cognome, ''), ' ', COALESCE(c.nome, ''))) END AS nominativo")
    ->addSelect("CASE WHEN c.personaGiuridica = 1 THEN c.denominazioneSociale
                 ELSE c.cognome END AS HIDDEN nominativoSort");

  $jt->applySort($qb, $request, [
    'codice'     => ['c.codice'],
    'nominativo' => ['nominativoSort', 'c.nome'],
    'comune'     => ['com.nome'],
  ], tieBreaker: 'c.id', default: ['nominativoSort' => 'ASC']);

  $rows = $jt->paginate($qb, $request)->getQuery()->getArrayResult();

  return new JsonResponse([
    'totRec'      => $totRec,
    'filteredRec' => $filteredRec,
    'data'        => array_map($this->normalizeRow(...), $rows),
  ]);
}
```

### <a id="backend-linee"></a>Linee guida

#### Sicurezza

- **Whitelist obbligatoria** per `sort` e `searchFields`: arrivano dal client e i nomi di campo
  non possono essere parametri di un prepared statement, quindi finirebbero direttamente nel
  DQL/SQL. Ogni chiave va tradotta tramite una mappa `chiave client → espressione DQL`; le chiavi
  sconosciute vengono ignorate, mai usate così come sono. Escludere dalla mappa i campi riservati:
  anche senza mostrarli, `filteredRec` permetterebbe di dedurne il contenuto per tentativi.
- **Valori sempre come parametri** (`setParameter`), compreso il termine di ricerca.
- **Escape dei caratteri jolly di `LIKE`**: `addcslashes($term, '%_\\')`, altrimenti `%` o `_`
  nel termine diventano jolly.
- **`dir` normalizzato**: solo `ASC` o `DESC`, qualsiasi altro valore diventa `ASC`.
- **`perPage` limitato** (es. `min($perPage, 500)`): un client può chiedere qualsiasi valore.
- **Controllo accessi con risposta JSON**: il componente si aspetta JSON; un redirect alla pagina
  di login o alla dashboard produce un errore di parsing poco chiaro. Usare
  `denyAccessUnlessGranted()` / `#[IsGranted]` (403) oppure restituire una `JsonResponse` con
  lo status appropriato.
- **Parametri booleani come stringhe** (solo [modalità jQuery DataTables](#server-side-datatables)):
  `columns[i][searchable]` e `columns[i][orderable]` arrivano come `"true"`/`"false"`. In PHP la stringa
  `"false"` è vera in un confronto `== true` o in un `if`: convertire con
  `filter_var($value, FILTER_VALIDATE_BOOLEAN)` (vedi [`searchable` e `orderable`](#jq-booleani)).

#### Conteggi

- `totRec` si calcola sulla query base **prima** di filtri e ricerca, `filteredRec` **dopo**, in
  entrambi i casi **prima** di select, ordinamento e paginazione.
- Usare un clone del QueryBuilder con `select('COUNT(...)')` e `getSingleScalarResult()`; azzerare
  l'eventuale `orderBy` (`resetDQLPart('orderBy')`), inutile e talvolta non valido in un `COUNT`.
- Con join verso relazioni *to-many* nella query principale usare `COUNT(DISTINCT x.id)`; meglio
  ancora evitare questi join (vedi [Relazioni to-many](#relazioni-to-many)).
- Se i filtri di pagina non devono incidere su `totRec` (il "totale generale" mostrato nell'info),
  applicarli dopo il primo conteggio, come nello schema sopra; altrimenti includerli nella query base.

#### Ricerca

- Per ottenere lo stesso comportamento della modalità client-side, **dividere il termine in
  parole** (separatore: spazi) e richiedere che **ogni parola** compaia in **almeno uno** dei
  campi: `AND` tra le parole, `OR` tra i campi. Un unico `LIKE '%mario rossi%'` non trova nulla
  se nome e cognome sono in campi diversi.
- Un parametro distinto per ogni parola (`:jt_s0`, `:jt_s1`, …).
- `searchFields` vuoto o senza chiavi valide: cercare su un insieme di campi di default (in genere
  tutti quelli della mappa), non restituire zero righe.
- Le chiavi della mappa sono quelle inviate dal client (`key` delle colonne, `searchKeys`,
  `searchFields`): conviene usare nomi `tabella.campo` per i campi presenti in più entità e
  tenere la mappa unica per l'intera query, lasciando al client la scelta dei campi.
- Le espressioni calcolate (`CONCAT`, `CASE`…) non possono essere usate tramite il loro alias nel
  `WHERE`: nella mappa va messa l'espressione completa, oppure i singoli campi che la compongono.
- Campi data/numerici: `LIKE` su una data funziona in MySQL (cast implicito, formato
  `YYYY-MM-DD`) ma non è portabile; se la ricerca di date in formato locale è importante, conviene
  convertire il termine o usare `DATE_FORMAT` (estensioni DQL come `beberlei/doctrineextensions`).
- Condizioni su relazioni *to-many* (es. "trattative con almeno un preventivo che contiene la
  parola"): `EXISTS (SELECT … WHERE sub.parent = t AND (…))`. Gli alias delle subquery devono
  essere unici in tutto il DQL: se ricerca, filtri e ordinamento usano subquery sulla stessa
  entità, usare alias diversi in ciascuna.

#### Ordinamento

- `sort` e `dir` sono **liste parallele**: la chiave *i* usa la direzione *i*; se `dir` ha meno
  elementi, usare l'ultima direzione disponibile (o `ASC`). Con `sortKeys` il client ripete già la
  direzione per ogni chiave.
- Ogni chiave della mappa può corrispondere a **più espressioni** (es. `['i.cognome', 'i.nome']`),
  ordinate nella stessa direzione.
- **Valori calcolati o condizionali** (es. denominazione sociale per le persone giuridiche,
  cognome per le persone fisiche): selezionarli come `… AS HIDDEN aliasSort` e ordinare per
  l'alias. Doctrine accetta in `ORDER BY` gli alias della select, non le espressioni.
- **Chiave finale univoca** (in genere l'id, nella stessa direzione dell'ultimo criterio), sempre:
  senza, a parità di valore l'ordine non è garantito e la paginazione può ripetere o saltare righe.
- **Ordinamento di default** lato server quando `sort` è assente o non valido, coerente con
  l'`initialSort` della tabella (che però, se impostato, viene comunque inviato).
- Ordinamento per un campo di una relazione *to-many* (es. una colonna di un subarray): una
  subquery `MIN()`/`MAX()` (in base alla direzione) selezionata come `HIDDEN`.

#### Paginazione

- Usare `start` (`setFirstResult`) e `perPage` (`setMaxResults`); `page` è ridondante e può essere
  omesso con `serverParams: { page: null }`.
- `perPage` ≤ 0 o assente: applicare un default, non restituire l'intera tabella.
- Pagina oltre l'ultima: restituire semplicemente `data` vuoto con i conteggi corretti; il
  componente richiede da sé l'ultima pagina disponibile.
- `setFirstResult`/`setMaxResults` con join *fetch* verso relazioni *to-many* limitano le righe SQL,
  non le entità: in quel caso serve il `Paginator` di Doctrine, oppure (preferibile) l'approccio
  descritto sotto.

#### Relazioni to-many

Quando ogni riga contiene un sotto-array (es. i preventivi di una trattativa), non includere la
relazione in join nella query principale: duplicherebbe le righe, falserebbe conteggi e
paginazione. Procedere invece in due passi:

1. query principale paginata, solo sull'entità radice e sulle relazioni *to-one*;
2. una seconda query per i soli id della pagina (`WHERE sub.parent IN (:ids)`), raggruppata in PHP
   per id del padre e aggiunta alle righe.

Filtri e ricerca sui figli si esprimono con `EXISTS`; i filtri sui figli selezionano i padri ma
non riducono il sotto-array (a meno che non sia esplicitamente richiesto).

#### Formato dei dati

- Preferire `select` di campi scalari + `getArrayResult()` all'idratazione di entità: più veloce e
  senza rischi di serializzare relazioni o campi riservati.
- Normalizzare le righe prima della risposta: date in ISO (`format('Y-m-d')` o
  `DATE_ATOM`), booleani come `true`/`false`, oggetti annidati se le colonne usano chiavi con il
  punto (`cliente.id`, `cliente.nome`).
- I nomi delle proprietà del JSON sono le `key` delle colonne: mantenerli stabili e, dove possibile,
  identici alle chiavi delle mappe di ricerca e ordinamento, così le nuove colonne funzionano senza
  modifiche lato client.
- Restituire solo i campi effettivamente usati dalla tabella (render, link, condizioni).

#### Filtri esterni alla tabella (`filterForm`)

Un form di filtro costruito liberamente nella pagina si collega alla tabella con il parametro `filterForm` (vedi [Form di filtro collegato](#filterform)): a ogni richiesta i suoi campi non vuoti vengono aggiunti alla query string, accanto ai parametri di paginazione, ordinamento e ricerca. Per il server sono normali parametri GET, non previsti dal protocollo della tabella: è l'azione a decidere come interpretarli.

Esempio di richiesta, con un form che contiene `stato`, `dal`, `al` e le checkbox `zone[]`:

```
GET /clienti-json?stato=attivo&dal=2025-01-01&zone[]=nord&zone[]=sud&page=1&start=0&perPage=25&sort=nome&dir=asc
```

Il metodo `applyFilters()` richiamato nell'azione di esempio:

```php
private function applyFilters(QueryBuilder $qb, Request $request): void
{
  $q = $request->query;

  // valore singolo da un elenco chiuso
  $stato = $q->getString('stato');
  if (in_array($stato, ['attivo', 'sospeso'], true)) {
    $qb->andWhere('c.stato = :f_stato')->setParameter('f_stato', $stato);
  }

  // date: validare il formato prima di usarle
  $dal = \DateTimeImmutable::createFromFormat('!Y-m-d', $q->getString('dal'));
  if ($dal) {
    $qb->andWhere('c.dataCreazione >= :f_dal')->setParameter('f_dal', $dal);
  }
  $al = \DateTimeImmutable::createFromFormat('!Y-m-d', $q->getString('al'));
  if ($al) {
    $qb->andWhere('c.dataCreazione < :f_al')->setParameter('f_al', $al->modify('+1 day'));
  }

  // checkbox / select multiple (`zone[]`): array, filtrato con una whitelist
  $zone = array_intersect($q->all('zone'), ['nord', 'centro', 'sud']);
  if ($zone) {
    $qb->andWhere('c.zona IN (:f_zone)')->setParameter('f_zone', $zone);
  }

  // booleano facoltativo: assente = nessun filtro, '0' = false
  if ($q->has('privato')) {
    $qb->andWhere('c.personaGiuridica = :f_pg')->setParameter('f_pg', !$q->getBoolean('privato'));
  }
}
```

Linee guida:

- **parametro assente = nessun filtro**: il componente non invia i campi vuoti, quindi `has()` distingue "nessuna scelta" da `0`/`false` quando questi sono valori validi;
- leggere i valori con i metodi tipizzati (`getString()`, `getInt()`, `getBoolean()`) e validarli; un valore non valido va ignorato, non deve produrre un errore 500;
- i campi multipli arrivano come array solo se il nome termina con `[]`: leggerli con `$request->query->all('nome')` (senza `[]`); senza le parentesi PHP conserva solo l'ultimo valore;
- valori sempre come parametri (`setParameter`); i valori che diventano **nomi** di campo o di colonna (es. un select "cerca in…") vanno tradotti con una whitelist, come `sort` e `searchFields`;
- nomi dei parametri con un prefisso (es. `f_`) per non collidere con quelli della query (ricerca `jt_s0`…, eventuali subquery);
- **conteggi**: applicare i filtri dopo il calcolo di `totRec` se l'info deve mostrare il totale generale (come nello schema sopra), prima se `totRec` deve essere il totale dell'insieme filtrato; in ogni caso prima di `filteredRec`;
- i campi del form non devono usare i nomi di `serverParams` (`page`, `start`, `perPage`, `sort`, `dir`, `search`, `searchFields` con i default): la tabella li sovrascriverebbe;
- il pulsante che ha inviato il form viene incluso se ha un `name` (es. `azione=esporta`): l'endpoint deve comunque rispondere con il JSON della tabella, per un'esportazione usare un'azione separata.

**Form generati con Symfony Form.** Symfony assegna ai campi un `name` con il prefisso del form type (es. `filtro_clienti[stato]`, `filtro_clienti[zone][]`): la query string contiene quindi questi nomi, e `$request->query->get('stato')` non trova nulla, quindi il filtro viene ignorato senza errori. L'opzione `id` passata a `form_row()` modifica solo l'attributo `id`, non il `name`. Le soluzioni sono due:

- eliminare il prefisso nel form type, così i campi arrivano come `stato`, `zone[]`…:

  ```php
  class FiltroClientiType extends AbstractType
  {
    // ...

    public function getBlockPrefix(): string
    {
      return '';
    }
  }
  ```

- mantenere il prefisso e leggere i valori come array: `$f = $request->query->all('filtro_clienti');` (poi `$f['stato'] ?? null`, con la stessa validazione).

Con il form generato da Symfony la query string può contenere anche altri parametri, che l'endpoint ignora: il `_token` CSRF, se è attivo sul form (per un form di filtro in GET si può disattivare con `'csrf_protection' => false` in `configureOptions()`), e il pulsante di submit, se ha un `name`.

**Tabelle client-side.** Con `filterForm` senza `serverSide` l'endpoint riceve solo i campi del form: applica i filtri e restituisce **tutte** le righe corrispondenti (nessuna paginazione, ricerca o ordinamento lato server), con `totRec` facoltativo.

### <a id="backend-helper"></a>Helper riutilizzabile

Un servizio che raccoglie le parti generiche; le mappe restano nel controller (o nel repository),
perché dipendono dalla query.

```php
<?php

namespace App\Service;

use Doctrine\ORM\QueryBuilder;
use Symfony\Component\HttpFoundation\Request;

/**
 * Supporto per gli endpoint server-side di <json-table>
 * (parametri con i nomi di default di `serverParams`)
 */
final class JsonTableHelper
{
  public function __construct(
    private int $defaultPerPage = 50,
    private int $maxPerPage = 500,
  ) {}

  public function count(QueryBuilder $qb, string $idField, bool $distinct = false): int
  {
    return (int) (clone $qb)
      ->select(sprintf('COUNT(%s%s)', $distinct ? 'DISTINCT ' : '', $idField))
      ->resetDQLPart('orderBy')
      ->getQuery()
      ->getSingleScalarResult();
  }

  /**
   * Ogni parola di `search` deve comparire in almeno uno dei campi di `searchFields`
   * presenti in `$map` (chiave client => espressione DQL); senza campi validi usa tutta la mappa
   * @param array<string, string> $map
   */
  public function applySearch(QueryBuilder $qb, Request $request, array $map): void
  {
    $words = preg_split('/\s+/u', trim((string) $request->query->get('search', '')), -1, PREG_SPLIT_NO_EMPTY);
    if (!$words) {
      return;
    }

    $requested = array_flip(array_filter(explode(',', (string) $request->query->get('searchFields', ''))));
    $fields = array_intersect_key($map, $requested) ?: $map;

    foreach ($words as $i => $word) {
      $param = 'jt_s' . $i;
      $qb
        ->andWhere(implode(' OR ', array_map(fn (string $f) => "$f LIKE :$param", $fields)))
        ->setParameter($param, '%' . addcslashes($word, '%_\\') . '%');
    }
  }

  /**
   * `sort` e `dir` sono liste parallele; ogni chiave di `$map` corrisponde a una o più
   * espressioni DQL (o alias HIDDEN). `$tieBreaker` rende stabile la paginazione
   * @param array<string, string[]> $map
   * @param array<string, 'ASC'|'DESC'> $default  ordinamento senza chiavi valide
   */
  public function applySort(QueryBuilder $qb, Request $request, array $map, string $tieBreaker, array $default = []): void
  {
    $keys = array_filter(explode(',', (string) $request->query->get('sort', '')));
    $dirs = array_map(
      fn (string $d) => strtolower(trim($d)) === 'desc' ? 'DESC' : 'ASC',
      explode(',', (string) $request->query->get('dir', ''))
    );

    $lastDir = 'ASC';
    $applied = false;
    foreach ($keys as $i => $key) {
      $lastDir = $dirs[$i] ?? $lastDir;
      foreach ($map[$key] ?? [] as $expr) {
        $qb->addOrderBy($expr, $lastDir);
        $applied = true;
      }
    }

    if (!$applied) {
      foreach ($default as $expr => $dir) {
        $qb->addOrderBy($expr, $dir);
        $lastDir = $dir;
      }
    }

    $qb->addOrderBy($tieBreaker, $lastDir);
  }

  public function paginate(QueryBuilder $qb, Request $request): QueryBuilder
  {
    $perPage = $request->query->getInt('perPage', $this->defaultPerPage);

    return $qb
      ->setFirstResult(max(0, $request->query->getInt('start', 0)))
      ->setMaxResults($perPage > 0 ? min($perPage, $this->maxPerPage) : $this->defaultPerPage);
  }
}
```

Se il progetto usa nomi diversi per i parametri (`serverParams`) o la
[modalità jQuery DataTables](#server-side-datatables), adattare la lettura dei
parametri nell'helper, lasciando invariato il resto; in quest'ultimo caso i flag `columns[i][searchable]`
e `columns[i][orderable]` vanno letti con `filter_var(…, FILTER_VALIDATE_BOOLEAN)`.

### <a id="backend-checklist"></a>Checklist

- [ ] accesso negato → risposta JSON con status 401/403, non redirect
- [ ] `sort` e `searchFields` filtrati con una whitelist; nessun nome di campo dal client nel DQL
- [ ] termine di ricerca diviso in parole, con escape di `%` e `_`, passato come parametro
- [ ] `totRec` prima di filtri e ricerca, `filteredRec` dopo; nessun `ORDER BY` nei conteggi
- [ ] `sort`/`dir` letti come liste parallele; valori calcolati come `HIDDEN`; chiave finale univoca
- [ ] `perPage` con default e massimo
- [ ] nessun join *to-many* nella query paginata; sotto-array caricati per gli id della pagina
- [ ] righe normalizzate (date ISO, booleani, oggetti annidati) con le `key` delle colonne
- [ ] filtri di pagina (`filterForm`): parametro assente = nessun filtro, valori tipizzati e validati, campi multipli con `[]`, nomi che non collidono con `serverParams`
- [ ] form di filtro generato con Symfony Form: `getBlockPrefix()` restituisce `''`, oppure i valori vengono letti con `$request->query->all('<prefisso>')`
- [ ] solo modalità jQuery DataTables: `columns[i][searchable]`/`[orderable]` letti con `filter_var(…, FILTER_VALIDATE_BOOLEAN)`, nomi delle colonne (`key`) verificati rispetto ai campi del backend

## <a id="eventi"></a>Eventi

[⬆︎ Torna all'indice](#indice)

Tutti vengono emessi sull'elemento con `bubbles: true`; `event.detail.jsonTable` è l'istanza.

| Evento | Quando | `event.detail` |
|---|---|---|
| `jt:ready` | al termine della costruzione e del primo rendering (nel microtask successivo, quindi un listener registrato subito dopo `init()` lo intercetta comunque) | `{ jsonTable }` |
| `jt:update` | dopo ogni cambio pagina, ordinamento o ricerca (anche via API), dopo il submit/reset del form di filtro e dopo `refresh()` | `{ jsonTable, reason }` con `reason` = `'page'`, `'sort'`, `'search'`, `'filter'` o `'refresh'` |
| `jt:stateload` | con [`stateSave`](#statesave), quando viene ripristinato uno stato salvato, prima della prima richiesta (annullabile) | `{ jsonTable, state }` |
| `jt:statesave` | con [`stateSave`](#statesave), prima di ogni salvataggio dello stato (annullabile; `state.extra` impostabile) | `{ jsonTable, state }` |

```javascript
jtable.addEventListener('jt:ready', e => console.log(e.detail.jsonTable.data));
jtable.addEventListener('jt:update', e => console.log(e.detail.reason, e.detail.jsonTable.state.page));
jtable.init({ jsonUrl: '/api/rows.json', cols: [...] });
```

## <a id="paginazione-tabella"></a>Paginazione

[⬆︎ Torna all'indice](#indice)

Con `perPage` > 0 (default 25) le righe vengono suddivise in pagine e sotto la tabella compare la
navigazione, centrata: pulsanti precedente/successivo (icone `paginationPrevIcon`/`paginationNextIcon`), la prima e l'ultima pagina e una finestra di `paginationButtons` (default 10) pagine consecutive. Con al massimo `paginationButtons` + 2 pagine vengono mostrate tutte.

Le pagine omesse tra la prima pagina e la finestra, e tra la finestra e l'ultima, sono sostituite da un pulsante "…" che fa scorrere la finestra di `paginationButtons` posizioni nella relativa direzione (senza superare la prima o l'ultima pagina), **senza cambiare pagina**: ad esempio, con 50 pagine e la finestra 2–11, "…" mostra le pagine 12–21. Quando il salto nasconderebbe una sola pagina, viene mostrata quella pagina al posto del pulsante "…".

Al cambio di pagina la finestra si sposta solo se necessario: resta ferma se la nuova pagina è già visibile, si sposta del minimo indispensabile per includerla altrimenti, e si accosta all'estremo quando si va alla prima o all'ultima pagina. Al primo rendering, o quando cambia il numero di pagine (ricerca, filtri), viene centrata sulla pagina corrente.

Nella sezione info, al centro tra il testo informativo e la ricerca, compare inoltre la **miniNav**, una navigazione rapida con due pulsanti, pagina precedente e successiva (stesse icone), collocabile anche altrove con lo slot `miniNav` del [template](#template) e disattivabile con `miniNav: false`. Il testo info riporta la pagina corrente e il numero di pagine (`labels.infoPages`).

Con più di due pagine, tra i due pulsanti della miniNav compare il numero di pagina, nella forma "12 / 50" (`labels.miniNavTotPages`; disattivabile con `miniNavInput: false`). Il numero si allarga da solo in base alle cifre (`field-sizing: content`) ed è modificabile (solo cifre): con invio o alla perdita del focus si va alla pagina digitata, limitata alla prima o all'ultima pagina se fuori intervallo.

Tutta l'area "12 / 50" fa anche da trigger di un popover con un elenco di al massimo 10 pagine suggerite: tutte fino a 10 pagine, altrimenti la prima, l'ultima e 8 intermedie distribuite in modo uniforme (es. con 20 pagine: 1, 3, 5, 7, 9, 12, 14, 16, 18, 20), con la pagina corrente evidenziata. Il popover si apre con un click su tutta l'area "12 / 50" oppure con le frecce (su/giù o sinistra/destra, con lo stesso comportamento): con le frecce si attiva la pagina corrente e le frecce successive spostano l'opzione attiva, l'unica evidenziata dal bordo (con il click la pagina corrente è indicata solo dallo sfondo). Invio va all'opzione attiva, Esc chiude il popover. Il popover si apre sotto il numero, oppure sopra con `miniNavPopoverPosition: 'top'`; se non c'è spazio, si apre dalla parte opposta (CSS anchor positioning). Il campo segue il pattern ARIA combobox (`role="combobox"` + `role="listbox"`, il focus resta sempre sul numero).

Tutta la navigazione è nascosta quando c'è una sola pagina. `perPage: 0` disattiva la paginazione (tutte le righe in un'unica pagina).

`goToPage(page)` cambia pagina via script; `state.page`/`state.totPages` riportano lo stato.

### <a id="paginazione-caption"></a>Caption e paginazione

La caption è mostrata **sotto la tabella**, nella barra `tableFooter`, su una riga propria sopra la
navigazione delle pagine (centrata), oppure sotto con `captionPosition: 'belowPagination'`; con `captionPosition: 'top'` è invece mostrata in cima al componente, sopra il blocco info. La caption non è un elemento
`<caption>` (che dovrebbe stare dentro la tabella e non potrebbe ospitare la navigazione senza
farla leggere come nome della tabella) ma un contenitore con id, collegato alla tabella tramite
`aria-labelledby`: il nome accessibile della tabella è quindi lo stesso di una `<caption>`.
Posizioni diverse si ottengono con gli slot `caption` e `pagination` del [template](#template).

## <a id="template"></a>Template

[⬆︎ Torna all'indice](#indice)

`template` definisce il contenuto del contenitore principale come array domBuilder, in cui gli
elementi `{ slot: 'nome' }` vengono sostituiti dalle parti predefinite:

| Slot | Contenuto |
|---|---|
| `caption` | solo la caption (se `caption` è impostata) |
| `infoSection` | sezione info completa (testo info + miniNav + input di ricerca, in riga) |
| `miniNav` | solo la miniNav, navigazione rapida pagina precedente/successiva e numero di pagina (se `miniNav` è true e `perPage` > 0) |
| `pagination` | solo la navigazione delle pagine (se `perPage` > 0) |
| `resultInfo` | solo il testo info |
| `search` | solo l'input di ricerca (se `search` è true) |
| `table` | wrapper + tabella (thead, tbody, tfoot) e barra `tableFooter` con caption e paginazione |

`caption` e `pagination` fanno parte della barra sotto la tabella dello slot `table`; se il
template li colloca esplicitamente altrove, vengono rimossi dalla barra (che sparisce se resta
vuota).

Il default `[{ slot: 'infoSection' }, { slot: 'table' }]` corrisponde alla struttura descritta
in [Struttura generata](#struttura). Esempio con ricerca e paginazione sopra la tabella
e info sotto:

```javascript
template: [
  { className: 'flex gap-2 mbe-sm', children: [{ slot: 'search' }, { slot: 'pagination' }] },
  { slot: 'table' },   // barra sotto la tabella con la sola caption
  { slot: 'resultInfo' }
]
```

Da `init()` è accettata anche una funzione `(parts, params) => array`, dove `parts` contiene le
parti predefinite (oggetti domBuilder) con le stesse chiavi degli slot. Gli slot non
riconosciuti vengono segnalati in console e ignorati.

## <a id="struttura"></a>Struttura generata

[⬆︎ Torna all'indice](#indice)

```html
<json-table>
  <section class="[wrapper] [classes.wrapper]">
    <div class="[caption] [classes.caption] [captionTop]" id="jt-1-caption">Utenti</div>  <!-- solo con captionPosition: 'top' (in alternativa a quella nella barra sotto la tabella) -->
    <div class="[infoOuter] [classes.infoOuter]">
      <div class="[info] [classes.info]">
        <div class="[resultInfo] [classes.resultInfo]" aria-live="polite">Righe 1–25 di 1.250 (pag. 1 di 50)</div>
        <div class="[miniNav] [classes.miniNav]" role="group" aria-label="Navigazione rapida tra le pagine">  <!-- solo se miniNav: true e perPage > 0; hidden con una sola pagina -->
          <ul class="[paginationList]">
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] [paginationArrow] btn-reset" data-page="prev" aria-label="Pagina precedente" disabled><svg ...></svg></button></li>
            <li class="[paginationItem] [miniNavPageItem]">  <!-- solo se miniNavInput: true; hidden con meno di tre pagine -->
              <div class="[miniNavPage]" style="anchor-name: --jt-mini-nav-1">
                <input type="text" class="[miniNavInput] [classes.miniNavInput]" inputmode="numeric" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="jt-mini-nav-pages-1" aria-label="Vai alla pagina" title="Vai alla pagina" value="12">
                <span class="[miniNavTotPages]">/ 50</span>
                <div class="[miniNavPopover] [classes.miniNavPopover]" id="jt-mini-nav-pages-1" popover="manual" role="listbox" aria-label="Pagine" data-position="bottom" style="position-anchor: --jt-mini-nav-1">
                  <div class="[miniNavOption]" role="option" id="jt-mini-nav-pages-1-1" data-page="1" aria-selected="false">1</div>
                  <!-- ... al massimo 10 opzioni -->
                </div>
              </div>
            </li>
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] [paginationArrow] btn-reset" data-page="next" aria-label="Pagina successiva"><svg ...></svg></button></li>
          </ul>
        </div>
        <div class="[search] [classes.search]">           <!-- solo se search: true -->
          <input type="search" class="form-control form-control-sm" ...>
        </div>
      </div>
    </div>
    <div class="[tableOuter]">
      <div class="[indicator]" aria-hidden="true" hidden>  <!-- hScrollIndicator (position 'top' o 'both'); hidden senza overflow orizzontale -->
        <div class="[track]"><div class="[thumb]"></div></div>
      </div>
      <div class="[tableWrapper] table-responsive">        <!-- classes.tableWrapper -->
        <table class="[table] table table-bordered" aria-labelledby="jt-1-caption">  <!-- classes.table; aria-labelledby solo se caption -->
          <thead>
            <tr>
              <th scope="col" data-key="name" data-sortable="true" class="[sortable] ..." data-jt-sort="asc" aria-sort="ascending">
                <button type="button" class="[sortBtn] btn-reset" title="Ordina ..." aria-label="Nome: Ordina ...">
                  <span class="[sortTitle]">Nome</span>
                  <span class="[sortIcon]" aria-hidden="true"><svg ...></svg></span>
                </button>
              </th>
              <th scope="col" data-key="active" class="text-center">Attivo</th>   <!-- non ordinabile -->
            </tr>
          </thead>
          <tbody>
            <tr data-jt-idx="0">
              <th scope="row" data-key="id" class="text-end text-numeric">1</th>  <!-- rowHeading -->
              <td data-key="name">Mario</td>
              <td data-key="active" class="[boolCell] [boolTrue]"><svg ...></svg></td>
            </tr>
            <!-- oppure, senza righe: -->
            <tr><td colspan="3" class="[empty] [classes.empty]">Nessun record trovato</td></tr>
          </tbody>
          <tfoot>                                          <!-- solo se tfoot: true -->
            <tr><td data-key="id"></td><td data-key="name">Totale</td>...</tr>
          </tfoot>
        </table>
      </div>
      <!-- div.[indicator] (hScrollIndicator con position 'bottom' o 'both') -->
      <div class="[tableFooter] [classes.tableFooter]">    <!-- solo se caption o perPage > 0 -->
        <div class="[caption] [classes.caption]" id="jt-1-caption">Utenti</div>   <!-- solo se caption -->
        <nav class="[pagination] [classes.pagination]" aria-label="Navigazione pagine">  <!-- solo se perPage > 0; hidden con una sola pagina -->
          <ul class="[paginationList]">
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset [paginationArrow]" data-page="prev" aria-label="Pagina precedente" disabled><svg ...></svg></button></li>
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset" data-page="1" aria-current="page" aria-label="Pagina 1, corrente">1</button></li>
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset" data-page="2" aria-label="Vai a pagina 2">2</button></li>
            <!-- ... pagine 3–11 (finestra di paginationButtons pulsanti) -->
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset [paginationJump]" data-jump="forward" data-window="12" aria-label="Mostra le pagine da 12 a 21">…</button></li>  <!-- data-jump="back" per lo scorrimento indietro -->
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset" data-page="50" aria-label="Vai a pagina 50">50</button></li>
            <li class="[paginationItem]"><button type="button" class="[paginationBtn] btn-reset [paginationArrow]" data-page="next" aria-label="Pagina successiva"><svg ...></svg></button></li>
          </ul>
        </nav>
      </div>
      <div class="[loader] [loaderOverlay] [classes.loader]" hidden>  <!-- solo se loader; visibile durante le richieste server-side -->
        <span class="spinner [classes.loaderSpinner]" aria-hidden="true"></span>  <!-- con loaderIcon: div.[loaderIcon] -->
        <span class="[loaderLabel]">Caricamento dati…</span>
      </div>
    </div>
  </section>
</json-table>
```

Le classi tra parentesi quadre sono quelle interne del CSS module. Nei `<th>` ordinabili
l'attributo `data-jt-sort` (`asc`/`desc`) è presente su tutte le colonne dei criteri di ordinamento attivi,
`aria-sort` (`ascending`/`descending`) solo su quella del criterio principale;
`title` e `aria-label` del pulsante descrivono l'azione del click successivo.

## <a id="custom-properties"></a>Custom properties CSS

[⬆︎ Torna all'indice](#indice)

Definite in `json-table.minimo.tokens.mjs` (namespace `--jt-*`):

| Proprietà | Default (token minimo) |
|---|---|
| `--jt-bool-false-color` | `{status.danger.color}` |
| `--jt-bool-icon-size` | `1.1em` |
| `--jt-bool-null-color` | `currentColor` |
| `--jt-bool-true-color` | `{status.success.color}` |
| `--jt-busy-opacity` | `.5` |
| `--jt-caption-color` | `{text.muted}` |
| `--jt-caption-font-size` | `{font.size.sm}` |
| `--jt-empty-color` | `{text.muted}` |
| `--jt-empty-padding-block` | `{size.sm}` |
| `--jt-info-color` | `{text.muted}` |
| `--jt-info-font-size` | `{font.size.sm}` |
| `--jt-info-gap` | `{size.sm}` |
| `--jt-info-outer-padding-block-end` | `{size.xs}` |
| `--jt-loader-backdrop-filter` | `none` (solo overlay, es. `blur(2px)`) |
| `--jt-loader-background-color` | `color-mix(in srgb, {body.background.color} 70%, transparent)` (solo overlay) |
| `--jt-loader-justify-content` | `flex-start` (solo overlay, posizione verticale dello spinner quando la richiesta non nasce da un click nella tabella: `flex-start`, `center`, `flex-end`) |
| `--jt-loader-padding-block` | `{size.md}` |
| `--jt-loader-spinner-color` | `{primary.100}` |
| `--jt-loader-spinner-size` | `{size.lg}` |
| `--jt-loader-spinner-stroke-width` | `2px` |
| `--jt-loader-z-index` | `2` (solo overlay) |
| `--jt-mini-nav-input-border-color` | `currentColor` (sottolineatura del numero di pagina) |
| `--jt-mini-nav-input-border-style` | `dotted` |
| `--jt-mini-nav-input-border-width` | `1px` |
| `--jt-mini-nav-input-focus-border-style` | `solid` (sottolineatura con il focus, al posto dell'outline) |
| `--jt-mini-nav-input-line-height` | `1` |
| `--jt-mini-nav-option-active-outline-color` | `{body.text.color}` (opzione attiva da tastiera) |
| `--jt-mini-nav-option-active-outline-offset` | `-2px` |
| `--jt-mini-nav-option-active-outline-width` | `2px` |
| `--jt-mini-nav-option-current-background-color` | `{jt.pagination.current.background.color}` |
| `--jt-mini-nav-option-current-font-weight` | `{jt.pagination.current.font.weight}` |
| `--jt-mini-nav-option-hover-background-color` | `{jt.pagination.hover.background.color}` |
| `--jt-mini-nav-option-min-width` | `{jt.pagination.btn.min-width}` |
| `--jt-mini-nav-option-padding-block` | `{jt.pagination.btn.padding.block}` |
| `--jt-mini-nav-option-padding-inline` | `{jt.pagination.btn.padding.inline}` |
| `--jt-mini-nav-option-radius` | `{jt.pagination.radius}` |
| `--jt-mini-nav-page-color` | `currentColor` (area del numero di pagina "12 / 50") |
| `--jt-mini-nav-page-font-size` | `{jt.pagination.font.size}` |
| `--jt-mini-nav-page-gap` | `.25em` (tra numero e totale) |
| `--jt-mini-nav-page-hover-background-color` | `{jt.pagination.hover.background.color}` |
| `--jt-mini-nav-page-line-height` | `{jt.pagination.line-height}` |
| `--jt-mini-nav-page-padding-block` | `{jt.pagination.btn.padding.block}` |
| `--jt-mini-nav-page-padding-inline` | `{jt.pagination.btn.padding.inline}` |
| `--jt-mini-nav-popover-background-color` | `{body.background.color}` |
| `--jt-mini-nav-popover-border-color` | `{jt.pagination.border.color}` |
| `--jt-mini-nav-popover-border-width` | `{jt.pagination.border.width}` |
| `--jt-mini-nav-popover-box-shadow` | `{box-shadow.base}` |
| `--jt-mini-nav-popover-color` | `{body.text.color}` |
| `--jt-mini-nav-popover-columns` | `5` (colonne della griglia delle pagine suggerite) |
| `--jt-mini-nav-popover-font-size` | `{jt.pagination.font.size}` |
| `--jt-mini-nav-popover-gap` | `{size.xxs}` |
| `--jt-mini-nav-popover-line-height` | `{jt.pagination.line-height}` |
| `--jt-mini-nav-popover-offset` | `{size.xxs}` (distanza dal numero di pagina) |
| `--jt-mini-nav-popover-padding` | `{size.xxs}` |
| `--jt-mini-nav-popover-radius` | `{jt.pagination.radius}` |
| `--jt-pagination-border-color` | `{table.border.color}` |
| `--jt-pagination-border-width` | `1px` |
| `--jt-pagination-btn-min-width` | `2.2em` |
| `--jt-pagination-btn-padding-block` | `{table.cell.padding.block}` |
| `--jt-pagination-btn-padding-inline` | `{table.cell.padding.inline}` |
| `--jt-pagination-current-background-color` | `{table.thead.background.color}` |
| `--jt-pagination-current-font-weight` | `{font.weight.semibold}` |
| `--jt-pagination-disabled-opacity` | `.5` |
| `--jt-pagination-font-size` | `{font.size.sm}` |
| `--jt-pagination-hover-background-color` | `{table.tbody.tr.hover-bg-color}` |
| `--jt-pagination-icon-size` | `1em` |
| `--jt-pagination-line-height` | `{table.cell.line-height}` |
| `--jt-pagination-radius` | `{radius.xxs}` |
| `--jt-search-max-width` | `20rem` |
| `--jt-sort-btn-line-height` | `{table.cell.line-height}` |
| `--jt-sort-btn-padding-block` | `{table.thead.padding.block}` |
| `--jt-sort-btn-padding-inline` | `{table.cell.padding.inline}` |
| `--jt-sort-icon-gap` | `.4em` |
| `--jt-sort-icon-none-opacity` | `.4` |
| `--jt-sort-icon-size` | `1em` |
| `--jt-table-footer-padding-block-start` | `{size.xs}` |
| `--jt-thead-hover-background-color` | `color-mix(in srgb, {table.thead.background.color} 90%, {accent})` |
| `--jt-wrapper-margin-block` | `{size.md}` |

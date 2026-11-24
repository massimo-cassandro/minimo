# <a id="indice"></a>Minimo Charts – grafici SVG

1. [Quick start](#quick-start)
    - 1.1 [Installazione delle dipendenze](#installazione)
    - 1.2 [Primo grafico](#primo-grafico)
    - 1.3 [Grafici disponibili](#grafici-disponibili)
2. [L'istanza `MinimoCharts`](#minimo-charts)
    - 2.1 [Parametri del costruttore](#minimo-charts-parametri)
    - 2.2 [Parametri condivisi (`setSharedParams` / `getSharedParams`)](#minimo-charts-shared)
3. [Comportamento comune](#comune)
    - 3.1 [Container e dimensioni](#comune-container)
    - 3.2 [Valore restituito: DOM o stringa SVG](#comune-return)
    - 3.3 [Container nascosti (tab, pannelli)](#comune-nascosti)
    - 3.4 [Gestione degli errori](#comune-errori)
    - 3.5 [Debug](#comune-debug)
    - 3.6 [Attributi svg.js](#comune-attributi)
4. [Parametri dei grafici con assi (`barsChart`, `hBarsChart`, `linesChart`)](#assi)
    - 4.1 [Dati e scala](#assi-dati)
    - 4.2 [Assi, ticks e griglia](#assi-assi)
    - 4.3 [Etichette e titoli](#assi-etichette)
    - 4.4 [Formattazione delle etichette (`yLabelFormatter`)](#assi-formatter)
5. [`barsChart` – barre verticali](#bars)
    - 5.1 [Parametri specifici](#bars-parametri)
    - 5.2 [Esempio](#bars-esempio)
6. [`hBarsChart` – barre orizzontali](#hbars)
    - 6.1 [Nomi dei parametri e orientamento](#hbars-nomi)
    - 6.2 [Esempio](#hbars-esempio)
7. [`linesChart` – linee](#lines)
    - 7.1 [Parametri specifici](#lines-parametri)
    - 7.2 [Esempio](#lines-esempio)
8. [Legenda](#legenda)
9. [Tooltip](#tooltip)
    - 9.1 [Parametri](#tooltip-parametri)
    - 9.2 [Etichette di categoria estese (`tooltipXLabels`)](#tooltip-xlabels)
    - 9.3 [Funzionamento e limiti](#tooltip-limiti)
10. [`goalChart` – grafico obiettivo](#goal)
    - 10.1 [Parametri](#goal-parametri)
    - 10.2 [Altezza: `height` e `chartHeight`](#goal-altezza)
    - 10.3 [Esempio](#goal-esempio)
11. [Colori](#colori)
12. [Font e testi](#font)
13. [Uso con Node](#node)
    - 13.1 [Creazione dell'svg con `svgdom`](#node-svgdom)
    - 13.2 [Testi convertiti in tracciati (`textToPath`)](#node-texttopath)
14. [Parametri deprecati](#deprecati)
15. [Problemi noti](#problemi-noti)

---

**Minimo Charts** genera grafici SVG a partire da array di valori numerici, sia nel browser (il grafico viene aggiunto a un elemento della pagina) sia con Node (il codice SVG viene restituito come stringa, ad esempio per salvarlo su disco o inserirlo in un PDF). Il disegno è affidato a [svg.js](https://svgjs.dev/), dichiarato come peer dependency facoltativa di minimo.

Ogni grafico è una funzione indipendente (`barsChart`, `hBarsChart`, `linesChart`, `goalChart`) che riceve come primo argomento un'istanza di `MinimoCharts` (impostazioni condivise: colori, font, modalità di creazione dell'svg) e come secondo un oggetto di parametri. Le funzioni sono importabili singolarmente, quindi il codice è tree-shakeable: nel bundle finiscono solo i grafici effettivamente usati.

## <a id="quick-start"></a>Quick start

[⬆︎ Torna all'indice](#indice)

### <a id="installazione"></a>Installazione delle dipendenze

Nessuna di queste librerie viene installata automaticamente con minimo:

```bash
# sempre necessario (browser e Node)
npm install -S @svgdotjs/svg.js

# solo per l'uso con Node: fornisce window e document a svg.js
npm install -S svgdom

# solo per l'uso con Node, e solo se si attiva `textToPath` (testi convertiti in tracciati)
npm install -S opentype.js
```

`opentype.js` viene caricato con un import dinamico solo quando `textToPath` è attivo, quindi nel browser non serve.

### <a id="primo-grafico"></a>Primo grafico

[⬆︎ Torna all'indice](#indice)

```html
<div id="vendite" style="height: 320px"></div>
```

```javascript
import { MinimoCharts, barsChart } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts();

barsChart(chartInstance, {
  container: '#vendite',
  values: [
    [1200, 1850, 900, 2400],   // serie 1
    [1000, 1600, 1300, 2100],  // serie 2
  ],
  xLabels: ['T1', 'T2', 'T3', 'T4'],
  legenda: { items: [{ text: '2025' }, { text: '2026' }] },
  tooltip: true,
});
```

Con `width: null` (default) il grafico occupa tutta la larghezza del container; l'altezza di default è 300 px, oppure quella del container se si passa `height: null`.

### <a id="grafici-disponibili"></a>Grafici disponibili

[⬆︎ Torna all'indice](#indice)

| Funzione | Descrizione |
|---|---|
| `barsChart` | Barre verticali raggruppate per categoria, una serie per ogni sub-array di `values`; gestisce i valori negativi |
| `hBarsChart` | Come `barsChart`, con assi invertiti: categorie a sinistra, valori in basso |
| `linesChart` | Una linea (con punti) per ogni sub-array di `values` |
| `goalChart` | Triangolo orizzontale che mostra il raggiungimento di un obiettivo, con cursore sul valore corrente |

Tutti sono esportati da `@massimo-cassandro/minimo/charts`, insieme a `MinimoCharts`. Altri grafici della versione precedente (`ratingDisplay`, `pie`, `signalBars`, `radialBars`, ...) sono in fase di riscrittura e non ancora esportati.

## <a id="minimo-charts"></a>L'istanza `MinimoCharts`

[⬆︎ Torna all'indice](#indice)

`MinimoCharts` contiene le impostazioni condivise da tutti i grafici che la ricevono: in un'applicazione ne basta normalmente una sola, creata all'avvio e passata a ogni grafico.

```javascript
import { MinimoCharts } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts({
  defaults: {
    colors: ['#2387e2', '#fc1484', '#f5a623'],
    font: { family: 'Inter, sans-serif', size: 12, fill: '#333' },
  },
});
```

### <a id="minimo-charts-parametri"></a>Parametri del costruttore

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `defaults.colors` | `string[]` | i colori di [`default_colors`](#colori) | Colori delle serie di dati, usati nell'ordine dai grafici che non impostano `data_colors` |
| `defaults.font` | `ChartFontAttrs` | `{ size: 14, weight: 400, fill: '#999' }` | Attributi font di base, uniti a quelli indicati (vedi [Font e testi](#font)) |
| `debug` | `boolean` | `false` | Aggiunge la classe `debug` a tutti gli svg creati |
| `createSvgCanvas` | `function` | `createSvgCanvas` | Funzione che crea l'svg radice; per Node va passata `createSvgCanvasNode` (vedi [Uso con Node](#node)) |
| `textToPath` | `boolean` | `false` | Converte i testi in tracciati (solo Node, richiede `opentype.js` e i parametri `*FontFilePath` dei grafici) |

Le proprietà `defaults`, `debug`, `textToPath` e `createSvgCanvas` restano accessibili (e modificabili) sull'istanza dopo la creazione.

### <a id="minimo-charts-shared"></a>Parametri condivisi (`setSharedParams` / `getSharedParams`)

[⬆︎ Torna all'indice](#indice)

L'istanza mette a disposizione un semplice contenitore chiave/valore, utile per condividere dati tra più grafici o tra il codice che li prepara:

```javascript
chartInstance.setSharedParams('anno', 2026);
chartInstance.getSharedParams('anno'); // → 2026 (undefined se assente)
```

## <a id="comune"></a>Comportamento comune

[⬆︎ Torna all'indice](#indice)

### <a id="comune-container"></a>Container e dimensioni

`container` accetta un selettore CSS o un elemento DOM. Per i grafici con assi:

- `width` (default `null`): se null viene usata la larghezza del container (`clientWidth`)
- `height` (default `300`): se impostata a `null` viene usata l'altezza del container (`clientHeight`)
- se una delle due dimensioni non è impostata né ricavabile dal container, il grafico non viene disegnato e l'errore viene registrato in console

Il padding del container rientra nelle dimensioni misurate: è preferibile non impostarlo e, se serve spazio attorno al grafico, usare il parametro `padding`.

L'svg è creato con il solo `viewBox` (senza `width`/`height`), quindi si adatta in scala alla larghezza del container. Per un ridimensionamento "vero" (ricalcolo di etichette e spaziature) il grafico va ricreato, svuotando prima il container.

### <a id="comune-return"></a>Valore restituito: DOM o stringa SVG

[⬆︎ Torna all'indice](#indice)

Tutte le funzioni sono asincrone e restituiscono una `Promise`:

- con `container` impostato il grafico viene aggiunto al container e la promise risolve `undefined`
- con `container: null` la promise risolve il codice SVG come stringa (in questo caso `width` e `height` sono obbligatori)

```javascript
const svgString = await linesChart(chartInstance, {
  container: null,
  width: 600,
  height: 300,
  values: [[10, 20, 15, 30]],
  legenda: null,
});

document.querySelector('#preview').innerHTML = svgString;
```

Nel browser, anche con `container: null`, `createSvgCanvas` di default richiede un container: la modalità stringa è pensata per Node (vedi [Uso con Node](#node)).

### <a id="comune-nascosti"></a>Container nascosti (tab, pannelli)

[⬆︎ Torna all'indice](#indice)

Se al momento della chiamata il container non ha dimensioni (es. `display: none` dentro un tab non attivo) e `width`/`height` non sono stati impostati, il grafico attende che il container diventi visibile (tramite `ResizeObserver`) e viene disegnato in quel momento. L'attesa non ha timeout: se il container non torna mai visibile, la promise resta in sospeso. Con `debug: true` l'inizio dell'attesa viene segnalato in console.

### <a id="comune-errori"></a>Gestione degli errori

[⬆︎ Torna all'indice](#indice)

I grafici non lanciano eccezioni: in caso di errore (parametri non validi, `values` non numerici, dimensioni mancanti) il problema viene registrato in console (`MinimoCharts / bars → ...`) e la promise risolve `undefined`.

### <a id="comune-debug"></a>Debug

[⬆︎ Torna all'indice](#indice)

Con `debug: true` (nei parametri del grafico) gli elementi principali ricevono un attributo `data-debug-info` che ne descrive il ruolo (`Gruppo barre`, `value: 1200`, `Legenda`, ...), utile per ispezionare l'svg nel devtools. Con `debug: true` nel grafico o nell'istanza l'svg riceve anche la classe `debug`.

### <a id="comune-attributi"></a>Attributi svg.js

[⬆︎ Torna all'indice](#indice)

I parametri `*Attrs` riferiti a forme (linee, aree, cursori) sono oggetti di attributi svg.js, cioè attributi SVG con il loro nome originale:

```javascript
{
  stroke: '#414141',
  'stroke-width': 1,
  'shape-rendering': 'crispEdges',
  class: 'mio-asse'
}
```

I valori possono essere anche custom properties CSS (es. `fill: 'var(--rosso)'`), che verranno risolte dal browser; non hanno ovviamente effetto nei file SVG generati con Node.

`svgAttrs` aggiunge attributi all'elemento `<svg>` radice (classe, `role`, `aria-label`, ...).

## <a id="assi"></a>Parametri dei grafici con assi (`barsChart`, `hBarsChart`, `linesChart`)

[⬆︎ Torna all'indice](#indice)

I tre grafici condividono la stessa costruzione di assi, griglia, etichette, legenda e tooltip, e quindi gran parte dei parametri. I parametri specifici sono descritti nelle sezioni dei singoli grafici. Le descrizioni di questa sezione si riferiscono all'orientamento di `barsChart` e `linesChart` (categorie in basso, valori a sinistra): per `hBarsChart` vedi [Nomi dei parametri e orientamento](#hbars-nomi).

Parametri generali:

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `container` | `string\|HTMLElement\|null` | `null` | Container del grafico; se null viene restituito il codice SVG |
| `width` | `number\|null` | `null` | Larghezza in px; se null quella del container |
| `height` | `number\|null` | `300` | Altezza in px; se null quella del container |
| `svgAttrs` | `Object` | `{}` | Attributi dell'elemento svg |
| `padding` | `number` | `10` | Spazio extra attorno al bordo |
| `debug` | `boolean` | `false` | Vedi [Debug](#comune-debug) |
| `legenda` | `Object` | `{}` | Vedi [Legenda](#legenda) |
| `tooltip`, `tooltipXLabels`, `tooltipValueFormatter`, `tooltipAttrs` | | | Vedi [Tooltip](#tooltip) |

### <a id="assi-dati"></a>Dati e scala

[⬆︎ Torna all'indice](#indice)

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `values` | `Array<Array<number\|null>>` | `[]` | **Obbligatorio.** Array di array: ogni sub-array è una serie, i valori con lo stesso indice appartengono alla stessa categoria. I valori `null` non vengono disegnati |
| `xLabels` | `Array<string\|number>` | `[]` | Etichette di categoria, una per ogni indice dei sub-array |
| `max_value` | `number\|null` | `null` | Massimo dell'asse dei valori; se null viene calcolato dai dati |
| `min_value` | `number\|null` | `null` | Minimo dell'asse dei valori; se null viene calcolato dai dati (per le barre: 0 se i valori sono tutti positivi) |
| `stepY_count` | `number` | `4` | Numero di suddivisioni dell'asse dei valori; può variare se i valori attraversano lo zero, perché lo zero cada su un tick |
| `data_colors` | `string[]\|null` | `null` | Colori delle serie, nell'ordine; se null quelli dell'istanza |

Se `values` contiene elementi che non sono array, o valori non numerici, il grafico non viene disegnato.

Il calcolo automatico di massimo e minimo usa i valori effettivi, quindi le etichette dell'asse possono risultare poco "tonde": per un risultato più leggibile conviene arrotondarli e passarli esplicitamente.

```javascript
const flat = values.flat();
const max_value = Math.ceil(Math.max(0, ...flat) / 1000) * 1000;
const min_value = Math.floor(Math.min(0, ...flat) / 1000) * 1000;

linesChart(chartInstance, { container: '#chart', values, max_value, min_value, legenda: null });
```

### <a id="assi-assi"></a>Assi, ticks e griglia

[⬆︎ Torna all'indice](#indice)

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `axisAttrs` | `Object` | linee `#999`, spessore 2 | Attributi svg.js delle linee degli assi |
| `ticksAttrs` | `Object` | linee `#999`, spessore 1 | Attributi svg.js dei ticks |
| `ticksLength` | `number` | `8` | Lunghezza dei ticks in px |
| `showXgrid` | `boolean` | `false` (bars), `true` (lines) | Griglia verticale, in corrispondenza dei ticks dell'asse delle categorie |
| `showYgrid` | `boolean` | `true` | Griglia orizzontale, in corrispondenza dei ticks dell'asse dei valori |
| `gridLinesAttrs` | `Object` | linee `#999`, spessore 1 | Attributi svg.js delle linee della griglia |

Gli attributi di default delle linee includono `'shape-rendering': 'crispEdges'`, `'stroke-linecap': 'round'` e `fill: 'none'`; un oggetto passato sostituisce interamente quello di default (non viene unito), quindi conviene riportare tutti gli attributi necessari.

### <a id="assi-etichette"></a>Etichette e titoli

[⬆︎ Torna all'indice](#indice)

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `xAxisLabelHeight` | `number` | `50` | Altezza dell'area delle etichette in basso |
| `yAxisLabelWidth` | `number` | `60` | Larghezza dell'area delle etichette a sinistra |
| `xLabelAttrs` | `ChartFontAttrs` | `{ size: 14, weight: 400, fill: '#999' }` | Font delle etichette di categoria |
| `xLabelFontFilePath` | `string\|null` | `null` | File del font delle etichette di categoria (solo `textToPath`) |
| `yLabelAttrs` | `ChartFontAttrs` | `{ size: 14, weight: 400, fill: '#999' }` | Font delle etichette dei valori |
| `yLabelFontFilePath` | `string\|null` | `null` | File del font delle etichette dei valori (solo `textToPath`) |
| `yLabelFormatter` | `function` | migliaia con suffisso K | Vedi [sotto](#assi-formatter) |
| `xAxisTitle` | `string\|null` | `null` | Titolo dell'asse in basso |
| `xAxisTitleAttrs` | `ChartFontAttrs` | `{ size: 18, weight: 400, fill: '#999' }` | Font del titolo in basso |
| `xAxisTitleFontFilePath` | `string\|null` | `null` | File del font del titolo in basso (solo `textToPath`) |
| `yAxisTitle` | `string\|null` | `null` | Titolo dell'asse a sinistra |
| `yAxisTitleAttrs` | `ChartFontAttrs` | `{ size: 18, weight: 400, fill: '#999' }` | Font del titolo a sinistra |
| `yAxisTitleFontFilePath` | `string\|null` | `null` | File del font del titolo a sinistra (solo `textToPath`) |

Con etichette lunghe o valori formattati in modo esteso, `yAxisLabelWidth` e `xAxisLabelHeight` vanno aumentati: lo spazio non viene calcolato in base al testo.

### <a id="assi-formatter"></a>Formattazione delle etichette (`yLabelFormatter`)

[⬆︎ Torna all'indice](#indice)

Funzione che riceve il valore di ogni tick dell'asse dei valori e restituisce il testo da mostrare. Quella di default divide per mille, arrotonda per eccesso e aggiunge il suffisso ` K` (es. `2400` → `3 K`): adatta a importi in migliaia, da sostituire negli altri casi.

```javascript
// numeri interi in formato italiano
yLabelFormatter: value => value.toLocaleString('it-IT', { maximumFractionDigits: 0 }),

// valuta
yLabelFormatter: value => value.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }),

// percentuali (valori 0–100)
yLabelFormatter: value => `${value}%`,
```

## <a id="bars"></a>`barsChart` – barre verticali

[⬆︎ Torna all'indice](#indice)

Barre verticali: categorie sull'asse X, valori sull'asse Y. Le barre con lo stesso indice nei diversi sub-array di `values` sono affiancate nello stesso gruppo di categoria, nell'ordine delle serie. Le barre partono dalla linea dello zero: i valori negativi scendono verso il basso, con gli angoli arrotondati sul lato lontano dallo zero.

### <a id="bars-parametri"></a>Parametri specifici

Oltre a quelli [comuni ai grafici con assi](#assi):

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `barsGap` | `number` | `5` | Spazio tra le barre dello stesso gruppo |
| `seriesGap` | `number` | `10` | Spazio tra un gruppo di categoria e l'altro |
| `barsCornerRadius` | `number` | `6` | Raggio degli angoli sul lato lontano dallo zero; ridotto automaticamente se supera metà dello spessore della barra |

Lo spessore delle barre è calcolato in base allo spazio disponibile per ogni categoria, sottraendo `seriesGap` e i `barsGap`: con molte serie o molte categorie conviene ridurre questi valori. La legenda è **obbligatoria** (`legenda.items`, vedi [Legenda](#legenda)).

### <a id="bars-esempio"></a>Esempio

[⬆︎ Torna all'indice](#indice)

```javascript
import { MinimoCharts, barsChart } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts();

await barsChart(chartInstance, {
  container: '#bilancio',
  height: 360,
  values: [
    [12500, 14200, -3100, 9800],   // ricavi
    [10100, 11800, 4300, 7600],    // costi
  ],
  xLabels: ['Gen', 'Feb', 'Mar', 'Apr'],
  legenda: { items: [{ text: 'Ricavi' }, { text: 'Costi' }] },
  data_colors: ['#167bac', '#af373e'],
  barsCornerRadius: 4,
  yAxisTitle: 'Euro',
  yAxisLabelWidth: 80,
  yLabelFormatter: value => value.toLocaleString('it-IT'),
  tooltip: true,
  tooltipXLabels: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile'],
  tooltipValueFormatter: value => value.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }),
});
```

## <a id="hbars"></a>`hBarsChart` – barre orizzontali

[⬆︎ Torna all'indice](#indice)

Analogo di `barsChart` con assi invertiti: categorie sull'asse verticale (a sinistra, dall'alto verso il basso), valori sull'asse orizzontale (in basso). Accetta gli stessi parametri di `barsChart`, con gli stessi default.

### <a id="hbars-nomi"></a>Nomi dei parametri e orientamento

Per mantenere la compatibilità con `barsChart`, i parametri conservano gli stessi nomi, ma il loro significato va letto così:

| Parametri | Si riferiscono a |
|---|---|
| `xLabels`, `xLabelAttrs`, `xLabelFontFilePath`, `showXgrid`, `tooltipXLabels` | **categorie** (asse verticale, a sinistra) |
| `stepY_count`, `yLabelAttrs`, `yLabelFontFilePath`, `yLabelFormatter`, `showYgrid`, `min_value`, `max_value` | **valori** (asse orizzontale, in basso) |
| `xAxisTitle*`, `xAxisLabelHeight` | **posizione** in basso (asse dei valori) |
| `yAxisTitle*`, `yAxisLabelWidth` | **posizione** a sinistra (asse delle categorie) |

In pratica: `x`/`y` nei nomi di etichette, griglia e scala indicano il ruolo (categorie/valori), mentre `xAxis*`/`yAxis*` indicano la posizione. Con etichette di categoria lunghe va aumentato `yAxisLabelWidth`. `showXgrid` (default `false`) disegna quindi una griglia orizzontale, `showYgrid` (default `true`) una griglia verticale.

### <a id="hbars-esempio"></a>Esempio

[⬆︎ Torna all'indice](#indice)

```javascript
import { MinimoCharts, hBarsChart } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts();

await hBarsChart(chartInstance, {
  container: '#regioni',
  height: 400,
  values: [[320, 210, 180, 95, 60]],
  xLabels: ['Lombardia', 'Lazio', 'Campania', 'Veneto', 'Puglia'], // a sinistra
  yAxisLabelWidth: 110,
  xAxisTitle: 'Iscritti', // titolo in basso (asse dei valori)
  legenda: { items: [{ text: 'Iscritti 2026' }] },
  yLabelFormatter: value => value.toLocaleString('it-IT'), // etichette in basso
  tooltip: true,
});
```

## <a id="lines"></a>`linesChart` – linee

[⬆︎ Torna all'indice](#indice)

Una linea per ogni sub-array di `values`, con un punto (cerchio) per ogni valore. Le linee sono disegnate nell'ordine dell'array: l'ultima serie è in primo piano. I valori `null` vengono ignorati (la linea unisce i punti adiacenti validi).

### <a id="lines-parametri"></a>Parametri specifici

Oltre a quelli [comuni ai grafici con assi](#assi):

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `data_lines_attrs` | `Object\|Object[]` | `{ ..., 'stroke-width': 2 }` | Attributi svg.js delle linee. Se è un array, ogni elemento si applica alla linea con lo stesso indice; se è un oggetto ne viene letto solo `stroke-width` (vedi [Problemi noti](#problemi-noti)). Il colore (`stroke`) è sempre ricavato da `data_colors` |
| `data_lines_widths` | `Array<number\|null>\|null` | `null` | Spessori delle singole linee, per indice; `null`/`undefined` → `data_lines_attrs['stroke-width']` (o 1) |
| `data_points_attrs` | `Object` | `{ r: 4 }` | Attributi dei cerchi sui punti (non impostare `cx`/`cy`). `r` può essere un numero o un array di raggi per indice di linea; il riempimento è il colore della linea |
| `addValuesTitle` | `boolean` | `true` | Attributo `data-title` sui punti: **al momento non attivo**, superato dai [tooltip](#tooltip) |

Con `linesChart` la legenda è facoltativa: `legenda: null` la omette.

### <a id="lines-esempio"></a>Esempio

[⬆︎ Torna all'indice](#indice)

```javascript
import { MinimoCharts, linesChart } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts();

await linesChart(chartInstance, {
  container: '#andamento',
  height: 320,
  values: [
    [1050, 1400, -3450, 1230, 1450, 1203],
    [1600, 1404, 3106, 3085, -1730, 2405],
    [1765, 3407, 1598, 3555, -4416, -1051],
  ],
  xLabels: ['G', 'F', 'M', 'A', 'M', 'G'],
  legenda: { items: [{ text: 'Serie 1' }, { text: 'Serie 2' }, { text: 'Serie 3' }] },
  stepY_count: 5,
  max_value: 4000,
  min_value: -5000,
  data_points_attrs: { r: [4, 4, 6] },   // punti più grandi per la terza linea
  data_lines_widths: [null, null, 4],     // terza linea più spessa
  yLabelFormatter: value => value.toLocaleString('it-IT'),
  tooltip: true,
  tooltipXLabels: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno'],
});
```

## <a id="legenda"></a>Legenda

[⬆︎ Torna all'indice](#indice)

I grafici con assi costruiscono la legenda in alto, centrata, a partire dall'oggetto `legenda`. Basta indicare il testo delle voci, una per serie, nello stesso ordine di `values`: forma e colore vengono ricavati automaticamente (cerchi colorati per le barre, segmenti di linea con gli stessi attributi delle linee dati per `linesChart`).

```javascript
legenda: {
  items: [{ text: 'Ricavi' }, { text: 'Costi' }],
}
```

Se le voci non stanno su una riga vanno a capo; ogni riga è centrata.

| Chiave | Tipo | Default | Descrizione |
|---|---|---|---|
| `items` | `Array<{ text: string }>` | | **Obbligatorio** (se la legenda è presente). Voci della legenda, una per serie |
| `height` | `number` | `20` | Altezza di ogni riga |
| `elements_gap` | `number` | `25` | Spazio orizzontale tra le voci |
| `rows_gap` | `number` | `8` | Spazio verticale tra le righe |
| `circles_radius` | `number` | `20` | Dimensione dei cerchi (bars/hbars); nonostante il nome corrisponde al diametro |
| `lines_width` | `number` | `20` | Lunghezza dei segmenti (lines) |
| `fontAttrs` | `ChartFontAttrs` | `{ fill: '#333', size: 14, weight: 400 }` | Font dei testi |
| `fontFilePath` | `string\|null` | `null` | File del font (solo `textToPath`) |

Note:

- con `barsChart` e `hBarsChart` la legenda è sempre mostrata e `items` è obbligatorio; con `linesChart` si può omettere con `legenda: null`
- in `linesChart` le voci compaiono in ordine inverso rispetto a `values`, così che la prima voce corrisponda alla linea in primo piano

## <a id="tooltip"></a>Tooltip

[⬆︎ Torna all'indice](#indice)

`barsChart`, `hBarsChart` e `linesChart` possono mostrare, al passaggio del puntatore su una barra o un punto, un tooltip con il valore e uno con l'etichetta di categoria, sovrapposto a quella dell'asse.

### <a id="tooltip-parametri"></a>Parametri

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `tooltip` | `boolean` | `false` | Attiva i tooltip su barre e punti |
| `tooltipXLabels` | `Array<string\|number>\|null\|false` | `null` | Testo del tooltip di categoria: se null quello di `xLabels`, con `false` il tooltip di categoria non viene mostrato. Vedi [sotto](#tooltip-xlabels) |
| `tooltipValueFormatter` | `(value, seriesIdx, categoryIdx) => string\|number\|null` | `value.toLocaleString('it-IT')` | Testo del tooltip del valore; se restituisce `null` o `''` il tooltip del valore non viene mostrato |
| `tooltipAttrs` | `TooltipAttrs` | `{}` | Aspetto dei tooltip, unito ai default (vedi tabella seguente) |

Chiavi di `tooltipAttrs`:

| Chiave | Default | Descrizione |
|---|---|---|
| `fill` | `'#111'` | Colore di sfondo |
| `radius` | `4` | Raggio degli angoli |
| `paddingX` | `8` | Spazio orizzontale tra testo e bordo |
| `paddingY` | `4` | Spazio verticale tra testo e bordo |
| `offset` | `8` | Distanza del tooltip del valore dal punto o dalla barra |
| `fontAttrs` | `{ size: 14, weight: 400, fill: '#fff' }` | Font del testo (unito ai default) |
| `fontFilePath` | `null` | File del font (solo `textToPath`) |

`tooltipValueFormatter` riceve anche l'indice della serie e della categoria, utile per testi più ricchi:

```javascript
const serie = ['Ricavi', 'Costi'];

tooltipValueFormatter: (value, seriesIdx) =>
  `${serie[seriesIdx]}: ${value.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}`,
```

### <a id="tooltip-xlabels"></a>Etichette di categoria estese (`tooltipXLabels`)

[⬆︎ Torna all'indice](#indice)

Utile quando `xLabels` contiene etichette abbreviate (es. le iniziali dei mesi) e si vuole mostrare il testo completo:

```javascript
xLabels: ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'],
tooltipXLabels: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
```

Se `tooltipXLabels` è un array, il tooltip di categoria compare anche al passaggio del puntatore sull'etichetta dell'asse, **anche con `tooltip: false`**: si può quindi usare da solo, senza tooltip sui valori.

### <a id="tooltip-limiti"></a>Funzionamento e limiti

[⬆︎ Torna all'indice](#indice)

I tooltip sono realizzati solo con SVG e CSS, senza listener JavaScript: all'svg viene aggiunto un tag `<style>` con una regola `:hover`, e un gruppo `.mc-tooltip-layer` in primo piano che contiene, per ogni valore, un gruppo `.mc-tooltip` con un'area sensibile trasparente (`.mc-tooltip-hit`) e i tooltip (`.mc-tooltip-box`). Per questo funzionano anche con il codice SVG restituito come stringa e inserito nella pagina in seguito (inline).

Limiti:

- con un svg caricato tramite `<img>` (o come `background-image`) la regola `:hover` non ha effetto
- funzionano solo con il puntatore (mouse): sui dispositivi touch il comportamento dipende dal browser
- i tooltip sono mantenuti entro i limiti dell'svg; il tooltip del valore resta nell'area del grafico, senza coprire le etichette di categoria

Le classi `.mc-tooltip*` possono essere usate dal CSS della pagina per piccoli ritocchi (es. la durata della transizione).

## <a id="goal"></a>`goalChart` – grafico obiettivo

[⬆︎ Torna all'indice](#indice)

Un triangolo rettangolo disposto orizzontalmente, che cresce da sinistra verso destra, rappresenta l'obiettivo (`goalValue`); un cursore triangolare sotto il grafico indica il valore corrente (`currentValue`). Facoltativamente, la porzione di obiettivo non ancora raggiunta viene evidenziata con attributi diversi, ed è possibile mostrare il valore corrente sotto il cursore e un'etichetta ruotata sul lato destro.

### <a id="goal-parametri"></a>Parametri

| Parametro | Tipo | Default | Descrizione |
|---|---|---|---|
| `goalValue` | `number` | | **Obbligatorio.** Valore dell'obiettivo |
| `currentValue` | `number` | `0` | Valore corrente; il cursore non supera mai `goalValue` |
| `container` | `string\|HTMLElement\|null` | `null` | Container del grafico; se null viene restituito il codice SVG |
| `width` | `number\|null` | `null` | Larghezza in px; se null quella del container. Lo spazio dell'etichetta destra viene sottratto |
| `height` | `number\|null` | `null` | Altezza totale dell'svg (vedi [sotto](#goal-altezza)) |
| `chartHeight` | `number\|null` | `80` | Altezza del solo triangolo, usata se `height` è null |
| `svgAttrs` | `Object` | `{}` | Attributi dell'elemento svg |
| `debug` | `boolean` | `false` | Vedi [Debug](#comune-debug) |
| `showMissingGoalArea` | `boolean` | `true` | Evidenzia la porzione non raggiunta con `missingGoalAttrs` |
| `goalAreaAttrs` | `Object` | `{ fill: '#ddd', stroke: '#999', 'stroke-width': 1 }` | Attributi svg.js del triangolo dell'obiettivo |
| `missingGoalAttrs` | `Object` | `{ fill: '#f17575', stroke: '#c00', 'stroke-width': 1 }` | Attributi svg.js della porzione non raggiunta |
| `cursorSize` | `number` | `12` | Lato del quadrato che circoscrive il cursore |
| `cursorAttrs` | `Object` | `{ fill: '#000' }` | Attributi svg.js del cursore |
| `showCurrentValue` | `boolean` | `false` | Mostra il valore corrente sotto il cursore |
| `currentValueFormatter` | `(value) => string\|number` | percentuale, max 2 decimali | Formattazione del valore corrente; quella di default interpreta il valore come percentuale 0–100 (`10` → `10%`) |
| `currentValueFontAttrs` | `ChartFontAttrs` | `{ size: 16 }` | Font del valore corrente |
| `currentValueFontFilePath` | `string\|null` | `null` | File del font del valore corrente (solo `textToPath`) |
| `rightLabel` | `string\|null` | `null` | Etichetta sul lato destro, ruotata di 90° |
| `rightLabelFontAttrs` | `ChartFontAttrs` | `{ size: 16 }` | Font dell'etichetta destra |
| `rightLabelFontFilePath` | `string\|null` | `null` | File del font dell'etichetta destra (solo `textToPath`) |
| `rightLabelRotateCounterClockWise` | `boolean` | `true` | Rotazione dell'etichetta destra: `true` 90°, `false` -90° |

Se `goalValue` o `currentValue` mancano, il grafico non viene disegnato e l'errore viene registrato in console.

### <a id="goal-altezza"></a>Altezza: `height` e `chartHeight`

[⬆︎ Torna all'indice](#indice)

Il cursore (e l'eventuale valore corrente) occupa uno spazio sotto il triangolo. Le due modalità:

- **`height` impostato**: è l'altezza complessiva dell'svg; `chartHeight` viene ignorato e ricavato sottraendo lo spazio di cursore ed etichetta
- **`height: null`** (default): l'altezza dell'svg è data da `chartHeight` più lo spazio di cursore ed etichetta

Almeno uno dei due deve essere impostato.

### <a id="goal-esempio"></a>Esempio

[⬆︎ Torna all'indice](#indice)

```javascript
import { MinimoCharts, goalChart } from '@massimo-cassandro/minimo/charts';

const chartInstance = new MinimoCharts();

// altezza complessiva fissa, valore corrente sotto il cursore
await goalChart(chartInstance, {
  container: '#obiettivo',
  height: 60,
  goalValue: 25,
  currentValue: 10,
  showCurrentValue: true,
  currentValueFontAttrs: { size: 14 },
});

// altezza del solo triangolo, etichetta a destra, colori da custom properties
await goalChart(chartInstance, {
  container: '#obiettivo2',
  chartHeight: 60,
  goalValue: 25,
  currentValue: 15,
  showCurrentValue: true,
  rightLabel: '25%',
  rightLabelFontAttrs: { size: 18 },
  missingGoalAttrs: { fill: 'var(--rosso)' },
});
```

## <a id="colori"></a>Colori

[⬆︎ Torna all'indice](#indice)

I colori delle serie si impostano a due livelli:

1. per tutti i grafici, con `defaults.colors` nel costruttore di `MinimoCharts`
2. per un singolo grafico, con `data_colors` (prevale sul precedente)

I colori sono assegnati per indice di serie; se le serie sono più dei colori disponibili, con `barsChart` e `hBarsChart` quelle in eccesso vengono disegnate in grigio (`#666`), mentre con `linesChart` restano senza colore (vedi [Problemi noti](#problemi-noti)). I colori di default, nell'ordine:

| Nome | Colore |
|---|---|
| azzurro | `#2387e2` |
| rosaScuro | `#fc1484` |
| giallo | `#f5a623` |
| verdeAcqua | `#6dbebf` |
| lavanda | `#9894fd` |
| carminio | `#af373e` |
| verdeElettrico | `#54f25a` |
| verdeBlu | `#167bac` |
| acqua | `#00e6fb` |
| bluElettrico | `#0b16e9` |
| oliva | `#9dbf6d` |
| violaElettrico | `#c614fc` |
| lime | `#d9f440` |
| rosaChiaro | `#fea4f2` |

Assi, griglia ed etichette hanno colori propri (grigio `#999` di default), da impostare con i rispettivi parametri `*Attrs`.

## <a id="font"></a>Font e testi

[⬆︎ Torna all'indice](#indice)

I parametri `*Attrs` riferiti ai testi (`xLabelAttrs`, `yAxisTitleAttrs`, `legenda.fontAttrs`, `tooltipAttrs.fontAttrs`, ...) sono oggetti `ChartFontAttrs`, che corrispondono agli attributi del metodo `font()` di svg.js con l'aggiunta di `fill`:

| Chiave | Descrizione |
|---|---|
| `size` | Dimensione in px |
| `weight` | Peso (`400`, `'bold'`, ...) |
| `fill` | Colore del testo |
| `family` | Famiglia del font |
| `stretch`, `style`, `variant` | Corrispondenti proprietà CSS |

Ogni testo unisce, nell'ordine, `chartInstance.defaults.font` e gli attributi specifici: per usare lo stesso font in tutti i grafici basta impostare `family` in `defaults.font`.

```javascript
const chartInstance = new MinimoCharts({
  defaults: { font: { family: 'Inter, sans-serif' } },
});
```

I parametri `*FontFilePath` servono solo con `textToPath` (vedi [sotto](#node-texttopath)) e nel browser vanno lasciati a `null`.

## <a id="node"></a>Uso con Node

[⬆︎ Torna all'indice](#indice)

Con Node i grafici possono generare file SVG statici (per report, email, PDF, ...). Serve una diversa funzione di creazione dell'svg e i grafici vanno chiamati con `container: null` e dimensioni esplicite.

### <a id="node-svgdom"></a>Creazione dell'svg con `svgdom`

`createSvgCanvasNode` (in `charts/src/node-helpers/create-svg-canvas-node.mjs`) usa `svgdom` per fornire `window` e `document` a svg.js; va passata al costruttore di `MinimoCharts`:

```javascript
// genera-grafico.mjs
import { writeFile } from 'node:fs/promises';
import { MinimoCharts, barsChart } from '@massimo-cassandro/minimo/charts';
import { createSvgCanvasNode } from '@massimo-cassandro/minimo/charts/src/node-helpers/create-svg-canvas-node.mjs';

const chartInstance = new MinimoCharts({
  createSvgCanvas: createSvgCanvasNode,
});

const svgString = await barsChart(chartInstance, {
  container: null,  // obbligatorio: restituisce il codice SVG
  width: 800,
  height: 400,      // con Node le dimensioni sono sempre obbligatorie
  values: [[10, 20, 30]],
  xLabels: ['A', 'B', 'C'],
  legenda: { items: [{ text: 'Serie 1' }] },
});

await writeFile('./grafico.svg', svgString);
```

Ogni grafico va creato con una chiamata separata, attendendo il completamento della precedente (`await`).

### <a id="node-texttopath"></a>Testi convertiti in tracciati (`textToPath`)

[⬆︎ Torna all'indice](#indice)

Un file SVG che contiene testi dipende dai font installati sul sistema che lo visualizza. Con `textToPath: true` i testi vengono invece convertiti in tracciati tramite `opentype.js`, ottenendo un file indipendente dai font:

```javascript
const chartInstance = new MinimoCharts({
  createSvgCanvas: createSvgCanvasNode,
  textToPath: true,
});

const font = './fonts/Inter-Regular.ttf';

const svgString = await linesChart(chartInstance, {
  container: null,
  width: 800,
  height: 400,
  values: [[10, 20, 30]],
  xLabels: ['A', 'B', 'C'],
  legenda: { items: [{ text: 'Serie 1' }], fontFilePath: font },
  xLabelFontFilePath: font,
  yLabelFontFilePath: font,
});
```

Con `textToPath` attivo, **ogni testo** del grafico richiede il relativo `*FontFilePath` (etichette, titoli, legenda, tooltip, valore corrente e etichetta destra di `goalChart`): in sua assenza la creazione del testo genera un errore. I testi convertiti mantengono dimensione e colore, ma non gli altri attributi font (`family`, `weight`, ...), determinati dal file del font.

## <a id="deprecati"></a>Parametri deprecati

[⬆︎ Torna all'indice](#indice)

I vecchi nomi dei parametri delle etichette degli assi sono ancora accettati da `barsChart`, `hBarsChart` e `linesChart`, ma vanno sostituiti:

| Vecchio nome | Nuovo nome |
|---|---|
| `labelXAttrs` | `xLabelAttrs` |
| `labelXFontFilePath` | `xLabelFontFilePath` |
| `labelYAttrs` | `yLabelAttrs` |
| `labelYFontFilePath` | `yLabelFontFilePath` |
| `labelYFormatter` | `yLabelFormatter` |

Se sono presenti entrambi i nomi prevale quello nuovo. In ambiente di sviluppo (`process.env.NODE_ENV === 'development'`) ogni vecchio nome usato viene segnalato una volta in console.

## <a id="problemi-noti"></a>Problemi noti

[⬆︎ Torna all'indice](#indice)

- **`legenda.items` obbligatorio**: con il default `legenda: {}` (cioè omettendo il parametro) `barsChart`, `hBarsChart` e `linesChart` vanno in errore; con `linesChart` usare `legenda: null` per ometterla, con le barre la legenda va sempre indicata
- **`data_lines_attrs` come oggetto** (`linesChart`): ne viene usato solo `stroke-width`, gli altri attributi vengono ignorati; per impostarli usare un array, un elemento per linea
- **colori insufficienti** (`linesChart`): se le serie sono più dei colori di `data_colors` (o dell'istanza), le linee in eccesso non hanno `stroke` (nessun fallback, a differenza delle barre)
- **`addValuesTitle`** (`linesChart`): non ha effetto, superato dai tooltip; potrebbe essere eliminato
- **`height: 'auto'`**: citato in alcuni commenti del codice, non è implementato

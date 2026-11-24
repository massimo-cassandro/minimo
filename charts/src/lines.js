import { parseStdAxisOpts } from './helpers/parse-std-axis-opts.js';
import { normalizeLegacyLabelParams, parseContainer, waitForContainerSize } from './helpers/chart-utils.js';
import { cartesianAxis } from './helpers/cartesian-axis.js';
import { legenda } from './helpers/legenda.js';
import { default_tooltip_params, parseTooltipAttrs, createTooltipLayer, addValueTooltip, getCategoryTooltipText, addCategoryTooltip } from './helpers/tooltips.js';


const default_lines_attrs = {
  stroke: '#999',
  'stroke-width': 1,
  'shape-rendering': 'crispEdges',
  'stroke-linecap': 'round',
  fill: 'none'
};

const default_font_attrs = {
  // family: 'sans-serif',
  size: 14,
  // stretch: 'normal',
  // style: 'normal',
  // variant: 'normal',
  weight: 400,
  fill: '#999'
};

const default_params = {

  /** mostra info utili per il debug */
  debug: false,

  /** container (selettore o elemento DOM), se null viene restituito il codice SVG */
  container: null,

  /**
    larghezza e altezza del grafico (px),
    Se il container è presente e i parametro `width` e `height` sono `null`,
    vengono utilizzate le dimensioni  del container.
    Se uno dei due valori non è impostato o ricavabile, viene generato un errore.
    NB: il padding del container viene considerato nelle dimensioni del grafico,
    è preferibile non impostarlo.
    Il valore 'auto' di height fa sì che l'altezza dell'svg sia calcolata sulla base
    del numero di barre e dei valori `barsGap` e `barsHeight`
  */
  // TODO[epic=charts] il valore 'auto' di `height` descritto qui sopra non è implementato: implementarlo o eliminarlo dal commento
  width: null, // null || <value>
  height: 300, // <value> || null || 'auto'

  /** attributi facoltativi per l'svg (classe, ecc) */
  svgAttrs: {},

  /**
    valori numerici per la definizione delle linee
    è un array di array, in cui ogni subarray contiene i valori di una singola linea
    l'ordine di rapprsentazione delle linee segue il loro ordine nell'array,
    ovvero l'ultima serie corrisponde alla linea rappresentata per ultima e quindi sopra le altre
  */
  values: [],

  /**
    etichette corrispondenti ai vari valori. Sono posizionate sull'asse X
  */
  xLabels: [],

  /**  spazio extra attorno al bordo */
  padding: 10,

  /**  suddivisioni asse Y */
  stepY_count: 4,

  /**  px, altezza o larghezza ticks (secondo l'orientamento) */
  ticksLength: 8,

  /**
    opzioni  per legenda come da componente legenda sono impostati automaticamente)
    NB: l'elemento `items` viene generato dinamicamente:
      `shape` è sempre impostato su line
      `attrs` è ricavato dagli attributi delle linee dati

    Per utilizzare le impostazioni di default, è sufficiente impostare i valori `items.text`
  */
  legenda: {},

  /**
    larghezza area etichette asse y
  */
  yAxisLabelWidth: 60,

  /**  altezza area etichette asse x */
  xAxisLabelHeight: 50,

  /** titoli assi */
  yAxisTitle: null,
  yAxisTitleAttrs: {...default_font_attrs, size: 18},
  yAxisTitleFontFilePath: null,

  xAxisTitle: null,
  xAxisTitleAttrs: {...default_font_attrs, size: 18},
  xAxisTitleFontFilePath: null,

  /** valori minimi e massimi per l'asse Y, se null vengono calcolati automaticamente */
  max_value: null,
  min_value: null,

  /**
    classi e attributi dei vari elementi.
    Per gli attributi, ogni variabile è un oggetto di attributi svg.js, es =

    {
      stroke: '#414141',
      'stroke-width': 1,
      'shape-rendering': 'crispEdges',
      class: 'xxxx'
    }

  */
  axisAttrs: {...default_lines_attrs, 'stroke-width': 2},
  ticksAttrs: default_lines_attrs,

  /**
    griglia assi x e y, in corrispondenza dei ticks
  */
  showXgrid: true, // griglia verticale
  showYgrid: true, // griglia orizzontale
  gridLinesAttrs: default_lines_attrs,

  xLabelAttrs: default_font_attrs, // contiene gli attributi fonts (come in MinimoCharts.defaults.font) e l'attributo `fill`
  xLabelFontFilePath: null,  // percorso font per textToPath

  yLabelAttrs: default_font_attrs, // contiene gli attributi fonts (come in MinimoCharts.defaults.font) e l'attributo `fill`
  yLabelFontFilePath: null,  // percorso font per textToPath

  /**
    attributi delle varie linee dati
    se l'oggetto `pointsAttrs`, dove presente, non è vuoto,
    viene aggiunto un cerchio ad ogni punto della linea
    (NB non aggiungere `cx` o cy`)
    il valore `r` può essere un numero (valore uguale per tutti i punti) o un array
    in cui ogni valore si apllica alla linea con lo stesso indice
  */
  data_lines_attrs: {
    ...default_lines_attrs,
    'stroke-width': 2
  },

  data_points_attrs: {
    r: 4
  },

  /** colori delle linee */
  data_colors: null,

  /**
    spessori delle linee
    Se null, viene utilizzato per tutte le linee il valore definito in data_lines_attrs,
    altrimenti è un array, in cui ogni valore corrisponde allo spessore da assegnare
    alla linea con lo stesso indice.
    I valori `undefined` o `null` vengono ricondotti al default `data_lines_attrs['stroke-width']`
    (in sua mancanza a `1`)
  */
  data_lines_widths: null,

  // aggiiunge un attributo data-title in corrispondenza dei punti
  // TODO[epic=charts] `addValuesTitle` al momento non ha effetto: l'attributo `data-title` è commentato nel ciclo dei punti (vedi sotto)
  addValuesTitle: true,

  /** tooltip su punti ed etichette di categoria (vedi `helpers/tooltips.js`) */
  ...default_tooltip_params,

  /**
    Funzione per formattare le etichette dei valori dell'asse Y.
    Null per nessuna eleborazione.
    La funzione di default assume che il valore sia di tipo numerico
  */
  yLabelFormatter: (/** @type {number} */ etiValue) =>  (Math.ceil(etiValue / 1e3) || 0) // `|| 0` normalizza -0 (altrimenti mostrato come "-0")
    .toLocaleString('it-IT', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }) +
    (etiValue > 0? '\u2009K' : ''), // \u2009: thin space (https://www.compart.com/en/unicode/U+2009)

};

/**
 * Grafico a linee: una linea per ogni sub-array di `values`, con un punto per ogni valore.
 * In caso di errore (parametri non validi, dimensioni mancanti) lo registra in console e restituisce `undefined`.
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * linesChart(chartInstance, {
 *   addValuesTitle: true, // data-title sui punti, FAC
 *   axisAttrs: { stroke: '#999', 'stroke-width': 2 }, // attributi assi, FAC
 *   container: '#chart', // selettore o elemento DOM, FAC
 *   data_colors: null, // colori, null = default istanza, FAC
 *   data_lines_attrs: { 'stroke-width': 2 }, // attributi linee dati, FAC
 *   data_lines_widths: null, // spessori linee, FAC
 *   data_points_attrs: { r: 4 }, // attributi punti, FAC
 *   debug: false, // info per il debug, FAC
 *   gridLinesAttrs: { stroke: '#999', 'stroke-width': 1 }, // attributi griglia, FAC
 *   height: 300, // altezza, null = container, FAC
 *   legenda: { items: [{ text: 'Serie 1' }] }, // legenda, null per ometterla, FAC
 *   max_value: null, // massimo, null = automatico, FAC
 *   min_value: null, // minimo, null = automatico, FAC
 *   padding: 10, // spazio attorno al bordo, FAC
 *   showXgrid: true, // griglia verticale, FAC
 *   showYgrid: true, // griglia orizzontale, FAC
 *   stepY_count: 4, // suddivisioni asse valori, FAC
 *   svgAttrs: {}, // attributi svg, FAC
 *   ticksAttrs: { stroke: '#999', 'stroke-width': 1 }, // attributi ticks, FAC
 *   ticksLength: 8, // lunghezza ticks, FAC
 *   tooltip: false, // tooltip su punti ed etichette di categoria, FAC
 *   tooltipAttrs: {}, // attributi tooltip, FAC
 *   tooltipValueFormatter: value => value.toLocaleString('it-IT'), // formattazione valore nel tooltip, FAC
 *   tooltipXLabels: null, // etichette di categoria nel tooltip (anche su hover dell'etichetta), null = xLabels, FAC
 *   values: [[10, 20, 30]], // una serie per ogni linea, OBBL
 *   width: null, // larghezza, null = container, FAC
 *   xAxisLabelHeight: 50, // altezza etichette in basso, FAC
 *   xAxisTitle: null, // titolo asse in basso, FAC
 *   xAxisTitleAttrs: { size: 18, weight: 400, fill: '#999' }, // font titolo in basso, FAC
 *   xAxisTitleFontFilePath: null, // file font titolo in basso, FAC
 *   xLabelAttrs: { size: 14, weight: 400, fill: '#999' }, // font etichette di categoria, FAC
 *   xLabelFontFilePath: null, // file font etichette di categoria, FAC
 *   xLabels: ['A', 'B', 'C'], // etichette di categoria, FAC
 *   yAxisLabelWidth: 60, // larghezza etichette a sinistra, FAC
 *   yAxisTitle: null, // titolo asse a sinistra, FAC
 *   yAxisTitleAttrs: { size: 18, weight: 400, fill: '#999' }, // font titolo a sinistra, FAC
 *   yAxisTitleFontFilePath: null, // file font titolo a sinistra, FAC
 *   yLabelAttrs: { size: 14, weight: 400, fill: '#999' }, // font etichette dei valori, FAC
 *   yLabelFontFilePath: null, // file font etichette dei valori, FAC
 *   yLabelFormatter: value => value.toLocaleString('it-IT'), // formattazione etichette dei valori, FAC
 * });
 *
 * @param {import('./helpers/core.js').MinimoCharts} chartInstance - Istanza di `MinimoCharts`
 * @param {Object} params - Parametri del grafico
 * @param {boolean} [params.debug] - Se true aggiunge agli elementi gli attributi `data-debug-info`, utili per il debug (default: false)
 * @param {string|HTMLElement|null} [params.container] - Container del grafico (selettore o elemento DOM); se null viene restituito il codice SVG (default: null)
 * @param {number|null} [params.width] - Larghezza del grafico in px; se null viene usata quella del container. Se non è impostata né ricavabile viene generato un errore. NB: il padding del container rientra nelle dimensioni del grafico, è preferibile non impostarlo (default: null)
 * @param {number|null} [params.height] - Altezza del grafico in px; se null viene usata quella del container. Se non è impostata né ricavabile viene generato un errore (default: 300)
 * @param {Object} [params.svgAttrs] - Attributi facoltativi per l'elemento svg (classe, ecc.) (default: {})
 * @param {Array<Array<number|null>>} params.values - Valori numerici delle linee: array di array, in cui ogni sub-array contiene i valori di una singola linea (i valori null vengono ignorati). L'ordine di rappresentazione segue quello dell'array: l'ultima serie è disegnata per ultima, sopra le altre (default: [])
 * @param {Array<string|number>} [params.xLabels] - Etichette corrispondenti ai vari valori, posizionate sull'asse X (default: [])
 * @param {number} [params.padding] - Spazio extra attorno al bordo (default: 10)
 * @param {number} [params.stepY_count] - Numero di suddivisioni dell'asse Y; può variare se i valori attraversano lo zero (default: 4)
 * @param {number} [params.ticksLength] - Lunghezza dei ticks in px (default: 8)
 * @param {Partial<Parameters<typeof legenda>[1]>|null} [params.legenda] - Opzioni della legenda; con null la legenda non viene mostrata, altrimenti `items` è obbligatorio. Chiavi: `height` (20, altezza di ogni riga), `elements_gap` (25), `rows_gap` (8), `lines_width` (20), `fontAttrs`, `fontFilePath` e `items`, array di oggetti di cui basta impostare `text`: `shape` è sempre `line` e `attrs` è ricavato dagli attributi delle linee dati (default: {})
 * @param {number} [params.yAxisLabelWidth] - Larghezza dell'area delle etichette dell'asse Y (default: 60)
 * @param {number} [params.xAxisLabelHeight] - Altezza dell'area delle etichette dell'asse X (default: 50)
 * @param {string|null} [params.yAxisTitle] - Titolo dell'asse Y (default: null)
 * @param {import('./helpers/core.js').ChartFontAttrs} [params.yAxisTitleAttrs] - Attributi font del titolo dell'asse Y (default: { size: 18, weight: 400, fill: "#999" })
 * @param {string|null} [params.yAxisTitleFontFilePath] - Percorso del file del font del titolo dell'asse Y (solo textToPath) (default: null)
 * @param {string|null} [params.xAxisTitle] - Titolo dell'asse X (default: null)
 * @param {import('./helpers/core.js').ChartFontAttrs} [params.xAxisTitleAttrs] - Attributi font del titolo dell'asse X (default: { size: 18, weight: 400, fill: "#999" })
 * @param {string|null} [params.xAxisTitleFontFilePath] - Percorso del file del font del titolo dell'asse X (solo textToPath) (default: null)
 * @param {number|null} [params.max_value] - Valore massimo dell'asse Y; se null viene calcolato dai dati (default: null)
 * @param {number|null} [params.min_value] - Valore minimo dell'asse Y; se null viene calcolato dai dati (default: null)
 * @param {Object} [params.axisAttrs] - Attributi svg.js delle linee degli assi, es. `{ stroke: '#414141', 'stroke-width': 1, class: 'xxxx' }` (default: linee grigie (#999) di spessore 2)
 * @param {Object} [params.ticksAttrs] - Attributi svg.js dei ticks (default: linee grigie (#999) di spessore 1)
 * @param {boolean} [params.showXgrid] - Mostra la griglia verticale, in corrispondenza dei ticks dell'asse X (default: true)
 * @param {boolean} [params.showYgrid] - Mostra la griglia orizzontale, in corrispondenza dei ticks dell'asse Y (default: true)
 * @param {Object} [params.gridLinesAttrs] - Attributi svg.js delle linee della griglia (default: linee grigie (#999) di spessore 1)
 * @param {import('./helpers/core.js').ChartFontAttrs} [params.xLabelAttrs] - Attributi font (come in `MinimoCharts.defaults.font`, incluso `fill`) delle etichette dell'asse X (default: { size: 14, weight: 400, fill: "#999" })
 * @param {string|null} [params.xLabelFontFilePath] - Percorso del file del font delle etichette dell'asse X (solo textToPath) (default: null)
 * @param {import('./helpers/core.js').ChartFontAttrs} [params.yLabelAttrs] - Attributi font (come in `MinimoCharts.defaults.font`, incluso `fill`) delle etichette dell'asse Y (default: { size: 14, weight: 400, fill: "#999" })
 * @param {string|null} [params.yLabelFontFilePath] - Percorso del file del font delle etichette dell'asse Y (solo textToPath) (default: null)
 * @param {Record<string, any>|Array<Record<string, any>>} [params.data_lines_attrs] - Attributi svg.js delle linee dati. Se è un oggetto ne viene letto solo `stroke-width`, come spessore di default; se è un array, ogni elemento contiene gli attributi della linea con lo stesso indice. Il colore (`stroke`) è sempre ricavato da `data_colors` (default: linee di spessore 2)
 * @param {Record<string, any>} [params.data_points_attrs] - Attributi svg.js dei cerchi aggiunti a ogni punto delle linee (NB: non aggiungere `cx` o `cy`). `r` può essere un numero (uguale per tutti i punti) o un array, in cui ogni valore si applica alla linea con lo stesso indice (default: { r: 4 })
 * @param {string[]|null} [params.data_colors] - Colori delle linee; se null vengono usati i colori di default dell'istanza (`chartInstance.defaults.colors`) (default: null)
 * @param {Array<number|null>|null} [params.data_lines_widths] - Spessori delle linee: array in cui ogni valore si applica alla linea con lo stesso indice; i valori null o undefined, o l'intero parametro null, corrispondono a `data_lines_attrs['stroke-width']` (in sua mancanza a 1) (default: null)
 * @param {boolean} [params.addValuesTitle] - Aggiunge un attributo `data-title` in corrispondenza dei punti (al momento non attivo, vedi TODO nel codice) (default: true)
 * @param {(value: number) => string|number} [params.yLabelFormatter] - Funzione per formattare le etichette dell'asse Y; quella di default assume che il valore sia numerico (default: migliaia arrotondate per eccesso, con suffisso K)
 * @param {boolean} [params.tooltip] - Se true, al passaggio del puntatore sui punti vengono mostrati un tooltip con il valore e uno con l'etichetta di categoria, sovrapposto a quella sull'asse X. Realizzati solo con SVG e CSS, funzionano anche con il codice SVG restituito come stringa (non con un svg caricato tramite `<img>`) (default: false)
 * @param {Array<string|number>|null|false} [params.tooltipXLabels] - Etichette di categoria mostrate nel tooltip (es. nomi dei mesi per esteso quando `xLabels` contiene solo le iniziali); se è un array, il tooltip compare sia al passaggio del puntatore sull'etichetta dell'asse (anche con `tooltip: false`), sia su uno dei valori collegati; se null vengono usate quelle di `xLabels` (solo sui valori), con false il tooltip di categoria non viene mostrato (default: null)
 * @param {(value: number, seriesIdx: number, categoryIdx: number) => string|number|null} [params.tooltipValueFormatter] - Funzione per formattare il valore nel tooltip; se restituisce null o una stringa vuota il tooltip del valore non viene mostrato (default: `value.toLocaleString('it-IT')`)
 * @param {import('./helpers/tooltips.js').TooltipAttrs} [params.tooltipAttrs] - Attributi dei tooltip, uniti a quelli di default: `fill` ("#111", sfondo), `radius` (4), `paddingX` (8), `paddingY` (4), `offset` (8, distanza dal punto o dalla barra), `fontAttrs` ({ size: 14, weight: 400, fill: "#fff" }), `fontFilePath` (null) (default: {})
 * @returns {Promise<string|undefined>} Il codice SVG se `container` è null, altrimenti `undefined` (il grafico viene aggiunto al container)
 */
export function linesChart(chartInstance, params) {
  return lines.call(chartInstance, params);
}

/**
 * Implementazione di `linesChart`, a cui si rimanda per la descrizione e l'elenco completo dei parametri.
 * Va eseguita con `this` legato all'istanza di `MinimoCharts`: normalmente si usa `linesChart`.
 *
 * @this {import('./helpers/core.js').MinimoCharts}
 * @param {Parameters<typeof linesChart>[1]} userParams - Parametri del grafico (vedi `linesChart`)
 * @returns {Promise<string|undefined>} Il codice SVG se `container` è null, altrimenti `undefined` (il grafico viene aggiunto al container)
 */
export async function lines(userParams) {

  const chartInstance = this;

  // `userParams` resta distinto da `params` perché quest'ultimo assuma il tipo risultante dall'unione con i default
  const params = {...default_params, ...normalizeLegacyLabelParams(userParams)}; // fallback per i vecchi nomi `labelX*` e `labelY*`
  const data_colors = params.data_colors?? chartInstance.defaults.colors;

  try {

    // controllo values
    params.values.forEach(subarray => {
      if(!Array.isArray(subarray)) {
        throw 'L’elemento `values` deve essere un array di soli array';
      }
    });

    const flatValues = params.values.flat(); // utilizzato anche in seguito
    if(flatValues.filter(v => isNaN(/** @type {number} */ (v))).length) {
      throw 'Tutti i valori dei sub-array di `values` devono essere numerici';
    }


    // container
    let containerElement;
    [containerElement, params.width, params.height] = parseContainer({ container: params.container, width: params.width, height: params.height });

    if(!containerElement && (!params.width || !params.height)) {
      throw `width e/o height mancanti: width: ${params.width}, height: ${params.height}`;
    }

    ({ width: params.width, height: params.height } = await waitForContainerSize(containerElement, { width: params.width, height: params.height }, params.debug));

    // =>> ricalcolo data_lines_attrs (utilizzato anche per le linee della legenda)
    // `user_lines_attrs` può essere un oggetto o un array: il tipo generico permette entrambi gli accessi
    const user_lines_attrs = /** @type {Record<string, any>} */ (params.data_lines_attrs);
    const default_line_width = user_lines_attrs['stroke-width']?? 1;

    // TODO[epic=charts] se `data_lines_attrs` è un oggetto (come nel default) ne viene usato solo `stroke-width`:
    // `params.data_lines_attrs[idx]` è undefined e gli altri attributi vengono ignorati. Applicare l'oggetto a tutte le linee
    // il ciclo è basato su params.values per essere certi che il numero di elementi coincida
    const data_lines_attrs = params.values.map((_, idx) => {
      const thisColor = data_colors[idx],
        thisLineWidth = (params.data_lines_widths??[])[idx]?? default_line_width;

      return {
        ...default_lines_attrs,
        ...user_lines_attrs[idx]?? {},
        stroke: thisColor,
        'stroke-width': thisLineWidth
      };
    });


    // =>> legenda
    // costruzione delle opzioni per la legenda
    /** @type {Parameters<typeof legenda>[1]|null} */
    let legendaOpts = null;

    if(params.legenda != null) {

      const userLegenda = /** @type {Partial<Parameters<typeof legenda>[1]>} */ (params.legenda);

      // TODO[epic=charts] `legenda.items` è di fatto obbligatorio se `legenda` non è null: con il default `legenda: {}` il ciclo qui sotto va in errore.
      // Usare un array vuoto in assenza di `items`, o segnalare un errore esplicito
      const userItems = /** @type {import('./helpers/legenda.js').LegendaItem[]} */ (userLegenda.items);

      legendaOpts = {

        /** altezza legenda */
        height: 20,

        /** spazio tra gli elementi della legenda */
        elements_gap: 25,

        /** dimensioni delle forme della legenda (NB: solo linee) */
        lines_width: 20,

        /** attributi svg.js dei font del testo della legenda (null utilizza default) */
        fontAttrs: /** @type {import('./helpers/core.js').ChartFontAttrs} */ ({
          fill: '#333',
          'font-size': 14,
          'font-weight': 400
        }),
        fontFilePath: null,


        ...userLegenda,

        // legenda.items (elementi della legenda)
        // il ciclo viene eseguito su data_lines_attrs per essere certi che il numero di elementi coincida
        // è utilizzato in ordine inverso in modo che il primo elmento della legenda corrisponda alla linea in primo piano
        items: data_lines_attrs.toReversed().map((line_attr, idx) => {
          /** @type {import('./helpers/legenda.js').LegendaItem} */
          const thisLegendaItem = userItems.toReversed()[idx]?? {};
          return {
            ...thisLegendaItem,
            shape: /** @type {'line'} */ ('line'),
            attrs: {
              ...(thisLegendaItem.attrs?? {}),
              ...line_attr
            }
          };
        })
      };
    }


    // numero di step dell'asse X
    const stepX_count = params.values.reduce((prev, curr) => Math.max(prev, curr.length), 0);

    const svgCanvas = chartInstance.createSvgCanvas(params.container, params.debug)
      .size(params.width, params.height)
      .viewbox(0, 0, params.width, params.height)
      .attr({...params.svgAttrs});

    /*
      L'ultimo punto di ogni linea cade sul limite destro della chart area:
      se il padding è inferiore al raggio massimo dei punti, il cerchio verrebbe tagliato dal bordo dell'svg.
      In tal caso il padding destro viene portato al raggio massimo.
    */
    const radii = Array.isArray(params.data_points_attrs.r)
      ? params.data_points_attrs.r
      : [params.data_points_attrs.r];
    const maxPointRadius = Math.max(0, ...radii.map(r => Number(r) || 0));
    const paddingRight = Math.max(params.padding, maxPointRadius);

    // =>> costruzione legenda
    // viene costruita prima del calcolo dell'area del grafico, per riservarle lo spazio effettivo
    // (può disporsi su più righe se più larga dell'svg)
    /** @type {import('@svgdotjs/svg.js').G|null} */
    let legendaEl = null;
    if(legendaOpts) {
      legendaEl = await legenda(chartInstance, {
        ...legendaOpts,
        max_width: params.width - params.padding * 2
      });
      legendaEl.attr({ 'data-cfg.debug-info': params.debug? 'Legenda' : null });
    }

    // pre-elaborazione e calcolo di alcuni elementi (chartArea)
    // nuove variabili definite da parseStdAxisOpts
    const {
      max_value,
      min_value,
      chart_area,
      stepY_count,
      stepY_value,
      stepY_size,
      stepX_size,
      zero_y
    } = parseStdAxisOpts({
      max_value: params.max_value,
      min_value: params.min_value,
      values: flatValues,
      legenda: legendaEl? { height: legendaEl.bbox().height } : null,
      padding: params.padding,
      padding_right: paddingRight,
      width: params.width,
      height: params.height,
      eti_asseX_height: params.xAxisLabelHeight,
      eti_asseY_width: params.yAxisLabelWidth,
      stepY_count: params.stepY_count,
      stepX_count: stepX_count,
      ticksLength: params.ticksLength,
    }); // elaborazione standard

    // =>> costruzione assi e griglia.
    // Gli argomenti di cartesianAxis sono uguali a quelli di lines
    // con l'aggiunta di quelli calcolati da parseStdAxisOpts
    // non tutti sono necessari ma vengono passati lo stesso per comodità
    const cartesianAxisGroup = await cartesianAxis(chartInstance, {
      ...params,
      ...{
        // ripetute perché assumano il tipo `number` (in `params` sono dichiarate `number|null`)
        width: params.width,
        height: params.height,
        max_value,
        min_value,
        chart_area,
        stepY_count,
        stepY_value,
        stepY_size,
        stepX_size,
        stepX_count,
        zero_y
      }
    });

    svgCanvas.add(cartesianAxisGroup);


    // =>> disegno linee
    const linesGroup = svgCanvas.group()
      .attr({ 'data-debug-info': params.debug? 'Gruppo Linee' : null });

    params.values.forEach((lineDataArray, idx) => {
      const thisLineGroup = linesGroup.group()
          .attr({ 'data-debug-info': params.debug? `Gruppo Linea ${idx}` : null }),
        /** @type {Array<[number, number]>} */
        coords = []; // array delle coordinate


      lineDataArray.forEach((pointValue, pointIdx) => {
        // trasformazione valore in coordinate
        // i valori null vengono ignorati

        if(pointValue != null) {

          const x = chart_area.left + stepX_size * pointIdx,
            y = chart_area.top + chart_area.height - (((pointValue - min_value) * chart_area.height) / (max_value - min_value));

          coords.push([x,y]);
        }
      });

      thisLineGroup.polyline(coords).attr(data_lines_attrs[idx]);

      // punti
      const radius = Array.isArray(params.data_points_attrs.r)
        ? params.data_points_attrs.r[idx]
        : params.data_points_attrs.r;

      coords.forEach((point, coord_idx) => {

        thisLineGroup.circle()
          .attr({
            ...params.data_points_attrs,
            r: radius,
            fill: data_lines_attrs[idx].stroke,
            cx: point[0],
            cy: point[1],
            'data-debug-info': params.debug? `Valore: ${params.values[idx][coord_idx]}` : null,
            // 'data-title': params.addValuesTitle? params.values[idx][coord_idx] : null // TODO ricontrollare correttezza indici
          });
      });


    });


    // =>> tooltip
    // aggiunti dopo linee e assi, perché siano in primo piano
    // con `tooltipXLabels` impostato i tooltip sulle etichette dell'asse sono attivi anche con `tooltip: false`
    if(params.tooltip || Array.isArray(params.tooltipXLabels)) {
      const tooltipAttrs = parseTooltipAttrs(params.tooltipAttrs),
        tooltipLayer = createTooltipLayer(svgCanvas, params.debug),
        bounds = { left: 0, top: 0, right: params.width, bottom: params.height },
        // coordinata y delle etichette di categoria (vedi cartesianAxis)
        categoryLabelY = chart_area.bottom + params.ticksLength + 2;

      // tooltip sulle etichette dell'asse X (centrate sui ticks)
      if(Array.isArray(params.tooltipXLabels)) {
        for (let i = 0; i < stepX_count; i++) {
          const x = chart_area.left + stepX_size * i;

          await addCategoryTooltip(chartInstance, {
            layer: tooltipLayer,
            text: params.tooltipXLabels[i],
            // il testo del tooltip si sovrappone a quello dell'etichetta originale
            anchor: { x, y: categoryLabelY - tooltipAttrs.paddingY, placement: 'bottom' },
            hitArea: (g, box) => g.rect(stepX_size, box.height).move(x - stepX_size / 2, box.y),
            bounds,
            attrs: tooltipAttrs,
            debug: params.debug
          });
        }
      }

      // tooltip sui punti (solo con `tooltip: true`)
      for (let idx = 0; idx < (params.tooltip? params.values.length : 0); idx++) {
        const radius = Number(Array.isArray(params.data_points_attrs.r)
          ? params.data_points_attrs.r[idx]
          : params.data_points_attrs.r) || 0;

        for (let pointIdx = 0; pointIdx < params.values[idx].length; pointIdx++) {
          const pointValue = params.values[idx][pointIdx];

          if(pointValue != null) {
            const x = chart_area.left + stepX_size * pointIdx,
              y = chart_area.top + chart_area.height - (((pointValue - min_value) * chart_area.height) / (max_value - min_value));

            await addValueTooltip(chartInstance, {
              layer: tooltipLayer,
              // area sensibile più ampia del punto, per facilitarne il puntamento
              hitArea: g => g.circle(Math.max(radius + 4, 8) * 2).center(x, y),
              valueText: params.tooltipValueFormatter? params.tooltipValueFormatter(pointValue, idx, pointIdx) : pointValue,
              valueAnchor: { x, y: y - radius, placement: 'top' },
              categoryText: getCategoryTooltipText(params.tooltipXLabels, params.xLabels, pointIdx),
              // il testo del tooltip si sovrappone a quello dell'etichetta originale
              categoryAnchor: { x, y: categoryLabelY - tooltipAttrs.paddingY, placement: 'bottom' },
              bounds,
              // il tooltip del valore resta nell'area del grafico, senza sovrapporsi alle etichette di categoria
              valueBounds: { ...bounds, bottom: chart_area.bottom },
              attrs: tooltipAttrs,
              debug: params.debug
            });
          }
        }
      }
    }


    // =>> Legenda
    if(legendaEl) {
      // posizionamento: centrata in orizzontale, in alto
      legendaEl.y(params.padding);
      legendaEl.x((params.width - legendaEl.bbox().width) / 2);

      svgCanvas.add(legendaEl);
    }


    if(!params.container) {
      return svgCanvas.svg();
    }


  } catch(e) {
    console.error( '[MinimoCharts → lines]', e ); // eslint-disable-line
  }

}

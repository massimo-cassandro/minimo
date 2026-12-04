import { createTextEl } from './create-text-element.js';

/*
  Tooltip dei grafici con assi (`bars`, `hbars`, `lines`).

  I tooltip sono realizzati solo con SVG + CSS (nessun listener JS), in modo da funzionare
  anche quando il grafico viene restituito come stringa (`container: null`) e inserito nella pagina in seguito.

  Struttura: un gruppo `.mc-tooltip-layer`, aggiunto sopra a tutti gli altri elementi, contiene un gruppo
  `.mc-tooltip` per ogni valore, formato da:
  - un'area sensibile trasparente (`.mc-tooltip-hit`) sovrapposta al punto o alla barra
  - il tooltip del valore e quello dell'etichetta di categoria (`.mc-tooltip-box`), nascosti finché
    il puntatore non è sull'area sensibile (regola `:hover` nel tag `<style>` aggiunto all'svg)
  Con `tooltipXLabels` impostato, un gruppo analogo viene aggiunto per ogni etichetta dell'asse delle categorie,
  con l'area sensibile sovrapposta all'etichetta e il solo tooltip di categoria.

  NB: con un svg caricato tramite `<img>` la regola `:hover` non ha effetto.
*/

/**
 * Attributi dei tooltip
 * @typedef {Object} TooltipAttrs
 * @property {string} [fill] - Colore di sfondo (default: "#111")
 * @property {number} [radius] - Raggio degli angoli (default: 4)
 * @property {number} [paddingX] - Spazio orizzontale tra testo e bordo (default: 8)
 * @property {number} [paddingY] - Spazio verticale tra testo e bordo (default: 4)
 * @property {number} [offset] - Distanza del tooltip del valore dal punto o dalla barra (default: 8)
 * @property {import('./core.js').ChartFontAttrs} [fontAttrs] - Attributi font del testo (default: { size: 14, weight: 400, fill: "#fff" })
 * @property {string|null} [fontFilePath] - Percorso del file del font (solo textToPath) (default: null)
 */

/** @type {Required<TooltipAttrs>} */
export const default_tooltip_attrs = {
  fill: '#111',
  radius: 4,
  paddingX: 8,
  paddingY: 4,
  offset: 8,
  fontAttrs: { size: 14, weight: 400, fill: '#fff' },
  fontFilePath: null,
};

/**
 * Parametri predefiniti dei tooltip, condivisi da `bars`, `hbars` e `lines`
 */
export const default_tooltip_params = {

  /** attiva i tooltip al passaggio del puntatore su punti e barre */
  tooltip: false,

  /**
    etichette di categoria mostrate nel tooltip sull'asse delle categorie (es. nomi dei mesi per esteso
    quando `xLabels` contiene solo le iniziali). Se è un array, il tooltip compare sia al passaggio del puntatore
    sull'etichetta dell'asse (anche con `tooltip: false`), sia su uno dei valori collegati.
    Se null vengono usate quelle di `xLabels` (solo sui valori), con false il tooltip della categoria non viene mostrato
  */
  tooltipXLabels: /** @type {Array<string|number>|null|false} */ (null),

  /**
    funzione per formattare il valore nel tooltip; se restituisce null o una stringa vuota
    il tooltip del valore non viene mostrato
  */
  tooltipValueFormatter: /** @type {(value: number, seriesIdx: number, categoryIdx: number) => string|number|null} */ (
    value => value.toLocaleString('it-IT')
  ),

  /** attributi dei tooltip, uniti a `default_tooltip_attrs` */
  tooltipAttrs: /** @type {TooltipAttrs} */ ({}),
};

const tooltipCss = '.mc-tooltip-hit{fill:transparent;pointer-events:all}' +
  '.mc-tooltip-box{visibility:hidden;opacity:0;pointer-events:none;transition:opacity .15s}' +
  '.mc-tooltip:hover .mc-tooltip-box{visibility:visible;opacity:1}';

/**
 * Unisce gli attributi dei tooltip impostati dall'utente con quelli di default
 * @param {TooltipAttrs} [attrs] - Attributi impostati dall'utente (default: {})
 * @returns {Required<TooltipAttrs>} Gli attributi completi
 */
export function parseTooltipAttrs(attrs = {}) {
  return {
    ...default_tooltip_attrs,
    ...attrs,
    fontAttrs: { ...default_tooltip_attrs.fontAttrs, ...(attrs.fontAttrs ?? {}) }
  };
}

/**
 * Aggiunge all'svg il tag `<style>` con le regole dei tooltip e il gruppo che li contiene.
 * Va eseguita dopo aver disegnato tutti gli altri elementi, perché i tooltip siano in primo piano.
 * @param {import('@svgdotjs/svg.js').Svg} svgCanvas - Svg del grafico
 * @param {boolean} [debug] - Se true aggiunge l'attributo `data-debug-info` (default: false)
 * @returns {import('@svgdotjs/svg.js').G} Il gruppo dei tooltip
 */
export function createTooltipLayer(svgCanvas, debug = false) {
  svgCanvas.element('style').words(tooltipCss);

  return svgCanvas.group()
    .addClass('mc-tooltip-layer')
    .attr({ 'data-debug-info': debug? 'Gruppo tooltip' : null });
}

/**
 * Costruisce un tooltip (rettangolo arrotondato con testo) e lo posiziona rispetto a un punto di ancoraggio,
 * mantenendolo all'interno dei limiti indicati.
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * await buildTooltip(chartInstance, { // istanza di MinimoCharts, OBBL
 *   attrs: parseTooltipAttrs(), // attributi del tooltip, OBBL
 *   bounds: { left: 0, top: 0, right: 600, bottom: 300 }, // limiti entro cui mantenere il tooltip, OBBL
 *   offset: 0, // distanza dall'ancoraggio, FAC
 *   parent: tooltipGroup, // elemento svg.js a cui aggiungere il tooltip, OBBL
 *   placement: 'top', // posizione rispetto all'ancoraggio, FAC
 *   text: '120', // testo, OBBL
 *   x: 100, // ascissa del punto di ancoraggio, OBBL
 *   y: 50, // ordinata del punto di ancoraggio, OBBL
 * });
 *
 * @param {import('./core.js').MinimoCharts} chartInstance - Istanza di `MinimoCharts`
 * @param {Object} params - Parametri del tooltip
 * @param {Required<TooltipAttrs>} params.attrs - Attributi del tooltip (vedi `parseTooltipAttrs`)
 * @param {{left: number, top: number, right: number, bottom: number}} params.bounds - Limiti entro cui mantenere il tooltip
 * @param {number} [params.offset] - Distanza tra il tooltip e il punto di ancoraggio (default: 0)
 * @param {import('@svgdotjs/svg.js').G} params.parent - Elemento svg.js a cui aggiungere il tooltip
 * @param {'top'|'bottom'|'left'|'right'} [params.placement] - Posizione del tooltip rispetto al punto di ancoraggio (default: "top")
 * @param {string|number} params.text - Testo del tooltip
 * @param {number} params.x - Ascissa del punto di ancoraggio
 * @param {number} params.y - Ordinata del punto di ancoraggio
 * @returns {Promise<import('@svgdotjs/svg.js').G>} Il gruppo del tooltip
 */
export async function buildTooltip(chartInstance, {
  parent,
  text,
  x,
  y,
  placement = 'top',
  offset = 0,
  bounds,
  attrs,
}) {
  const box = parent.group().addClass('mc-tooltip-box');

  const textEl = await createTextEl(chartInstance, {
      text: text,
      textFill: attrs.fontAttrs.fill ?? '#fff',
      fontAttr: attrs.fontAttrs,
      fontFilePath: attrs.fontFilePath,
      parentElement: box
    }),
    text_bbox = textEl.bbox(),
    boxW = text_bbox.width + attrs.paddingX * 2,
    boxH = text_bbox.height + attrs.paddingY * 2;

  let boxX, boxY;
  switch (placement) {
    case 'bottom':
      boxX = x - boxW / 2;
      boxY = y + offset;
      break;
    case 'left':
      boxX = x - offset - boxW;
      boxY = y - boxH / 2;
      break;
    case 'right':
      boxX = x + offset;
      boxY = y - boxH / 2;
      break;
    default: // top
      boxX = x - boxW / 2;
      boxY = y - offset - boxH;
  }

  // il tooltip non deve uscire dai limiti indicati
  boxX = Math.max(bounds.left, Math.min(boxX, bounds.right - boxW));
  boxY = Math.max(bounds.top, Math.min(boxY, bounds.bottom - boxH));

  box.rect(boxW, boxH)
    .radius(attrs.radius)
    .move(boxX, boxY)
    .attr({ fill: attrs.fill })
    .back();

  textEl.move(boxX + attrs.paddingX, boxY + attrs.paddingY);

  return box;
}

/**
 * Aggiunge al gruppo dei tooltip l'area sensibile di un valore e i relativi tooltip
 * (valore e, se presente, etichetta di categoria).
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * await addValueTooltip(chartInstance, { // istanza di MinimoCharts, OBBL
 *   attrs: parseTooltipAttrs(), // attributi dei tooltip, OBBL
 *   bounds: { left: 0, top: 0, right: 600, bottom: 300 }, // limiti dei tooltip, OBBL
 *   categoryAnchor: { x: 100, y: 270, placement: 'bottom' }, // ancoraggio del tooltip di categoria, OBBL
 *   categoryText: 'Settembre', // testo del tooltip di categoria, null per ometterlo, FAC
 *   debug: false, // attributo data-debug-info, FAC
 *   hitArea: g => g.circle(16).center(100, 50), // funzione che disegna l'area sensibile, OBBL
 *   layer: tooltipLayer, // gruppo restituito da createTooltipLayer, OBBL
 *   valueAnchor: { x: 100, y: 46, placement: 'top' }, // ancoraggio del tooltip del valore, OBBL
 *   valueBounds: null, // limiti del tooltip del valore, null = bounds, FAC
 *   valueText: '120', // testo del tooltip del valore, null per ometterlo, FAC
 * });
 *
 * @param {import('./core.js').MinimoCharts} chartInstance - Istanza di `MinimoCharts`
 * @param {Object} params - Parametri
 * @param {Required<TooltipAttrs>} params.attrs - Attributi dei tooltip (vedi `parseTooltipAttrs`)
 * @param {{left: number, top: number, right: number, bottom: number}} params.bounds - Limiti entro cui mantenere i tooltip
 * @param {{x: number, y: number, placement: 'top'|'bottom'|'left'|'right'}} params.categoryAnchor - Ancoraggio del tooltip di categoria (senza offset)
 * @param {string|number|null} [params.categoryText] - Testo del tooltip di categoria; se null o vuoto il tooltip non viene creato (default: null)
 * @param {boolean} [params.debug] - Se true aggiunge l'attributo `data-debug-info` (default: false)
 * @param {(group: import('@svgdotjs/svg.js').G) => import('@svgdotjs/svg.js').Element} params.hitArea - Funzione che disegna nel gruppo l'area sensibile e la restituisce
 * @param {import('@svgdotjs/svg.js').G} params.layer - Gruppo dei tooltip (vedi `createTooltipLayer`)
 * @param {{x: number, y: number, placement: 'top'|'bottom'|'left'|'right'}} params.valueAnchor - Ancoraggio del tooltip del valore (a cui viene aggiunto `attrs.offset`)
 * @param {{left: number, top: number, right: number, bottom: number}|null} [params.valueBounds] - Limiti del tooltip del valore (es. l'area del grafico, per non sovrapporlo alle etichette di categoria); se null vengono usati quelli di `bounds` (default: null)
 * @param {string|number|null} [params.valueText] - Testo del tooltip del valore; se null o vuoto il tooltip non viene creato (default: null)
 * @returns {Promise<void>}
 */
export async function addValueTooltip(chartInstance, {
  layer,
  hitArea,
  valueText = null,
  valueAnchor,
  categoryText = null,
  categoryAnchor,
  bounds,
  valueBounds = null,
  attrs,
  debug = false,
}) {
  const hasValue = valueText != null && valueText !== '',
    hasCategory = categoryText != null && categoryText !== '';

  if(!hasValue && !hasCategory) {
    return;
  }

  const group = layer.group()
    .addClass('mc-tooltip')
    .attr({ 'data-debug-info': debug? `Tooltip: ${valueText ?? ''} / ${categoryText ?? ''}` : null });

  hitArea(group).addClass('mc-tooltip-hit');

  if(hasCategory) {
    await buildTooltip(chartInstance, {
      parent: group,
      text: categoryText,
      ...categoryAnchor,
      bounds,
      attrs
    });
  }

  // il tooltip del valore viene aggiunto per ultimo, così da restare sopra quello di categoria in caso di sovrapposizione
  if(hasValue) {
    await buildTooltip(chartInstance, {
      parent: group,
      text: valueText,
      ...valueAnchor,
      offset: attrs.offset,
      bounds: valueBounds ?? bounds,
      attrs
    });
  }
}

/**
 * Aggiunge al gruppo dei tooltip l'area sensibile di un'etichetta dell'asse delle categorie
 * e il relativo tooltip, sovrapposto all'etichetta.
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * await addCategoryTooltip(chartInstance, { // istanza di MinimoCharts, OBBL
 *   anchor: { x: 100, y: 270, placement: 'bottom' }, // ancoraggio del tooltip, OBBL
 *   attrs: parseTooltipAttrs(), // attributi del tooltip, OBBL
 *   bounds: { left: 0, top: 0, right: 600, bottom: 300 }, // limiti del tooltip, OBBL
 *   debug: false, // attributo data-debug-info, FAC
 *   hitArea: (g, box) => g.rect(40, box.height).move(80, box.y), // funzione che disegna l'area sensibile, OBBL
 *   layer: tooltipLayer, // gruppo restituito da createTooltipLayer, OBBL
 *   text: 'Settembre', // testo del tooltip, null per ometterlo, OBBL
 * });
 *
 * @param {import('./core.js').MinimoCharts} chartInstance - Istanza di `MinimoCharts`
 * @param {Object} params - Parametri
 * @param {{x: number, y: number, placement: 'top'|'bottom'|'left'|'right'}} params.anchor - Ancoraggio del tooltip (senza offset)
 * @param {Required<TooltipAttrs>} params.attrs - Attributi del tooltip (vedi `parseTooltipAttrs`)
 * @param {{left: number, top: number, right: number, bottom: number}} params.bounds - Limiti entro cui mantenere il tooltip
 * @param {boolean} [params.debug] - Se true aggiunge l'attributo `data-debug-info` (default: false)
 * @param {(group: import('@svgdotjs/svg.js').G, box: import('@svgdotjs/svg.js').Box) => import('@svgdotjs/svg.js').Element} params.hitArea - Funzione che disegna nel gruppo l'area sensibile e la restituisce; riceve anche il riquadro del tooltip (`box`), utile per dimensionarla
 * @param {import('@svgdotjs/svg.js').G} params.layer - Gruppo dei tooltip (vedi `createTooltipLayer`)
 * @param {string|number|null|undefined} params.text - Testo del tooltip; se null o vuoto il tooltip non viene creato
 * @returns {Promise<void>}
 */
export async function addCategoryTooltip(chartInstance, {
  layer,
  text,
  anchor,
  hitArea,
  bounds,
  attrs,
  debug = false,
}) {
  if(text == null || text === '') {
    return;
  }

  const group = layer.group()
    .addClass('mc-tooltip')
    .attr({ 'data-debug-info': debug? `Tooltip etichetta: ${text}` : null });

  const box = await buildTooltip(chartInstance, {
    parent: group,
    text,
    ...anchor,
    bounds,
    attrs
  });

  hitArea(group, box.bbox()).addClass('mc-tooltip-hit').back();
}

/**
 * Restituisce il testo del tooltip di categoria per l'indice indicato
 * @param {Array<string|number>|null|false} tooltipXLabels - Valore del parametro `tooltipXLabels`
 * @param {Array<string|number>} xLabels - Etichette di categoria del grafico
 * @param {number} idx - Indice della categoria
 * @returns {string|number|null} Il testo, o null se il tooltip non va mostrato
 */
export function getCategoryTooltipText(tooltipXLabels, xLabels, idx) {
  if(tooltipXLabels === false) {
    return null;
  }
  return (Array.isArray(tooltipXLabels)? tooltipXLabels : xLabels)?.[idx] ?? null;
}

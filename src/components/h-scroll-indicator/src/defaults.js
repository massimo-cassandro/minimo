/*
  Parametri di hScrollIndicator: default predefiniti e metadati usati per la lettura degli attributi `data-hsi-*`
  e per la validazione.
*/

/** @typedef {'top'|'bottom'|'both'} HsiPosition */

/**
 * @typedef {Object} HScrollIndicatorParams
 * @property {HsiPosition} position - Posizione dell'indicatore rispetto al contenitore: `'top'` (sopra), `'bottom'` (sotto), `'both'` (sopra e sotto)
 * @property {boolean} sticky - L'indicatore superiore resta visibile (`position: sticky`) mentre si scorre la pagina, entro il genitore del contenitore
 * @property {string|null} className - Classi aggiuntive dell'elemento indicatore
 * @property {boolean} debug - Avvisi sui parametri non riconosciuti anche fuori dall'ambiente di sviluppo
 */

/**
 * Default predefiniti.
 * @type {HScrollIndicatorParams}
 */
export const defaults = {
  position: 'top',
  sticky: false,
  className: null,
  debug: false,
};

/** Valori ammessi per `position` */
export const POSITIONS = /** @type {HsiPosition[]} */ (['top', 'bottom', 'both']);

/**
 * Parametri impostabili con gli attributi `data-hsi-*` (nome del parametro → tipo del valore).
 * @type {Object<string, 'string'|'boolean'>}
 */
export const attrParams = {
  position: 'string',
  sticky: 'boolean',
  className: 'string',
};

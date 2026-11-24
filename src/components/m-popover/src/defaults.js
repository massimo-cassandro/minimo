/*
  Parametri di mPopover: default predefiniti comuni, preset per tipo e metadati usati per la lettura degli attributi
  `data-minimo-popover-*` e per la validazione.
*/

/** @typedef {'tooltip'|'popup'} PopoverType */
/** @typedef {'hover'|'click'|'manual'} PopoverTrigger */
/**
 * @typedef {'top'|'top-start'|'top-end'|'right'|'right-start'|'right-end'|
 *   'bottom'|'bottom-start'|'bottom-end'|'left'|'left-start'|'left-end'} PopoverPlacement
 */

/**
 * Contenuto del popover: stringa (HTML o testo, vedi `html`), nodo DOM, oppure funzione che riceve il trigger e
 * l'istanza e restituisce una stringa, un nodo o una promessa di uno dei due.
 * @typedef {string|Node|((trigger: HTMLElement, instance: *) => string|Node|null|Promise<string|Node|null>)|null} PopoverContent
 */

/**
 * Callback del ciclo di vita. `onShow` può restituire `false` per annullare l'apertura.
 * @typedef {((instance: *, trigger: HTMLElement) => (void|boolean))|null} PopoverCallback
 */

/**
 * @typedef {Object} PopoverParams
 * @property {PopoverType|null} type - Tipo di popover, obbligatorio: `'tooltip'` o `'popup'`
 * @property {PopoverTrigger} trigger - Evento di apertura: `'hover'` (comprende il focus), `'click'`, `'manual'` (solo da codice)
 * @property {PopoverContent} content - Contenuto (ha la precedenza su `template`)
 * @property {string|HTMLElement|null} template - `<template>` (o elemento nascosto) da clonare come contenuto, o il suo id
 * @property {boolean} html - Se false, un contenuto stringa viene inserito come testo
 * @property {PopoverPlacement} placement - Posizione rispetto al trigger
 * @property {'flip'|'none'|PopoverPlacement[]} fallbacks - Posizioni alternative quando manca spazio
 * @property {number|string|null} offset - Distanza dal trigger (numero = px); null = token `--ppo-offset`
 * @property {number|string|null} maxWidth - Larghezza massima (numero = px); null = token `--ppo-max-width`
 * @property {string|null} extraClass - Classi aggiuntive dell'elemento popover
 * @property {{content?: string|null, loading?: string|null, error?: string|null}} classes - Classi aggiuntive delle parti interne
 * @property {number|[number, number]} delay - Ritardo in ms di apertura, o `[apertura, chiusura]` (solo con `trigger: 'hover'`)
 * @property {boolean} interactive - Il contenuto può ricevere clic e focus (con hover: resta aperto al passaggio del puntatore)
 * @property {boolean} focusContent - All'apertura sposta il focus nel popover (solo con `interactive`)
 * @property {boolean} cache - Contenuto da funzione: risultato memorizzato per trigger (false = funzione eseguita a ogni apertura)
 * @property {string|null} haspopup - Valore di `aria-haspopup` sul trigger (solo popup, es. `'menu'`, `'dialog'`)
 * @property {{loading?: string, error?: string}} labels - Testi
 * @property {PopoverCallback} onShow - Prima dell'apertura (restituendo `false` l'apertura viene annullata)
 * @property {PopoverCallback} onShown - Dopo l'apertura
 * @property {PopoverCallback} onHide - Prima della chiusura
 * @property {PopoverCallback} onHidden - Dopo la chiusura
 * @property {boolean} debug - Avvisi sui parametri non riconosciuti anche fuori dall'ambiente di sviluppo
 */

/**
 * Default predefiniti comuni a entrambi i tipi.
 * @type {PopoverParams}
 */
export const defaults = {
  type: null,
  trigger: 'click',
  content: null,
  template: null,
  html: true,
  placement: 'bottom',
  fallbacks: 'flip',
  offset: null,
  maxWidth: null,
  extraClass: null,
  classes: { content: null, loading: null, error: null },
  delay: 0,
  interactive: true,
  focusContent: false,
  cache: true,
  haspopup: null,
  labels: { loading: 'Caricamento…', error: 'Impossibile caricare il contenuto' },
  onShow: null,
  onShown: null,
  onHide: null,
  onHidden: null,
  debug: false,
};

/**
 * Preset per tipo, applicati sopra i default comuni.
 * @type {Record<PopoverType, Partial<PopoverParams>>}
 */
export const typePresets = {
  tooltip: {
    trigger: 'hover',
    placement: 'top',
    delay: [200, 100],
    interactive: false,
  },
  popup: {
    trigger: 'click',
    placement: 'bottom',
    delay: 0,
    interactive: true,
  },
};

/** Tipi ammessi */
export const TYPES = /** @type {PopoverType[]} */ (Object.keys(typePresets));

/** Trigger ammessi */
export const TRIGGERS = /** @type {PopoverTrigger[]} */ (['hover', 'click', 'manual']);

/** Posizioni ammesse */
export const PLACEMENTS = /** @type {PopoverPlacement[]} */ (['top', 'right', 'bottom', 'left']
  .flatMap(side => [side, `${side}-start`, `${side}-end`]));

/** Parametri oggetto, uniti in modo superficiale tra le sorgenti invece di essere sostituiti */
export const mergedParams = /** @type {(keyof PopoverParams)[]} */ (['classes', 'labels']);

/**
 * Parametri impostabili come attributi `data-minimo-popover-*` (nome in kebab-case, es. `focusContent` →
 * `data-minimo-popover-focus-content`), con il tipo usato per la conversione del valore.
 * Le funzioni (`content` da funzione, callback) e i parametri oggetto si impostano solo da JS.
 * @type {Record<string, 'string'|'boolean'|'length'|'delay'|'fallbacks'>}
 */
export const attrParams = {
  type: 'string',
  trigger: 'string',
  content: 'string',
  template: 'string',
  html: 'boolean',
  placement: 'string',
  fallbacks: 'fallbacks',
  offset: 'length',
  maxWidth: 'length',
  extraClass: 'string',
  delay: 'delay',
  interactive: 'boolean',
  focusContent: 'boolean',
  cache: 'boolean',
  haspopup: 'string',
  debug: 'boolean',
};

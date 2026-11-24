/*
  Posizionamento del popover rispetto al trigger.

  Con il supporto del CSS anchor positioning il posizionamento è interamente CSS (`m-popover.module.css`): l'attributo
  `data-ppo-placement` seleziona `position-area` e il margine verso il trigger, `position-try-fallbacks` (impostato
  inline) le alternative quando manca spazio.

  Senza supporto viene usato un posizionamento JS minimo: coordinate calcolate da `getBoundingClientRect()` del
  trigger, prova delle alternative quando il popover esce dalla finestra, ricalcolo su scroll e resize finché il
  popover resta aperto. Nessun polyfill.
*/

/** @typedef {import('./defaults.js').PopoverParams} PopoverParams */
/** @typedef {import('./defaults.js').PopoverPlacement} PopoverPlacement */

/**
 * True se il browser supporta il CSS anchor positioning con le proprietà nella forma attuale (`position-area`,
 * Chrome 129+; le versioni precedenti supportano `anchor-name` ma con nomi di proprietà diversi)
 */
export const supportsAnchor = typeof CSS !== 'undefined'
  && CSS.supports('anchor-name: --a') && CSS.supports('position-area: top');

/** Margine minimo dai bordi della finestra nel posizionamento JS, in px */
const VIEWPORT_MARGIN = 4;

/** Lato opposto */
const OPPOSITE = /** @type {Record<string, string>} */ ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' });


/**
 * Valore di `position-try-fallbacks` per il parametro `fallbacks`.
 *
 * @param {PopoverParams['fallbacks']} fallbacks
 * @returns {string}
 *
 * @example
 * tryFallbacks('flip');               // → 'flip-block, flip-inline, flip-block flip-inline'
 * tryFallbacks(['left', 'bottom']);   // → '--ppo-left, --ppo-bottom' (regole @position-try di m-popover.module.css)
 */
export function tryFallbacks(fallbacks) {
  if (fallbacks === 'flip') {
    return 'flip-block, flip-inline, flip-block flip-inline';
  }
  if (fallbacks === 'none' || !fallbacks.length) {
    return 'none';
  }
  return fallbacks.map(p => `--ppo-${p}`).join(', ');
}


/**
 * Applica la posizione all'elemento popover (attributo `data-ppo-placement` e `position-try-fallbacks`).
 *
 * @param {HTMLElement} popoverEl - Elemento popover
 * @param {PopoverParams} params - Parametri risolti
 * @returns {void}
 */
export function applyPlacement(popoverEl, params) {
  popoverEl.dataset.ppoPlacement = params.placement;
  popoverEl.style.setProperty('position-try-fallbacks', tryFallbacks(params.fallbacks));
}


/**
 * Calcola le coordinate (viewport) del popover per una posizione.
 *
 * @param {DOMRect} anchor - Rettangolo del trigger
 * @param {number} w - Larghezza del popover
 * @param {number} h - Altezza del popover
 * @param {PopoverPlacement} placement - Posizione
 * @param {number} offset - Distanza dal trigger, in px
 * @returns {{ top: number, left: number }}
 */
function coords(anchor, w, h, placement, offset) {

  const [side, align] = /** @type {[string, string|undefined]} */ (placement.split('-'));
  let top, left;

  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? anchor.top - h - offset : anchor.bottom + offset;
    left = align === 'start' ? anchor.left
      : align === 'end' ? anchor.right - w
        : anchor.left + (anchor.width - w) / 2;
  } else {
    left = side === 'left' ? anchor.left - w - offset : anchor.right + offset;
    top = align === 'start' ? anchor.top
      : align === 'end' ? anchor.bottom - h
        : anchor.top + (anchor.height - h) / 2;
  }

  return { top, left };
}


/**
 * Indica se il rettangolo è interamente contenuto nella finestra.
 * @param {{ top: number, left: number }} pos
 * @param {number} w
 * @param {number} h
 * @returns {boolean}
 */
function fits(pos, w, h) {
  return pos.top >= VIEWPORT_MARGIN && pos.left >= VIEWPORT_MARGIN
    && pos.top + h <= window.innerHeight - VIEWPORT_MARGIN
    && pos.left + w <= window.innerWidth - VIEWPORT_MARGIN;
}


/**
 * Posizionamento JS (browser senza anchor positioning): posiziona il popover aperto rispetto al trigger, provando
 * le alternative (`fallbacks`) se esce dalla finestra, e lo mantiene entro i bordi della finestra.
 *
 * @param {HTMLElement} popoverEl - Elemento popover (aperto)
 * @param {HTMLElement} trigger - Trigger
 * @param {PopoverParams} params - Parametri risolti
 * @param {number} offset - Distanza dal trigger, in px
 * @returns {void}
 */
function positionWithJs(popoverEl, trigger, params, offset) {

  const anchor = trigger.getBoundingClientRect();
  const { width: w, height: h } = popoverEl.getBoundingClientRect();

  /** @type {PopoverPlacement[]} */
  let candidates = [params.placement];
  if (params.fallbacks === 'flip') {
    const [s, align] = params.placement.split('-');
    candidates.push(/** @type {PopoverPlacement} */ (`${OPPOSITE[s]}${align ? `-${align}` : ''}`));
  } else if (Array.isArray(params.fallbacks)) {
    candidates = candidates.concat(params.fallbacks);
  }

  let pos = coords(anchor, w, h, candidates[0], offset);
  for (const placement of candidates) {
    const p = coords(anchor, w, h, placement, offset);
    if (fits(p, w, h)) {
      pos = p;
      break;
    }
  }

  // entro i bordi della finestra
  const maxLeft = window.innerWidth - w - VIEWPORT_MARGIN;
  const maxTop = window.innerHeight - h - VIEWPORT_MARGIN;
  popoverEl.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(pos.left, maxLeft))}px`;
  popoverEl.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(pos.top, maxTop))}px`;
}


/**
 * Avvia il posizionamento JS e il ricalcolo su scroll e resize.
 *
 * @param {HTMLElement} popoverEl - Elemento popover (aperto)
 * @param {HTMLElement} trigger - Trigger
 * @param {PopoverParams} params - Parametri risolti
 * @returns {{ update: () => void, stop: () => void }} `update` ricalcola la posizione (es. dopo il caricamento del
 *   contenuto), `stop` interrompe il ricalcolo; gli stili inline (top, left, margin) restano, perché durante la
 *   transizione di chiusura il popover è ancora visibile, e vengono reimpostati all'apertura successiva
 */
export function startJsPositioning(popoverEl, trigger, params) {

  // la distanza dal trigger è il margine (calcolato in px) impostato dal CSS sul lato rivolto verso il trigger;
  // letto una sola volta, poi i margini vengono azzerati e la posizione impostata con top/left
  popoverEl.style.removeProperty('margin');
  const side = params.placement.split('-')[0];
  const offset = parseFloat(getComputedStyle(popoverEl).getPropertyValue(`margin-${OPPOSITE[side]}`)) || 0;
  popoverEl.style.margin = '0';

  let frame = 0;
  const update = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => positionWithJs(popoverEl, trigger, params, offset));
  };

  // la posizione viene calcolata subito e ricalcolata dopo il primo frame (es. contenuto caricato nel frattempo)
  positionWithJs(popoverEl, trigger, params, offset);
  update();

  window.addEventListener('scroll', update, { capture: true, passive: true });
  window.addEventListener('resize', update, { passive: true });

  return {
    update,
    stop: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
    }
  };
}

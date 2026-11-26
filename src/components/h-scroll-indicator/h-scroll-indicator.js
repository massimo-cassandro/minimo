/*! minimo - h-scroll-indicator */
import * as styles from './h-scroll-indicator.module.css';
import { classnames } from '../../utilities/classnames.js';
import { consoleOnce } from '../../components-utilities/check-params.js';
import { PREFIX, isPlainObject, resolveParams } from './src/resolve-params.js';

/** @typedef {import('./src/defaults.js').HScrollIndicatorParams} HScrollIndicatorParams */
/** @typedef {import('./src/defaults.js').HsiPosition} HsiPosition */

/**
 * Parti di un indicatore.
 * @typedef {Object} HsiBar
 * @property {'top'|'bottom'} position - Posizione rispetto al contenitore
 * @property {HTMLElement} el - Elemento indicatore (fratello del contenitore)
 * @property {HTMLElement} track - Traccia (sfondo)
 * @property {HTMLElement} thumb - Cursore
 */

/** Classe per l'attivazione dichiarativa (vedi `hScrollIndicator.autoInit()`) */
export const AUTO_CLASS = 'h-scroll-indicator';

/** Istanze attive, per contenitore: impedisce la doppia inizializzazione */
/** @type {WeakMap<HTMLElement, HScrollIndicator>} */
const instances = new WeakMap();

/** Differenza minima (px) tra `scrollWidth` e `clientWidth` per considerare il contenuto in overflow (arrotondamenti) */
const OVERFLOW_TOLERANCE = 1;

/**
 * True se l'utente ha chiesto di ridurre le animazioni.
 * @returns {boolean}
 */
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;


/**
 * Indicatore di scroll orizzontale di un contenitore (vedi `hScrollIndicator()`).
 */
export class HScrollIndicator {

  /** @type {number} id del requestAnimationFrame in sospeso (0 = nessuno) */
  #raf = 0;

  /** @type {AbortController} rimuove tutti i listener in `destroy()` */
  #abort = new AbortController();

  /** @type {ResizeObserver|null} */
  #resizeObserver = null;

  /** @type {MutationObserver|null} */
  #mutationObserver = null;

  /** @type {Element|null} primo figlio osservato dal ResizeObserver */
  #observedChild = null;

  /** @type {{ pointerId: number, startX: number, startScroll: number, factor: number, bar: HsiBar }|null} */
  #drag = null;

  /**
   * @param {HTMLElement} scroller - Il contenitore che scorre in orizzontale
   * @param {HScrollIndicatorParams} params - Parametri risolti
   */
  constructor(scroller, params) {

    /** Il contenitore che scorre */
    this.scroller = scroller;

    /** Parametri risolti */
    this.params = params;

    /** True dopo `destroy()` */
    this.destroyed = false;

    const positions = /** @type {('top'|'bottom')[]} */ (params.position === 'both' ? ['top', 'bottom'] : [params.position]);

    /**
     * Indicatori creati (uno, o due con `position: 'both'`)
     * @type {HsiBar[]}
     */
    this.bars = positions.map(position => this.#buildBar(position));

    const { signal } = this.#abort;

    scroller.addEventListener('scroll', () => this.#schedule(), { passive: true, signal });

    // il contenuto può cambiare larghezza (righe nuove, paginazione, ricaricamento): si osservano il contenitore e il
    // suo primo figlio; il MutationObserver aggiorna il figlio osservato quando viene sostituito
    this.#resizeObserver = new ResizeObserver(() => this.#schedule());
    this.#resizeObserver.observe(scroller);
    this.#observeFirstChild();

    this.#mutationObserver = new MutationObserver(() => {
      this.#observeFirstChild();
      this.#schedule();
    });
    this.#mutationObserver.observe(scroller, { childList: true });

    instances.set(scroller, this);
    this.update();
  }


  /**
   * Crea un indicatore e lo inserisce prima (`top`) o dopo (`bottom`) il contenitore.
   *
   * ```
   * div.indicator[.sticky][className][aria-hidden=true][hidden]
   *   div.track
   *     div.thumb
   * ```
   *
   * @param {'top'|'bottom'} position
   * @returns {HsiBar}
   */
  #buildBar(position) {

    const el = document.createElement('div');
    el.className = classnames(
      styles.indicator,
      {[styles.sticky]: position === 'top' && this.params.sticky },
      this.params.className
    );
    // l'indicatore duplica la barra di scroll nativa: escluso dall'albero di accessibilità (da tastiera si scorre
    // il contenitore)
    el.setAttribute('aria-hidden', 'true');
    el.hidden = true;

    const track = document.createElement('div');
    track.className = styles.track;

    const thumb = document.createElement('div');
    thumb.className = styles.thumb;

    track.append(thumb);
    el.append(track);

    this.scroller.insertAdjacentElement(position === 'top' ? 'beforebegin' : 'afterend', el);

    /** @type {HsiBar} */
    const bar = { position, el, track, thumb };

    const { signal } = this.#abort;
    el.addEventListener('pointerdown', e => this.#onPointerDown(e, bar), { signal });
    thumb.addEventListener('pointermove', e => this.#onPointerMove(e), { signal });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => {
      thumb.addEventListener(type, e => this.#endDrag(/** @type {PointerEvent} */ (e)), { signal });
    });

    return bar;
  }


  /** Aggiorna l'elemento osservato come primo figlio del contenitore */
  #observeFirstChild() {
    const child = this.scroller.firstElementChild;
    if (child === this.#observedChild) {
      return;
    }
    if (this.#observedChild) {
      this.#resizeObserver?.unobserve(this.#observedChild);
    }
    this.#observedChild = child;
    if (child) {
      this.#resizeObserver?.observe(child);
    }
  }


  /**
   * Misure del contenitore.
   * @returns {{ clientWidth: number, scrollWidth: number, maxScroll: number, overflow: boolean }}
   */
  #measure() {
    const { clientWidth, scrollWidth } = this.scroller;
    const maxScroll = scrollWidth - clientWidth;
    return { clientWidth, scrollWidth, maxScroll, overflow: maxScroll > OVERFLOW_TOLERANCE };
  }


  /** Aggiornamento al frame successivo (scroll, resize): più eventi nello stesso frame producono un solo calcolo */
  #schedule() {
    if (!this.#raf && !this.destroyed) {
      this.#raf = requestAnimationFrame(() => this.update());
    }
  }


  /**
   * Ricalcola subito dimensione e posizione del cursore e visibilità dell'indicatore. Di norma non serve chiamarlo:
   * l'indicatore si aggiorna da solo allo scroll e quando cambiano le dimensioni del contenitore o del suo primo figlio.
   *
   * @returns {void}
   *
   * @example
   * hsi.update();
   */
  update() {

    if (this.#raf) {
      cancelAnimationFrame(this.#raf);
      this.#raf = 0;
    }
    if (this.destroyed) {
      return;
    }

    const { clientWidth, scrollWidth, maxScroll, overflow } = this.#measure();

    // con `direction: rtl` scrollLeft va da 0 a -maxScroll: il valore assoluto dà la posizione dall'inizio
    const progress = overflow ? Math.min(1, Math.max(0, Math.abs(this.scroller.scrollLeft) / maxScroll)) : 0;
    const ratio = overflow ? clientWidth / scrollWidth : 1;

    this.bars.forEach(({ el }) => {
      el.hidden = !overflow;
      if (overflow) {
        el.style.setProperty('--_hsi-ratio', ratio.toFixed(5));
        el.style.setProperty('--_hsi-progress', progress.toFixed(5));
      }
    });
  }


  /**
   * Inizio del trascinamento del cursore, o clic sulla traccia.
   *
   * Clic sulla traccia: il contenitore scorre di una schermata (la sua larghezza visibile) verso il punto cliccato,
   * come la barra di scroll nativa di macOS.
   *
   * @param {PointerEvent} e
   * @param {HsiBar} bar
   */
  #onPointerDown(e, bar) {

    if (e.button !== 0 || this.#drag) {
      return;
    }

    const { clientWidth, maxScroll, overflow } = this.#measure();
    if (!overflow) {
      return;
    }

    e.preventDefault();
    const thumbRect = bar.thumb.getBoundingClientRect();

    if (e.target === bar.thumb) {
      const free = bar.track.getBoundingClientRect().width - thumbRect.width;
      if (free <= 0) {
        return;
      }
      // il calcolo usa coordinate fisiche: funziona anche con `direction: rtl` (scrollLeft negativo)
      this.#drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startScroll: this.scroller.scrollLeft,
        factor: maxScroll / free,
        bar,
      };
      bar.thumb.setPointerCapture(e.pointerId);
      bar.el.classList.add(styles.dragging);
      return;
    }

    const direction = e.clientX < thumbRect.left ? -1 : (e.clientX > thumbRect.right ? 1 : 0);
    if (direction) {
      this.scroller.scrollBy({ left: direction * clientWidth, behavior: reducedMotion() ? 'instant' : 'smooth' });
    }
  }


  /**
   * Trascinamento del cursore.
   * @param {PointerEvent} e
   */
  #onPointerMove(e) {
    if (!this.#drag || e.pointerId !== this.#drag.pointerId) {
      return;
    }
    const { startX, startScroll, factor } = this.#drag;
    // `instant`: un eventuale `scroll-behavior: smooth` del contenitore renderebbe il trascinamento poco reattivo
    this.scroller.scrollTo({ left: startScroll + (e.clientX - startX) * factor, behavior: 'instant' });
  }


  /**
   * Fine del trascinamento.
   * @param {PointerEvent} e
   */
  #endDrag(e) {
    if (!this.#drag || e.pointerId !== this.#drag.pointerId) {
      return;
    }
    const { bar } = this.#drag;
    this.#drag = null;
    bar.el.classList.remove(styles.dragging);
    if (bar.thumb.hasPointerCapture(e.pointerId)) {
      bar.thumb.releasePointerCapture(e.pointerId);
    }
  }


  /**
   * Rimuove gli indicatori, i listener e gli observer. Il contenitore non viene modificato. Dopo `destroy()` lo
   * stesso contenitore può essere inizializzato di nuovo.
   *
   * @returns {void}
   *
   * @example
   * hsi.destroy();
   */
  destroy() {

    if (this.destroyed) {
      return;
    }
    this.destroyed = true;

    if (this.#raf) {
      cancelAnimationFrame(this.#raf);
      this.#raf = 0;
    }
    this.#abort.abort();
    this.#resizeObserver?.disconnect();
    this.#mutationObserver?.disconnect();
    this.#resizeObserver = null;
    this.#mutationObserver = null;
    this.#observedChild = null;
    this.#drag = null;

    this.bars.forEach(({ el }) => el.remove());
    this.bars = [];

    if (instances.get(this.scroller) === this) {
      instances.delete(this.scroller);
    }
  }
}


/**
 * Inizializza un contenitore (o restituisce l'istanza già presente).
 *
 * @param {HTMLElement} el
 * @param {Partial<HScrollIndicatorParams>} options
 * @param {Partial<HScrollIndicatorParams>} [base={}] (default: {})
 * @returns {HScrollIndicator|null}
 */
function initOne(el, options, base = {}) {

  const existing = instances.get(el);
  if (existing) {
    return existing;
  }

  if (!el.parentElement) {
    consoleOnce('error', `[${PREFIX}] il contenitore deve essere inserito nel documento: l'indicatore viene aggiunto come suo fratello`, el);
    return null;
  }

  return new HScrollIndicator(el, resolveParams(el, options, base));
}


/**
 * Risolve il target in un elenco di elementi HTML.
 * @param {HTMLElement|string|Iterable<Element>} target
 * @returns {HTMLElement[]}
 */
function toElements(target) {
  if (typeof target === 'string') {
    return [...document.querySelectorAll(target)].filter(el => el instanceof HTMLElement);
  }
  if (target instanceof HTMLElement) {
    return [target];
  }
  if (target && typeof (/** @type {*} */ (target))[Symbol.iterator] === 'function') {
    return [.../** @type {Iterable<Element>} */ (target)].filter(el => el instanceof HTMLElement);
  }
  return [];
}


/**
 * @overload
 * @param {HTMLElement} target
 * @param {Partial<HScrollIndicatorParams>} [options]
 * @returns {HScrollIndicator|null}
 */
/**
 * @overload
 * @param {string|Iterable<Element>} target
 * @param {Partial<HScrollIndicatorParams>} [options]
 * @returns {HScrollIndicator[]}
 */
/**
 * Aggiunge a un contenitore con scroll orizzontale (es. `.table-responsive`) un indicatore sottile, sempre visibile
 * quando il contenuto è più largo del contenitore: mostra quale parte del contenuto si sta vedendo e si può usare
 * per scorrere (trascinamento del cursore, clic sulla traccia). Senza overflow l'indicatore è nascosto.
 *
 * L'indicatore è un elemento fratello del contenitore (prima, dopo o entrambi); il contenitore e la sua barra di
 * scroll nativa non vengono modificati. Se il contenitore è già inizializzato viene restituita l'istanza esistente
 * (le nuove opzioni vengono ignorate: per cambiarle, `destroy()` e nuova inizializzazione).
 *
 * Con un elemento restituisce l'istanza (o null se l'elemento non è nel documento); con un selettore o un elenco di
 * elementi restituisce l'array delle istanze.
 *
 * @param {HTMLElement|string|Iterable<Element>} target - Contenitore, suo selettore o elenco di contenitori
 * @param {Partial<HScrollIndicatorParams>} [options={}] - Opzioni (hanno la precedenza sugli attributi `data-hsi-*`) (default: {})
 * @returns {HScrollIndicator|null|HScrollIndicator[]}
 *
 * @example
 * // Tutti i parametri (valori di default):
 * hScrollIndicator(el, {
 *   position: 'top', // 'top' | 'bottom' | 'both', FAC
 *   sticky: false, // indicatore superiore sticky durante lo scroll della pagina, FAC
 *   className: null, // classi aggiuntive dell'indicatore, FAC
 *   debug: false, // avvisi sui parametri non riconosciuti anche in produzione, FAC
 * });
 *
 * @example
 * const hsi = hScrollIndicator(document.querySelector('.table-responsive'), { position: 'both' });
 * hsi.update();
 * hsi.destroy();
 */
export function hScrollIndicator(target, options = {}) {

  const opts = isPlainObject(options) ? options : {};

  if (target instanceof HTMLElement) {
    return initOne(target, opts);
  }

  const elements = toElements(target);
  if (!elements.length) {
    consoleOnce('error', `[${PREFIX}] hScrollIndicator(): nessun contenitore trovato`, target);
  }
  return /** @type {HScrollIndicator[]} */ (elements.map(el => initOne(el, opts)).filter(Boolean));
}


/**
 * Attiva tutti i contenitori con la classe `h-scroll-indicator` dentro `root`. I parametri si possono indicare con
 * gli attributi `data-hsi-*` (`data-hsi-position`, `data-hsi-sticky`, `data-hsi-class-name`). Chiamato più volte
 * attiva solo i contenitori nuovi.
 *
 * @param {ParentNode} [root=document] - Contenitore in cui cercare (default: document)
 * @param {Partial<HScrollIndicatorParams>} [options={}] - Opzioni comuni, meno prioritarie degli attributi (default: {})
 * @returns {HScrollIndicator[]} Le istanze (comprese quelle già esistenti)
 *
 * @example
 * // <div class="table-responsive h-scroll-indicator" tabindex="0" data-hsi-position="both">…</div>
 * hScrollIndicator.autoInit();
 */
hScrollIndicator.autoInit = function(root = document, options = {}) {
  const base = isPlainObject(options) ? options : {};
  return /** @type {HScrollIndicator[]} */ ([...root.querySelectorAll(`.${AUTO_CLASS}`)]
    .filter(el => el instanceof HTMLElement)
    .map(el => initOne(/** @type {HTMLElement} */ (el), {}, base))
    .filter(Boolean));
};


/**
 * Istanza attiva di un contenitore.
 *
 * @param {HTMLElement} el - Il contenitore
 * @returns {HScrollIndicator|null}
 *
 * @example
 * hScrollIndicator.get(el)?.destroy();
 */
hScrollIndicator.get = function(el) {
  return instances.get(el) ?? null;
};

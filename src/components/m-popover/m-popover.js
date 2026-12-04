/*! minimo - Popover */
import * as styles from './m-popover.module.css';
import { classnames } from '../../utilities/classnames.js';
import { consoleOnce, isDevEnv } from '../../components-utilities/check-params.js';
import { ATTR_PREFIX, PREFIX, checkObject, isPlainObject, resolveParams } from './src/resolve-params.js';
import { isValidContent, renderError, renderLoading, renderValue, templateContent } from './src/content.js';
import { applyPlacement, startJsPositioning, supportsAnchor } from './src/positioning.js';

/** @typedef {import('./src/defaults.js').PopoverParams} PopoverParams */
/** @typedef {import('./src/defaults.js').PopoverType} PopoverType */
/** @typedef {import('./src/defaults.js').PopoverContent} PopoverContent */

/**
 * Default a livello di progetto, impostati con `mPopover.setDefaults()`: chiavi generiche più gli eventuali
 * sotto-oggetti `tooltip` e `popup`, applicati solo al tipo corrispondente.
 * @typedef {Partial<Omit<PopoverParams, 'type'>> & { tooltip?: Partial<Omit<PopoverParams, 'type'>>, popup?: Partial<Omit<PopoverParams, 'type'>> }} PopoverDefaults
 */

/**
 * Dettaglio degli eventi `ppo:*`.
 * @typedef {Object} PopoverEventDetail
 * @property {PopoverInstance} instance - Istanza
 * @property {HTMLElement} trigger - Trigger interessato
 * @property {HTMLElement} popover - Elemento popover
 */

/** @type {PopoverDefaults} */
let projectDefaults = {};

/** Contatore per id e anchor name univoci nella pagina */
let counter = 0;

/** Istanza con il tooltip aperto (un solo tooltip aperto alla volta) */
/** @type {PopoverInstance|null} */
let openTooltip = null;

/** Istanze create da `mPopover.autoInit()`, per root */
/** @type {WeakMap<Element|Document, PopoverInstance>} */
const autoInstances = new WeakMap();

/**
 * True se `el` può essere un trigger: elemento HTML o SVG (es. le aree di una mappa disegnata con `<path>`).
 * @param {*} el
 * @returns {el is HTMLElement}
 */
const isTriggerEl = el => el instanceof HTMLElement || el instanceof SVGElement;

/** True se il browser supporta `popover="hint"` (attributo enumerato: un valore non supportato viene letto come `manual`) */
const supportsHint = typeof document !== 'undefined' && (() => {
  const el = document.createElement('div');
  el.setAttribute('popover', 'hint');
  return el.popover === 'hint';
})();

/** Selettore degli elementi che possono ricevere il focus */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"], details > summary';

/** Ritardo minimo di chiusura per i popover `interactive` aperti con hover, per raggiungere il popover col puntatore */
const INTERACTIVE_HIDE_DELAY = 100;


/**
 * Converte un valore di lunghezza (numero = px) in stringa CSS.
 * @param {number|string} value
 * @returns {string}
 */
const cssLength = value => typeof value === 'number' ? `${value}px` : value;

/**
 * Aggiunge o rimuove un id da un attributo che contiene un elenco di id (es. `aria-describedby`).
 * @param {HTMLElement} el
 * @param {string} attr
 * @param {string} id
 * @param {boolean} add
 * @returns {void}
 */
function toggleIdRef(el, attr, id, add) {
  const ids = (el.getAttribute(attr) ?? '').split(/\s+/).filter(v => v && v !== id);
  if (add) {
    ids.push(id);
  }
  if (ids.length) {
    el.setAttribute(attr, ids.join(' '));
  } else {
    el.removeAttribute(attr);
  }
}


/**
 * Istanza di popover: un solo elemento `[popover]` condiviso da uno o più trigger (elementi indicati, o tutti gli
 * elementi che corrispondono a un selettore dentro un root, anche aggiunti dopo l'inizializzazione).
 * Si crea con `mPopover()`, `mPopover.delegate()` o `mPopover.autoInit()`.
 */
class PopoverInstance {

  /** @type {Element|Document} */ #root;
  /** @type {string|null} */ #selector;
  /** @type {HTMLElement[]|null} */ #elements;
  /** @type {Partial<PopoverParams>} */ #options;

  /** @type {HTMLElement|null} */ #popoverEl = null;
  /** @type {HTMLElement|null} */ #contentEl = null;
  /** @type {HTMLElement|null} */ #active = null;
  /** @type {PopoverParams|null} */ #params = null;

  #id = '';
  #anchorName = '';
  /**
   * Trigger che ha l'`anchor-name` dell'istanza e suo valore inline precedente, ripristinato quando l'ancora passa a
   * un altro trigger o con `destroy()` (non alla chiusura, vedi `#onClosing`)
   * @type {{ trigger: HTMLElement, prev: string }|null}
   */
  #anchored = null;

  /** @type {ReturnType<typeof setTimeout>|undefined} */ #showTimer;
  /** @type {ReturnType<typeof setTimeout>|undefined} */ #hideTimer;
  /** @type {HTMLElement|null} trigger della prossima apertura programmata */ #pendingTrigger = null;

  /** Risultati dei contenuti da funzione, per trigger */
  /** @type {WeakMap<HTMLElement, string|Node>} */ #cache = new WeakMap();
  /** Contatore delle richieste di contenuto, per scartare i risultati asincroni superati */
  #request = 0;
  /** Contenuto impostato con `setContent()` (`undefined` = nessuno) */
  /** @type {PopoverContent|undefined} */ #contentOverride = undefined;

  /** @type {{ update: () => void, stop: () => void }|null} */ #jsPositioning = null;
  /** True se il popover era aperto sul trigger premuto (vedi `#onPointerdown`) */
  #wasOpenOnPointerdown = false;

  #controller = new AbortController();
  /** @type {AbortController|null} listener attivi solo con il popover aperto (Esc e clic esterno per `popover=manual`) */
  #openController = null;

  /**
   * @param {Element|Document} root - Elemento su cui vengono registrati i listener delegati
   * @param {string|null} selector - Selettore dei trigger (modalità delegata)
   * @param {HTMLElement[]|null} elements - Trigger (modalità con elementi indicati)
   * @param {Partial<PopoverParams>} options - Opzioni
   */
  constructor(root, selector, elements, options) {
    this.#root = root;
    this.#selector = selector;
    this.#elements = elements;
    this.#options = options;

    const n = ++counter;
    this.#id = `ppo-${n}`;
    this.#anchorName = `--ppo-anchor-${n}`;

    if (isDevEnv() || options.debug) {
      checkObject(options, 'opzioni', elements?.[0] ?? null);
    }

    const signal = this.#controller.signal;
    (elements ?? [root]).forEach(target => {
      target.addEventListener('pointerover', e => this.#onPointerover(/** @type {PointerEvent} */ (e)), { signal });
      target.addEventListener('pointerout', e => this.#onPointerout(/** @type {PointerEvent} */ (e)), { signal });
      target.addEventListener('focusin', e => this.#onFocusin(/** @type {FocusEvent} */ (e)), { signal });
      target.addEventListener('focusout', e => this.#onFocusout(/** @type {FocusEvent} */ (e)), { signal });
      target.addEventListener('pointerdown', e => this.#onPointerdown(/** @type {PointerEvent} */ (e)), { signal });
      target.addEventListener('click', e => this.#onClick(/** @type {MouseEvent} */ (e)), { signal });
    });

    // stato iniziale ARIA dei popup aperti con clic (solo con elementi indicati: i trigger delegati non sono noti)
    elements?.forEach(el => {
      const params = resolveParams(el, this.#options, projectDefaults);
      if (params?.type === 'popup') {
        el.setAttribute('aria-expanded', 'false');
        if (params.haspopup) {
          el.setAttribute('aria-haspopup', String(params.haspopup));
        }
      }
    });
  }

  // ─── Proprietà ────────────────────────────────────────────────────────────

  /** Elemento `[popover]` (null fino alla prima apertura) */
  get popoverEl() { return this.#popoverEl; }

  /** Contenitore del contenuto, dentro l'elemento popover (null fino alla prima apertura) */
  get contentEl() { return this.#contentEl; }

  /** Trigger a cui è agganciato il popover aperto (null se chiuso) */
  get activeTrigger() { return this.isOpen ? this.#active : null; }

  /** True se il popover è aperto */
  get isOpen() { return this.#popoverEl?.matches(':popover-open') ?? false; }

  // ─── Trigger ──────────────────────────────────────────────────────────────

  /**
   * Trigger che contiene `target`, o null. Gli elementi dentro il popover non sono mai trigger dell'istanza.
   * @param {EventTarget|null} target
   * @returns {HTMLElement|null}
   */
  #match(target) {
    if (!(target instanceof Element) || this.#popoverEl?.contains(target)) {
      return null;
    }
    if (this.#elements) {
      return this.#elements.find(el => el.contains(target)) ?? null;
    }
    const el = /** @type {HTMLElement|null} */ (target.closest(/** @type {string} */ (this.#selector)));
    return el && this.#root.contains(el) ? el : null;
  }

  /**
   * Parametri del trigger (null se `type` manca o non è valido).
   * @param {HTMLElement} trigger
   * @returns {PopoverParams|null}
   */
  #resolve(trigger) {
    const options = this.#contentOverride !== undefined
      ? { ...this.#options, content: this.#contentOverride }
      : this.#options;
    return resolveParams(trigger, options, projectDefaults);
  }

  /**
   * Ritardi di apertura e chiusura in ms.
   * @param {PopoverParams} params
   * @returns {[number, number]}
   */
  static #delays(params) {
    const [open, close = 0] = Array.isArray(params.delay) ? params.delay : [params.delay, 0];
    return [open, params.interactive ? Math.max(close, INTERACTIVE_HIDE_DELAY) : close];
  }

  // ─── Listener ─────────────────────────────────────────────────────────────

  /** @param {PointerEvent} e */
  #onPointerover(e) {
    const trigger = this.#match(e.target);
    const params = trigger && this.#resolve(trigger);
    if (trigger && params?.trigger === 'hover') {
      this.#scheduleShow(trigger, PopoverInstance.#delays(params)[0]);
    }
  }

  /** @param {PointerEvent} e */
  #onPointerout(e) {
    const trigger = this.#match(e.target);
    const related = /** @type {Node|null} */ (e.relatedTarget);
    if (!trigger || (related && trigger.contains(related))) {
      return;
    }
    const params = this.#resolve(trigger);
    if (params?.trigger !== 'hover') {
      return;
    }
    if (params.interactive && related && this.#popoverEl?.contains(related)) {
      return;
    }
    this.#scheduleHide(PopoverInstance.#delays(params)[1]);
  }

  /** @param {FocusEvent} e */
  #onFocusin(e) {
    const trigger = this.#match(e.target);
    if (trigger && this.#resolve(trigger)?.trigger === 'hover') {
      // da tastiera il popover si apre senza ritardo
      this.#scheduleShow(trigger, 0);
    }
  }

  /** @param {FocusEvent} e */
  #onFocusout(e) {
    const trigger = this.#match(e.target);
    const related = /** @type {Node|null} */ (e.relatedTarget);
    if (!trigger || (related && trigger.contains(related))) {
      return;
    }
    const params = this.#resolve(trigger);
    if (params?.trigger !== 'hover' || (params.interactive && related && this.#popoverEl?.contains(related))) {
      return;
    }
    this.#scheduleHide(0);
  }

  /**
   * Registra se il popover era aperto sul trigger premuto: con `popover="auto"` il clic sul trigger chiude il
   * popover (light dismiss) prima dell'evento `click`, che altrimenti lo riaprirebbe.
   * @param {PointerEvent} e
   */
  #onPointerdown(e) {
    const trigger = this.#match(e.target);
    this.#wasOpenOnPointerdown = Boolean(trigger) && this.isOpen && this.#active === trigger;
  }

  /** @param {MouseEvent} e */
  #onClick(e) {
    const trigger = this.#match(e.target);
    const wasOpen = this.#wasOpenOnPointerdown;
    this.#wasOpenOnPointerdown = false;

    if (!trigger || this.#resolve(trigger)?.trigger !== 'click') {
      return;
    }
    if (trigger instanceof HTMLAnchorElement) {
      e.preventDefault();
    }
    if (wasOpen || (this.isOpen && this.#active === trigger)) {
      this.hide();
    } else {
      this.show(trigger);
    }
  }

  /**
   * @param {HTMLElement} trigger
   * @param {number} delay
   */
  #scheduleShow(trigger, delay) {
    clearTimeout(this.#hideTimer);
    if ((this.isOpen && this.#active === trigger) || this.#pendingTrigger === trigger) {
      return;
    }
    clearTimeout(this.#showTimer);
    this.#pendingTrigger = trigger;
    const show = () => {
      this.#pendingTrigger = null;
      this.show(trigger);
    };
    if (delay > 0) {
      this.#showTimer = setTimeout(show, delay);
    } else {
      show();
    }
  }

  /** @param {number} delay */
  #scheduleHide(delay) {
    clearTimeout(this.#showTimer);
    this.#pendingTrigger = null;
    clearTimeout(this.#hideTimer);
    if (!this.isOpen) {
      return;
    }
    if (delay > 0) {
      this.#hideTimer = setTimeout(() => this.hide(), delay);
    } else {
      this.hide();
    }
  }

  // ─── Elemento popover ─────────────────────────────────────────────────────

  /**
   * Crea l'elemento popover (alla prima apertura).
   * @returns {HTMLElement}
   */
  #createPopover() {
    const popoverEl = document.createElement('div');
    popoverEl.id = this.#id;

    const contentEl = document.createElement('div');
    popoverEl.append(contentEl);

    const signal = this.#controller.signal;
    popoverEl.addEventListener('beforetoggle', e => {
      if (/** @type {ToggleEvent} */ (e).newState === 'closed') {
        this.#onClosing();
      }
    }, { signal });

    // popover interattivi aperti con hover: restano aperti mentre il puntatore o il focus sono nel popover
    popoverEl.addEventListener('pointerenter', () => clearTimeout(this.#hideTimer), { signal });
    popoverEl.addEventListener('pointerleave', e => {
      const related = /** @type {Node|null} */ (e.relatedTarget);
      if (this.#params?.trigger === 'hover' && !(related && this.#active?.contains(related))) {
        this.#scheduleHide(PopoverInstance.#delays(this.#params)[1]);
      }
    }, { signal });
    popoverEl.addEventListener('focusout', e => {
      const related = /** @type {Node|null} */ (e.relatedTarget);
      if (this.#params?.trigger === 'hover' && !(related && (popoverEl.contains(related) || this.#active?.contains(related)))) {
        this.#scheduleHide(0);
      }
    }, { signal });

    this.#popoverEl = popoverEl;
    this.#contentEl = contentEl;
    return popoverEl;
  }

  /**
   * Imposta attributi, classi e custom properties dell'elemento popover per i parametri del trigger.
   * @param {HTMLElement} popoverEl
   * @param {PopoverParams} params
   */
  #setupPopover(popoverEl, params) {
    const isTooltip = params.type === 'tooltip';

    popoverEl.setAttribute('popover', isTooltip ? (supportsHint ? 'hint' : 'manual') : 'auto');
    popoverEl.className = classnames(styles.popover, params.extraClass);
    popoverEl.dataset.ppoType = params.type ?? '';

    if (isTooltip) {
      popoverEl.setAttribute('role', 'tooltip');
    } else if (params.haspopup === 'dialog') {
      popoverEl.setAttribute('role', 'dialog');
    } else {
      popoverEl.removeAttribute('role');
    }

    /** @type {[string, number|string|null][]} */ ([['--ppo-offset', params.offset], ['--ppo-max-width', params.maxWidth]])
      .forEach(([prop, value]) => {
        if (value === null) {
          popoverEl.style.removeProperty(prop);
        } else {
          popoverEl.style.setProperty(prop, cssLength(value));
        }
      });

    applyPlacement(popoverEl, params);
  }

  /**
   * Inserisce il contenuto per il trigger. Con un contenuto asincrono mostra lo spinner fino alla risoluzione.
   * @param {HTMLElement} trigger
   * @param {PopoverParams} params
   * @returns {boolean} false se non c'è alcun contenuto da mostrare
   */
  #renderContent(trigger, params) {
    const contentEl = /** @type {HTMLElement} */ (this.#contentEl);
    contentEl.className = classnames(styles.content, params.classes.content);

    const request = ++this.#request;
    const { content } = params;

    if (typeof content === 'function') {

      if (params.cache && this.#cache.has(trigger)) {
        renderValue(contentEl, /** @type {string|Node} */ (this.#cache.get(trigger)), params.html);
        return true;
      }

      /** @param {*} value */
      const done = value => {
        if (!isValidContent(value)) {
          consoleOnce('error', `[${PREFIX}] la funzione \`content\` non ha restituito un contenuto valido (stringa non vuota o nodo)`, trigger);
          renderError(contentEl, params);
          return;
        }
        if (params.cache) {
          this.#cache.set(trigger, value);
        }
        renderValue(contentEl, value, params.html);
      };

      /** @param {*} err */
      const fail = err => {
        // eslint-disable-next-line no-console
        console.error(`[${PREFIX}] errore nel caricamento del contenuto`, err, trigger);
        renderError(contentEl, params);
      };

      let result;
      try {
        result = content(trigger, this);
      } catch (err) {
        fail(err);
        return true;
      }

      if (result && typeof (/** @type {*} */ (result)).then === 'function') {
        renderLoading(contentEl, params);
        /** @type {Promise<*>} */ (result).then(
          value => {
            // risultato superato (popover chiuso o agganciato a un altro trigger nel frattempo)
            if (request !== this.#request || this.#active !== trigger || !this.isOpen) {
              if (params.cache && isValidContent(value)) {
                this.#cache.set(trigger, value);
              }
              return;
            }
            done(value);
            this.#jsPositioning?.update();
          },
          err => {
            if (request === this.#request && this.#active === trigger) {
              fail(err);
            }
          }
        );
      } else {
        done(result);
      }
      return true;
    }

    const value = isValidContent(content) ? content
      : (params.template !== null ? templateContent(params.template, trigger) : null);

    if (!isValidContent(value)) {
      consoleOnce('error', `[${PREFIX}] contenuto mancante: indicare \`content\` o \`template\` (opzioni o attributi \`${ATTR_PREFIX}\`, \`${ATTR_PREFIX}-content\`, \`${ATTR_PREFIX}-template\`)`, trigger);
      return false;
    }

    renderValue(contentEl, value, params.html);
    return true;
  }

  /**
   * Emette un evento `ppo:*` sul trigger e chiama la callback corrispondente.
   * @param {'show'|'shown'|'hide'|'hidden'} name
   * @param {HTMLElement} trigger
   * @param {PopoverParams} params
   * @returns {boolean} false se l'evento è stato annullato (solo `show`)
   */
  #emit(name, trigger, params) {
    const callback = params[/** @type {'onShow'|'onShown'|'onHide'|'onHidden'} */ (`on${name[0].toUpperCase()}${name.slice(1)}`)];
    const result = typeof callback === 'function' ? callback(this, trigger) : undefined;

    /** @type {CustomEvent<PopoverEventDetail>} */
    const event = new CustomEvent(`ppo:${name}`, {
      bubbles: true,
      cancelable: name === 'show',
      detail: { instance: this, trigger, popover: /** @type {HTMLElement} */ (this.#popoverEl) }
    });
    const notCanceled = trigger.dispatchEvent(event);

    return result !== false && notCanceled;
  }

  /**
   * Operazioni di chiusura (eseguite in modo sincrono da `beforetoggle`, anche per le chiusure native: clic
   * esterno, Esc, apertura di un altro popover).
   */
  #onClosing() {
    const trigger = this.#active;
    const params = this.#params;
    const popoverEl = /** @type {HTMLElement} */ (this.#popoverEl);
    if (!trigger || !params) {
      return;
    }

    clearTimeout(this.#hideTimer);
    this.#emit('hide', trigger, params);

    if (params.type === 'tooltip') {
      toggleIdRef(trigger, 'aria-describedby', this.#id, false);
    } else {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-controls');
    }

    // l'ancora (anchor-name sul trigger) e le coordinate del posizionamento JS restano fino all'apertura successiva:
    // durante la transizione di chiusura il popover è ancora visibile e, senza ancora, verrebbe disegnato
    // nell'angolo in alto a sinistra del viewport
    this.#jsPositioning?.stop();
    this.#jsPositioning = null;
    this.#openController?.abort();
    this.#openController = null;

    // il focus nel popover torna al trigger (es. chiusura con Esc)
    if (popoverEl.contains(document.activeElement)) {
      trigger.focus();
    }

    if (openTooltip === this) {
      openTooltip = null;
    }
    this.#active = null;
    this.#params = null;
    this.#request++; // scarta eventuali contenuti asincroni in corso

    queueMicrotask(() => this.#emit('hidden', trigger, params));
  }

  /**
   * Toglie l'`anchor-name` dell'istanza dal trigger che lo ha, ripristinando il valore inline precedente.
   */
  #releaseAnchor() {
    if (!this.#anchored) {
      return;
    }
    const { trigger, prev } = this.#anchored;
    if (prev) {
      trigger.style.setProperty('anchor-name', prev);
    } else {
      trigger.style.removeProperty('anchor-name');
    }
    this.#anchored = null;
  }

  // ─── API ──────────────────────────────────────────────────────────────────

  /**
   * Apre il popover agganciandolo al trigger.
   *
   * @param {HTMLElement} [trigger] - Trigger a cui agganciare il popover; facoltativo solo con elementi indicati
   *   (`mPopover(el)`), dove il default è il primo elemento; obbligatorio con `delegate()`/`autoInit()`
   * @returns {boolean} true se il popover è aperto
   *
   * @example
   * menu.show(btn);
   */
  show(trigger) {
    trigger ??= this.#elements?.[0];
    if (!isTriggerEl(trigger)) {
      consoleOnce('error', `[${PREFIX}] show(): trigger mancante o non valido`);
      return false;
    }

    clearTimeout(this.#showTimer);
    clearTimeout(this.#hideTimer);
    this.#pendingTrigger = null;

    // popover rimosso dal DOM mentre era aperto (es. riga di tabella ridisegnata): nessun beforetoggle, pulizia qui
    if (!this.isOpen && this.#active) {
      this.#onClosing();
    }

    if (this.isOpen && this.#active === trigger) {
      return true;
    }

    const params = this.#resolve(trigger);
    if (!params) {
      return false;
    }

    if (this.isOpen) {
      this.hide();
    }

    if (!this.#emit('show', trigger, params)) {
      return false;
    }

    if (params.type === 'tooltip' && openTooltip && openTooltip !== this) {
      openTooltip.hide();
    }

    const popoverEl = this.#popoverEl ?? this.#createPopover();
    this.#setupPopover(popoverEl, params);

    // anche con il contenuto asincrono `#active` deve essere già impostato quando la promessa si risolve
    this.#active = trigger;
    this.#params = params;

    if (!this.#renderContent(trigger, params)) {
      this.#active = null;
      this.#params = null;
      return false;
    }

    // subito dopo il trigger, per l'ordine di lettura e di tabulazione (il top layer evita problemi di overflow/z-index);
    // con una cella di tabella come trigger, come suo ultimo figlio: un elemento dopo la cella finirebbe dentro il
    // `<tr>` (contenuto non valido, colpito dalle regole per le celle, es. `.table > * > * > *` di Bootstrap)
    if (trigger instanceof HTMLTableCellElement) {
      if (popoverEl.parentElement !== trigger) {
        trigger.append(popoverEl);
      }
    } else if (popoverEl.previousElementSibling !== trigger) {
      trigger.after(popoverEl);
    }

    // gli elementi SVG non funzionano come ancore CSS (Chrome 158: il popover finisce nell'angolo in alto a sinistra
    // del viewport): per questi trigger viene usato il posizionamento JS anche dove l'anchor positioning è supportato
    const useAnchor = supportsAnchor && !(trigger instanceof SVGElement);

    if (useAnchor && this.#anchored?.trigger !== trigger) {
      // un anchor-name deve appartenere a un solo elemento: viene tolto dal trigger precedente
      this.#releaseAnchor();
      this.#anchored = { trigger, prev: trigger.style.getPropertyValue('anchor-name') };
      trigger.style.setProperty('anchor-name', this.#anchorName);
      popoverEl.style.setProperty('position-anchor', this.#anchorName);
    }
    if (supportsAnchor) {
      // posizionamento JS con un browser che supporta l'anchor positioning: niente ancora, `position-area` e fallback
      // CSS disattivati (altrimenti l'ancora implicita creata da `showPopover({ source })` li riattiverebbe)
      if (useAnchor) {
        // anche top/left/margin di un'eventuale apertura precedente con posizionamento JS (trigger SVG)
        ['position-area', 'position-visibility', 'top', 'left', 'margin']
          .forEach(prop => popoverEl.style.removeProperty(prop));
      } else {
        this.#releaseAnchor();
        popoverEl.style.removeProperty('position-anchor');
        popoverEl.style.setProperty('position-area', 'none');
        popoverEl.style.setProperty('position-visibility', 'always');
        popoverEl.style.setProperty('position-try-fallbacks', 'none');
      }
    }

    if (params.type === 'tooltip') {
      toggleIdRef(trigger, 'aria-describedby', this.#id, true);
    } else {
      trigger.setAttribute('aria-expanded', 'true');
      trigger.setAttribute('aria-controls', this.#id);
      if (params.haspopup) {
        trigger.setAttribute('aria-haspopup', String(params.haspopup));
      }
    }

    try {
      // `source` collega il popover al trigger (supporto non uniforme: i browser che non lo supportano lo ignorano);
      // accetta solo elementi HTML (con un elemento SVG `showPopover()` genera un TypeError)
      /** @type {*} */ (popoverEl).showPopover(trigger instanceof HTMLElement ? { source: trigger } : undefined);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(`[${PREFIX}] impossibile aprire il popover`, err, trigger);
      this.#onClosing();
      return false;
    }

    if (!useAnchor) {
      this.#jsPositioning = startJsPositioning(popoverEl, trigger, params);
    }

    // `popover=manual` (tooltip senza supporto di `hint`): Esc e clic esterno gestiti qui
    if (popoverEl.popover === 'manual') {
      this.#openController = new AbortController();
      const signal = this.#openController.signal;
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          this.hide();
        }
      }, { signal });
      document.addEventListener('pointerdown', e => {
        const target = /** @type {Node} */ (e.target);
        if (!popoverEl.contains(target) && !trigger.contains(target)) {
          this.hide();
        }
      }, { signal });
    }

    if (params.type === 'tooltip') {
      openTooltip = this;
    }

    if (params.focusContent && params.interactive) {
      const focusable = /** @type {HTMLElement|null} */ (popoverEl.querySelector(FOCUSABLE));
      if (focusable) {
        focusable.focus();
      } else {
        popoverEl.tabIndex = -1;
        popoverEl.focus();
      }
    }

    this.#emit('shown', trigger, params);
    return true;
  }

  /**
   * Chiude il popover.
   * @returns {void}
   */
  hide() {
    clearTimeout(this.#showTimer);
    clearTimeout(this.#hideTimer);
    this.#pendingTrigger = null;
    if (this.isOpen) {
      /** @type {HTMLElement} */ (this.#popoverEl).hidePopover();
    } else if (this.#active) {
      this.#onClosing();
    }
  }

  /**
   * Apre o chiude il popover.
   * @param {HTMLElement} [trigger] - Trigger (vedi `show()`)
   * @returns {boolean} true se il popover è aperto dopo la chiamata
   */
  toggle(trigger) {
    trigger ??= this.#elements?.[0];
    if (this.isOpen && (!trigger || this.#active === trigger)) {
      this.hide();
      return false;
    }
    return this.show(trigger);
  }

  /**
   * Imposta il contenuto per tutti i trigger dell'istanza (ha la precedenza su opzioni e attributi), svuota la cache e,
   * se il popover è aperto, lo aggiorna. `null` ripristina il contenuto da opzioni e attributi.
   * @param {PopoverContent} content
   * @returns {void}
   */
  setContent(content) {
    this.#contentOverride = content === null ? undefined : content;
    this.refresh();
  }

  /**
   * Svuota la cache dei contenuti da funzione e, se il popover è aperto, ricarica il contenuto.
   * @returns {void}
   */
  refresh() {
    this.#cache = new WeakMap();
    const trigger = this.activeTrigger;
    if (trigger) {
      const params = this.#resolve(trigger);
      if (params) {
        this.#params = params;
        this.#renderContent(trigger, params);
        this.#jsPositioning?.update();
      }
    }
  }

  /**
   * Chiude il popover, rimuove listener ed elemento popover e gli attributi ARIA impostati sui trigger indicati.
   * @returns {void}
   */
  destroy() {
    this.hide();
    this.#controller.abort();
    this.#releaseAnchor();
    this.#popoverEl?.remove();
    this.#popoverEl = null;
    this.#contentEl = null;
    this.#elements?.forEach(el => el.removeAttribute('aria-expanded'));
    if (autoInstances.get(this.#root) === this) {
      autoInstances.delete(this.#root);
    }
  }
}


/**
 * Converte il target in elemento root.
 * @param {Element|Document|string} root
 * @returns {Element|Document|null}
 */
function toRoot(root) {
  const el = typeof root === 'string' ? document.querySelector(root) : root;
  return el instanceof Element || el instanceof Document ? el : null;
}


/**
 * Crea un popover per uno o più trigger: un solo elemento popover condiviso, agganciato di volta in volta al trigger
 * attivo. Il tipo (`type`, obbligatorio) può essere indicato nelle opzioni o con l'attributo
 * `data-minimo-popover-type` dei trigger.
 *
 * Precedenza dei parametri: opzioni > attributi `data-minimo-popover-*` del trigger > `mPopover.setDefaults()`
 * (prima le chiavi del tipo, poi quelle generiche) > preset del tipo > default comuni.
 *
 * Eventi emessi sul trigger (con bubbling, `event.detail`: `{ instance, trigger, popover }`):
 * `ppo:show` (annullabile con `preventDefault()`), `ppo:shown`, `ppo:hide`, `ppo:hidden`.
 *
 * @param {HTMLElement|Iterable<HTMLElement>|string} target - Trigger: elemento, elenco di elementi o selettore CSS
 *   (valutato una sola volta; per trigger aggiunti in seguito usare `mPopover.delegate()`)
 * @param {Partial<PopoverParams>} [options={}] - Opzioni (vedi `m-popover-docs.md`) (default: {})
 * @returns {PopoverInstance|null} L'istanza, o null se non è stato trovato alcun trigger
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti; i default contrassegnati con * dipendono dal tipo):
 * mPopover(btn, {
 *   cache: true, // contenuto da funzione memorizzato per trigger, FAC
 *   classes: { content: null, loading: null, error: null }, // classi delle parti interne, FAC
 *   content: null, // stringa, nodo o funzione (trigger, instance) => contenuto (anche async), FAC
 *   debug: false, // avvisi sui parametri non riconosciuti anche in produzione, FAC
 *   delay: 0, // * ms o [apertura, chiusura]; [200, 100] (tooltip), solo con trigger 'hover', FAC
 *   extraClass: null, // classi aggiuntive dell'elemento popover, FAC
 *   fallbacks: 'flip', // 'flip' | 'none' | array di posizioni alternative, FAC
 *   focusContent: false, // focus nel popover all'apertura (solo interactive), FAC
 *   haspopup: null, // aria-haspopup del trigger (solo popup), es. 'menu', 'dialog', FAC
 *   html: true, // false: contenuto stringa inserito come testo, FAC
 *   interactive: true, // * false (tooltip): il contenuto riceve clic e focus, FAC
 *   labels: { loading: 'Caricamento…', error: 'Impossibile caricare il contenuto' }, // testi, FAC
 *   maxWidth: null, // larghezza massima (numero = px), null = token --ppo-max-width, FAC
 *   offset: null, // distanza dal trigger (numero = px), null = token --ppo-offset, FAC
 *   onHidden: null, // (instance, trigger) => {}, FAC
 *   onHide: null, // (instance, trigger) => {}, FAC
 *   onShow: null, // (instance, trigger) => {}, restituendo false annulla l'apertura, FAC
 *   onShown: null, // (instance, trigger) => {}, FAC
 *   placement: 'bottom', // * 'top' (tooltip) | 'bottom' (popup), con varianti -start/-end, FAC
 *   template: null, // id o elemento <template> da clonare, se manca content, FAC
 *   trigger: 'click', // * 'hover' (tooltip) | 'click' (popup) | 'manual', FAC
 *   type: 'popup', // 'tooltip' | 'popup', OBBL (se non indicato con data-minimo-popover-type)
 * });
 *
 * @example
 * const tip = mPopover('#help-btn', { type: 'tooltip', content: 'Aiuto' });
 * const menu = mPopover(btn, { type: 'popup', content: menuEl, haspopup: 'menu' });
 * menu.hide();
 */
export function mPopover(target, options = {}) {

  /** @type {HTMLElement[]} */
  let elements = [];
  if (typeof target === 'string') {
    elements = [...document.querySelectorAll(target)].filter(isTriggerEl);
  } else if (isTriggerEl(target)) {
    elements = [target];
  } else if (target && typeof (/** @type {*} */ (target))[Symbol.iterator] === 'function') {
    elements = [.../** @type {Iterable<HTMLElement>} */ (target)].filter(isTriggerEl);
  }

  if (!elements.length) {
    consoleOnce('error', `[${PREFIX}] mPopover(): nessun trigger trovato`, target);
    return null;
  }

  return new PopoverInstance(document, null, elements, isPlainObject(options) ? options : {});
}


/**
 * Popover delegato: un solo elemento popover per tutti i trigger che corrispondono a `selector` dentro `root`,
 * compresi quelli aggiunti dopo l'inizializzazione (es. righe di tabella ridisegnate): i listener sono registrati su
 * `root` e i parametri vengono letti a ogni apertura.
 *
 * @param {Element|Document|string} root - Contenitore (o suo selettore)
 * @param {string} selector - Selettore dei trigger
 * @param {Partial<PopoverParams>} [options={}] - Opzioni (vedi `mPopover()`) (default: {})
 * @returns {PopoverInstance|null} L'istanza, o null se `root` non esiste
 *
 * @example
 * mPopover.delegate('#tabella-contatti', '.info-campagna', {
 *   type: 'popup',
 *   placement: 'right',
 *   content: async trigger => (await fetch(`/info/${trigger.dataset.id}`)).text(),
 * });
 */
mPopover.delegate = function(root, selector, options = {}) {
  const rootEl = toRoot(root);
  if (!rootEl) {
    consoleOnce('error', `[${PREFIX}] mPopover.delegate(): root non trovato`, root);
    return null;
  }
  if (typeof selector !== 'string' || !selector.trim()) {
    consoleOnce('error', `[${PREFIX}] mPopover.delegate(): selettore mancante`);
    return null;
  }
  return new PopoverInstance(rootEl, selector, null, isPlainObject(options) ? options : {});
};


/**
 * Attiva tutti i trigger con l'attributo `data-minimo-popover` dentro `root`, anche quelli aggiunti in seguito
 * (modalità delegata). Tipo e parametri si indicano con gli attributi `data-minimo-popover-*`. Chiamato più volte
 * sullo stesso root restituisce la stessa istanza.
 *
 * @param {Element|Document|string} [root=document] - Contenitore (o suo selettore) (default: document)
 * @param {Partial<PopoverParams>} [options={}] - Opzioni comuni (vedi `mPopover()`), usate solo alla prima chiamata (default: {})
 * @returns {PopoverInstance|null}
 *
 * @example
 * // <button type="button" data-minimo-popover="Testo" data-minimo-popover-type="tooltip">?</button>
 * mPopover.autoInit();
 */
mPopover.autoInit = function(root = document, options = {}) {
  const rootEl = toRoot(root);
  if (rootEl && autoInstances.has(rootEl)) {
    return /** @type {PopoverInstance} */ (autoInstances.get(rootEl));
  }
  const instance = mPopover.delegate(root, `[${ATTR_PREFIX}]`, options);
  if (rootEl && instance) {
    autoInstances.set(rootEl, instance);
  }
  return instance;
};


/**
 * Imposta i default a livello di progetto, uniti a quelli impostati in precedenza. Le chiavi dei sotto-oggetti
 * `tooltip` e `popup` valgono solo per il tipo corrispondente e hanno la precedenza su quelle generiche.
 * `type` non è impostabile (va sempre indicato per ogni popover).
 *
 * @param {PopoverDefaults} newDefaults - Default da impostare
 * @returns {void}
 *
 * @example
 * mPopover.setDefaults({
 *   offset: 6,
 *   tooltip: { delay: [300, 0] },
 *   popup: { placement: 'bottom-start' },
 * });
 */
mPopover.setDefaults = function(newDefaults) {
  if (!isPlainObject(newDefaults)) {
    consoleOnce('error', `[${PREFIX}] mPopover.setDefaults(): è richiesto un oggetto`);
    return;
  }

  // copie, per non modificare gli oggetti passati
  const clean = { ...newDefaults };
  if (isPlainObject(clean.tooltip)) {
    clean.tooltip = { ...clean.tooltip };
  }
  if (isPlainObject(clean.popup)) {
    clean.popup = { ...clean.popup };
  }
  [clean, clean.tooltip, clean.popup].forEach((source, idx) => {
    if (isPlainObject(source) && 'type' in source) {
      consoleOnce('error', `[${PREFIX}] mPopover.setDefaults(): \`type\` non è impostabile nei default, ignorato`);
      delete (/** @type {*} */ (source)).type;
    }
    if (isPlainObject(source) && isDevEnv()) {
      checkObject(source, `mPopover.setDefaults()${['', ' → tooltip', ' → popup'][idx]}`, null, idx === 0 ? ['tooltip', 'popup'] : []);
    }
  });

  projectDefaults = {
    ...projectDefaults,
    ...clean,
    tooltip: { ...projectDefaults.tooltip, ...clean.tooltip },
    popup: { ...projectDefaults.popup, ...clean.popup },
  };
};


/**
 * Cancella i default a livello di progetto impostati con `mPopover.setDefaults()`.
 * @returns {void}
 */
mPopover.resetDefaults = function() {
  projectDefaults = {};
};

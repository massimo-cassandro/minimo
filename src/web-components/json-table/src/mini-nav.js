import * as styles from './pagination.module.css';
import * as miniStyles from './mini-nav.module.css';

import { classnames } from '../../../utilities/classnames.js';
import { iconContent } from './icons.js';

/** @typedef {import('../json-table-component.js').JsonTable} JsonTable */
/** @typedef {import('./main-builder.js').JsonTableElements} JsonTableElements */


/**
 * Pagine proposte dal popover della miniNav: tutte, con al massimo 10 pagine; altrimenti la prima, l'ultima e 8 pagine
 * intermedie distribuite in modo uniforme. Nessuna pagina con meno di 3 pagine (il numero di pagina non viene mostrato).
 *
 * @param {number} totPages - Numero totale di pagine
 * @returns {number[]}
 *
 * @example
 * miniNavPageOptions(2);   // → []
 * miniNavPageOptions(4);   // → [1, 2, 3, 4]
 * miniNavPageOptions(20);  // → [1, 3, 5, 7, 9, 12, 14, 16, 18, 20]
 * miniNavPageOptions(100); // → [1, 12, 23, 34, 45, 56, 67, 78, 89, 100]
 */
export function miniNavPageOptions(totPages) {

  if (totPages < 3) {
    return [];
  }
  if (totPages <= 10) {
    return Array.from({ length: totPages }, (_, i) => i + 1);
  }

  const step = (totPages - 1) / 9;
  return [1, ...Array.from({ length: 8 }, (_, i) => Math.round(1 + (i + 1) * step)), totPages];
}


/** Contatore per gli id e gli anchor name della miniNav (univoci nella pagina). */
let miniNavCounter = 0;


/**
 * Collega il comportamento del numero di pagina della miniNav (pattern ARIA combobox, il focus resta sempre sul campo):
 * - click su tutta l'area del numero di pagina ("12 / 50"): dà il focus al numero e apre/chiude il popover con le pagine suggerite
 * - frecce (su/giù e sinistra/destra, con lo stesso comportamento): aprono il popover attivando la pagina corrente,
 *   poi spostano l'opzione attiva (`aria-activedescendant`), l'unica con il bordo; all'apertura con un click nessuna
 *   opzione è attiva (la pagina corrente è indicata solo dallo sfondo)
 * - digitazione: sono accettate solo cifre; dopo il focus o un cambio di pagina la prima cifra sostituisce il numero
 *   (come se fosse selezionato, senza la selezione visibile); l'eventuale opzione attiva viene disattivata
 * - invio: va all'opzione attiva, oppure al numero digitato; Esc chiude il popover o, se è chiuso, ripristina la pagina corrente
 * - perdita del focus: va al numero digitato (se diverso dalla pagina corrente) e chiude il popover
 * - click su un'opzione: va alla relativa pagina
 *
 * Valori fuori intervallo vengono limitati a 1–`totPages`, un valore vuoto ripristina la pagina corrente.
 *
 * @param {JsonTable} jt - L'istanza del componente
 * @param {HTMLElement} area - Area del numero di pagina (`.miniNavPage`: numero, totale e popover)
 * @param {HTMLInputElement} input - Numero di pagina
 * @param {HTMLElement} popover - Popover (`role=listbox`) con le opzioni
 * @returns {void}
 */
function setupMiniNavPage(jt, area, input, popover) {

  const isOpen = () => popover.matches(':popover-open');

  /** @returns {HTMLElement[]} */
  const options = () => [...popover.querySelectorAll('[role="option"]')].map(el => /** @type {HTMLElement} */ (el));

  /** @param {HTMLElement|null|undefined} option */
  const setActive = option => {
    options().forEach(el => el.classList.toggle(miniStyles.miniNavOptionActive, el === option));
    if (option) {
      input.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };

  const activeOption = () => options().find(el => el.classList.contains(miniStyles.miniNavOptionActive)) ?? null;

  /** @returns {HTMLElement|undefined} opzione della pagina corrente */
  const selectedOption = () => options().find(el => el.getAttribute('aria-selected') === 'true');

  /** @param {boolean} [fromKeyboard=false] - Apertura con le frecce: attiva la pagina corrente (default: false) */
  const open = (fromKeyboard = false) => {
    if (isOpen()) {
      return;
    }
    popover.showPopover();
    input.setAttribute('aria-expanded', 'true');
    setActive(fromKeyboard ? selectedOption() ?? options()[0] : null);
  };

  const close = () => {
    if (isOpen()) {
      popover.hidePopover();
    }
    input.setAttribute('aria-expanded', 'false');
    setActive(null);
  };

  /** @param {number} delta */
  const move = delta => {
    const list = options();
    if (!list.length) {
      return;
    }
    const active = activeOption();
    if (!active) {
      // prima freccia dopo l'apertura con un click o dopo la digitazione: attiva la pagina corrente
      setActive(selectedOption() ?? (delta > 0 ? list[0] : list[list.length - 1]));
      return;
    }
    setActive(list[Math.min(Math.max(list.indexOf(active) + delta, 0), list.length - 1)]);
  };

  /** @param {string} value */
  const commit = value => {
    const { page, totPages } = jt.state;
    const num = parseInt(value, 10);

    if (!Number.isFinite(num)) {
      input.value = String(page);
      return;
    }

    const wanted = Math.min(Math.max(1, num), totPages);
    input.value = String(wanted);

    // `pending` evita una seconda richiesta (es. invio seguito dalla perdita del focus) prima che il cambio di pagina sia completato
    if (wanted !== page && input.dataset.pending !== String(wanted)) {
      input.dataset.pending = String(wanted);
      jt.goToPage(wanted);
    }
  };

  // click su tutta l'area "12 / 50" (escluso il popover, gestito sotto)
  area.addEventListener('click', e => {
    if (popover.contains(/** @type {Node} */ (e.target))) {
      return;
    }
    if (document.activeElement !== input) {
      input.focus();
    }
    if (isOpen()) {
      close();
    } else {
      open();
    }
  });

  // dopo il focus o un cambio di pagina la prima cifra digitata sostituisce il numero, senza selezionarlo
  // (la selezione sarebbe visibile mentre il popover è aperto)
  let replaceOnType = false;
  input.addEventListener('focus', () => { replaceOnType = true; });

  input.addEventListener('input', () => {
    const digits = input.value.replace(/\D/g, '');
    if (digits !== input.value) {
      input.value = digits;
    }
    // il numero digitato prevale sull'opzione attiva (invio va al numero digitato)
    setActive(null);
  });

  input.addEventListener('keydown', e => {
    if (replaceOnType && !['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Tab', 'Shift'].includes(e.key)) {
      replaceOnType = false;
      if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        input.value = '';
      }
    }

    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'ArrowLeft':
      case 'ArrowRight':
        e.preventDefault();
        if (isOpen()) {
          move(e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1);
        } else {
          open(true);
        }
        break;

      case 'Enter': {
        e.preventDefault();
        const option = isOpen() ? activeOption() : null;
        close();
        commit(option?.dataset.page ?? input.value);
        replaceOnType = true;
        break;
      }

      case 'Escape':
        if (isOpen()) {
          e.preventDefault();
          close();
        } else {
          input.value = String(jt.state.page);
        }
        break;
    }
  });

  input.addEventListener('blur', () => {
    close();
    commit(input.value);
  });

  // il click sull'area (totale, opzioni del popover) non deve togliere il focus al numero di pagina
  // (altrimenti scatterebbe il blur, che chiude il popover)
  area.addEventListener('pointerdown', e => {
    if (e.target !== input) {
      e.preventDefault();
    }
  });

  popover.addEventListener('click', e => {
    const option = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (e.target).closest('[role="option"]'));
    if (!option) {
      return;
    }
    close();
    commit(option.dataset.page ?? '');
    replaceOnType = true;
  });
}


/**
 * Elemento domBuilder della miniNav, la navigazione rapida del blocco info (slot del template `miniNav`, incluso
 * nella parte `infoSection` tra il testo informativo e la ricerca): due pulsanti, pagina precedente e successiva, con
 * le icone `paginationPrevIcon`/`paginationNextIcon`, e tra i due, con `params.miniNavInput` e più di due pagine,
 * il numero di pagina (es. "12 / 50"). Il numero è modificabile e tutta l'area fa da trigger di un popover con le pagine suggerite
 * (vedi `miniNavPageOptions()`), aperto sotto o sopra il numero secondo `params.miniNavPopoverPosition`
 * (comportamento: vedi `setupMiniNavPage()`).
 *
 * Renderizzata solo quando `params.miniNav` è true e `params.perPage` è > 0, nascosta quando c'è una sola pagina;
 * lo stato viene aggiornato da `renderMiniNav()`.
 *
 * Struttura generata:
 * ```
 * div.miniNav[classes.miniNav][role=group][aria-label=labels.miniNavAriaLabel]
 *   ul.paginationList
 *     li.paginationItem > button.paginationBtn.paginationArrow[classes.paginationBtn][data-page=prev] > icon
 *     li.paginationItem.miniNavPageItem                       ← solo con `miniNavInput`, hidden con meno di 3 pagine
 *       div.miniNavPage[style=anchor-name]
 *         input.miniNavInput[classes.miniNavInput][role=combobox][aria-controls][aria-expanded][aria-label=labels.miniNavInput]
 *         span.miniNavTotPages                                ← labels.miniNavTotPages, es. "/ 50"
 *         div.miniNavPopover[classes.miniNavPopover][popover=manual][role=listbox][data-position]
 *           div.miniNavOption[role=option][data-page][aria-selected]*
 *     li.paginationItem > button.paginationBtn.paginationArrow[classes.paginationBtn][data-page=next] > icon
 * ```
 *
 * Gli elementi vengono memorizzati in `elements.miniNav`, `elements.miniNavInput` e `elements.miniNavPopover`.
 *
 * @param {JsonTable} jt - L'istanza del componente
 * @param {JsonTableElements} elements - Oggetto che raccoglie gli elementi generati (modificato)
 * @returns {DomBuilderItem}
 *
 * @example
 * domBuilder([miniNavPart(jt, elements)], host);
 * elements.miniNav; // → HTMLElement, quando params.miniNav è true e params.perPage > 0
 */
export function miniNavPart(jt, elements) {

  const { params } = jt;
  const { labels } = params;
  const btnClass = classnames(styles.paginationBtn, styles.paginationArrow, params.classes.paginationBtn);
  const n = ++miniNavCounter;
  const listId = `jt-mini-nav-pages-${n}`;
  const anchorName = `--jt-mini-nav-${n}`;

  /** @type {(target: string, label: string, icon: import('./defaults.js').IconDef) => DomBuilderItem} */
  const arrowBtn = (target, label, icon) => ({
    tag: 'li',
    className: styles.paginationItem,
    children: [
      {
        tag: 'button',
        className: btnClass,
        attrs: { type: 'button', 'data-page': target, 'aria-label': label, title: label },
        content: iconContent(icon, params.iconFile, params.iconClass)
      }
    ]
  });

  return {
    condition: params.miniNav && params.perPage > 0,
    className: classnames(miniStyles.miniNav, params.classes.miniNav),
    attrs: { role: 'group', 'aria-label': labels.miniNavAriaLabel, hidden: '' },
    callback: el => {
      const group = /** @type {HTMLElement} */ (el);
      elements.miniNav = group;

      group.addEventListener('click', e => {
        const btn = /** @type {HTMLElement|null} */ (
          /** @type {HTMLElement} */ (e.target).closest('button[data-page]')
        );
        if (!btn || btn.hasAttribute('disabled')) {
          return;
        }
        // nessun focusTarget: il focus resta su questo pulsante, non passa alla navigazione sotto la tabella
        const { page } = jt.state;
        jt.goToPage(btn.dataset.page === 'prev' ? page - 1 : page + 1);
      });
    },
    children: [
      {
        tag: 'ul',
        className: styles.paginationList,
        children: [
          arrowBtn('prev', labels.prevPage ?? '', params.paginationPrevIcon),
          {
            tag: 'li',
            condition: params.miniNavInput,
            className: classnames(styles.paginationItem, miniStyles.miniNavPageItem),
            attrs: { hidden: '' },
            children: [
              {
                className: miniStyles.miniNavPage,
                attrs: { style: `anchor-name: ${anchorName}` },
                callback: el => {
                  const input = /** @type {HTMLInputElement} */ (el.querySelector('input'));
                  const popover = /** @type {HTMLElement} */ (el.querySelector('[popover]'));
                  elements.miniNavInput = input;
                  elements.miniNavPopover = popover;
                  setupMiniNavPage(jt, /** @type {HTMLElement} */ (el), input, popover);
                },
                children: [
                  {
                    tag: 'input',
                    className: classnames(miniStyles.miniNavInput, params.classes.miniNavInput),
                    attrs: {
                      type: 'text',
                      inputmode: 'numeric',
                      enterkeyhint: 'go',
                      autocomplete: 'off',
                      spellcheck: 'false',
                      role: 'combobox',
                      'aria-autocomplete': 'none',
                      'aria-haspopup': 'listbox',
                      'aria-expanded': 'false',
                      'aria-controls': listId,
                      'aria-label': labels.miniNavInput,
                      title: labels.miniNavInput
                    }
                  },
                  {
                    tag: 'span',
                    className: miniStyles.miniNavTotPages
                  },
                  {
                    className: classnames(miniStyles.miniNavPopover, params.classes.miniNavPopover),
                    attrs: {
                      id: listId,
                      popover: 'manual',
                      role: 'listbox',
                      'aria-label': labels.miniNavPages,
                      'data-position': params.miniNavPopoverPosition,
                      style: `position-anchor: ${anchorName}`
                    }
                  }
                ]
              }
            ]
          },
          arrowBtn('next', labels.nextPage ?? '', params.paginationNextIcon)
        ]
      }
    ]
  };
}


/**
 * Aggiorna la miniNav (`elements.miniNav`): nascosta con una sola pagina, pulsanti disabilitati sulla prima/ultima pagina,
 * numero di pagina (se presente) visibile solo con più di due pagine, con il numero della pagina corrente, il totale
 * (`labels.miniNavTotPages`) e le opzioni del popover aggiornati. Se il pulsante con il focus viene disabilitato,
 * il focus passa all'altro.
 *
 * @param {JsonTable} jt - L'istanza del componente
 * @returns {void}
 *
 * @example
 * renderMiniNav(jt); // dopo l'aggiornamento di `jt.state` (chiamata da `renderPagination()`)
 */
export function renderMiniNav(jt) {

  const { elements, state, params } = jt;
  const group = elements.miniNav;

  if (!group) {
    return;
  }

  group.hidden = state.totPages <= 1;

  const prev = /** @type {HTMLButtonElement|null} */ (group.querySelector('button[data-page="prev"]'));
  const next = /** @type {HTMLButtonElement|null} */ (group.querySelector('button[data-page="next"]'));
  const focused = [prev, next].find(btn => btn && btn === document.activeElement);

  if (prev) {
    prev.disabled = state.page <= 1;
  }
  if (next) {
    next.disabled = state.page >= state.totPages;
  }

  if (focused?.disabled) {
    [prev, next].find(btn => btn && !btn.disabled)?.focus();
  }

  const input = elements.miniNavInput;
  const popover = elements.miniNavPopover;
  if (!input || !popover) {
    return;
  }

  const item = /** @type {HTMLElement} */ (input.closest('li'));
  item.hidden = state.totPages <= 2;
  if (item.hidden && popover.matches(':popover-open')) {
    popover.hidePopover();
    input.setAttribute('aria-expanded', 'false');
  }

  delete input.dataset.pending;
  input.value = String(state.page);
  // numero di cifre dell'ultima pagina: larghezza per i browser senza `field-sizing` (vedi mini-nav.module.css)
  input.style.setProperty('--_digits', String(String(state.totPages).length));

  const tot = /** @type {HTMLElement} */ (input.nextElementSibling);
  tot.textContent = String(params.labels.miniNavTotPages ?? '').replace('{totPages}', state.totPages.toLocaleString(params.locale));

  if (popover.dataset.totPages !== String(state.totPages)) {
    popover.dataset.totPages = String(state.totPages);
    const pages = miniNavPageOptions(state.totPages);
    const cols = parseInt(getComputedStyle(popover).getPropertyValue('--jt-mini-nav-popover-columns'), 10) || 5;
    popover.style.setProperty('--_cols', String(Math.max(1, Math.min(cols, pages.length))));

    popover.replaceChildren(...pages.map(p => {
      const option = document.createElement('div');
      option.id = `${popover.id}-${p}`;
      option.className = miniStyles.miniNavOption;
      option.setAttribute('role', 'option');
      option.dataset.page = String(p);
      option.textContent = p.toLocaleString(params.locale);
      return option;
    }));
  }

  popover.querySelectorAll('[role="option"]').forEach(option => {
    option.setAttribute('aria-selected', String(/** @type {HTMLElement} */ (option).dataset.page === String(state.page)));
  });
}

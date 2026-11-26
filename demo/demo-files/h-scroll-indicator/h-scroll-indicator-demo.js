/* eslint-disable no-console */
import { hScrollIndicator } from '@minimoSrc/components/h-scroll-indicator/h-scroll-indicator.js';
import * as styles from './h-scroll-indicator-demo.module.css';

/**
 * Tabella di prova.
 * @param {number} cols - Numero di colonne
 * @param {number} rows - Numero di righe
 * @returns {string}
 */
function table(cols, rows) {
  const range = n => Array.from({ length: n }, (_, i) => i + 1);
  return `<table class="table table-bordered ${styles.table}">
    <thead><tr>${range(cols).map(c => `<th>Colonna ${c}</th>`).join('')}</tr></thead>
    <tbody>${range(rows).map(r => `<tr>${range(cols).map(c => `<td>Riga ${r}, cella ${c}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
}

/**
 * Fascia di blocchi (contenuto generico, non tabellare).
 * @param {number} n - Numero di blocchi
 * @returns {string}
 */
const strip = n => `<div class="${styles.strip}">${Array.from({ length: n }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>`;


export function hScrollIndicatorDemo() {

  const root = /** @type {HTMLElement} */ (document.getElementById('root'));

  root.insertAdjacentHTML('beforeend', `
    <p>Componente <code>hScrollIndicator</code>: indicatore sottile, sempre visibile, dello scroll orizzontale di un
    contenitore. Trascinare il cursore o fare clic sulla traccia (scorre di una schermata). In hover e durante il
    trascinamento l'indicatore diventa più alto. Il bordo tratteggiato racchiude contenitore e indicatore.</p>

    <section class="${styles.section}">
      <h2>1. Attivazione tramite classe (<code>hScrollIndicator.autoInit()</code>)</h2>
      <p><code>.table-responsive.h-scroll-indicator</code>, posizione predefinita (<code>top</code>):</p>
      <div class="${styles.frame}">
        <div class="table-responsive h-scroll-indicator" tabindex="0">${table(20, 4)}</div>
      </div>
      <p>Con <code>data-hsi-position="bottom"</code>, contenuto generico:</p>
      <div class="${styles.frame}">
        <div class="table-responsive h-scroll-indicator" tabindex="0" data-hsi-position="bottom">${strip(20)}</div>
      </div>
      <p>Con un attributo errato (<code>data-hsi-positon</code>): avviso in console.</p>
      <div class="${styles.frame}">
        <div class="table-responsive h-scroll-indicator" tabindex="0" data-hsi-positon="bottom">${strip(20)}</div>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>2. Contenitore senza overflow</h2>
      <p>Stessa classe, contenuto più stretto del contenitore: l'indicatore è nascosto e non lascia spazio vuoto
      (il bordo tratteggiato deve essere aderente alla tabella, a parte il padding).</p>
      <div class="${styles.frame}">
        <div class="table-responsive h-scroll-indicator" tabindex="0">${table(3, 3)}</div>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>3. Posizione (API)</h2>
      <p><code>position: 'top'</code></p>
      <div class="${styles.frame}"><div class="table-responsive" tabindex="0" id="hsi-top">${table(20, 3)}</div></div>
      <p><code>position: 'bottom'</code></p>
      <div class="${styles.frame}"><div class="table-responsive" tabindex="0" id="hsi-bottom">${table(20, 3)}</div></div>
      <p><code>position: 'both'</code></p>
      <div class="${styles.frame}"><div class="table-responsive" tabindex="0" id="hsi-both">${table(20, 3)}</div></div>
    </section>

    <section class="${styles.section}">
      <h2>4. Sticky</h2>
      <p><code>sticky: true</code>: scorrendo la pagina l'indicatore superiore resta in cima alla finestra finché la
      tabella è visibile (entro il genitore del contenitore, qui il riquadro tratteggiato).</p>
      <div class="${styles.frame}"><div class="table-responsive" tabindex="0" id="hsi-sticky">${table(20, 40)}</div></div>
    </section>

    <section class="${styles.section}">
      <h2>5. Contenuto e contenitore che cambiano larghezza</h2>
      <div class="${styles.btns}">
        <button type="button" class="btn btn-primary" data-action="add-col">Aggiungi 3 colonne</button>
        <button type="button" class="btn btn-primary" data-action="remove-col">Togli 3 colonne</button>
        <button type="button" class="btn btn-primary" data-action="toggle-width">Contenitore stretto / largo</button>
        <button type="button" class="btn btn-primary" data-action="replace">Sostituisci la tabella</button>
      </div>
      <div class="${styles.btns}">
        <button type="button" class="btn btn-secondary" data-action="destroy">destroy()</button>
        <button type="button" class="btn btn-secondary" data-action="init">Inizializza</button>
        <button type="button" class="btn btn-secondary" data-action="init-twice">Inizializza due volte (console)</button>
      </div>
      <div class="${styles.frame}" id="hsi-dynamic-frame">
        <div class="table-responsive" tabindex="0" id="hsi-dynamic">${table(4, 3)}</div>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>6. Contenitore <code>dir="rtl"</code></h2>
      <div class="${styles.frame}" dir="rtl">
        <div class="table-responsive h-scroll-indicator" tabindex="0" data-hsi-position="both">${table(20, 3)}</div>
      </div>
    </section>
  `);

  hScrollIndicator.autoInit(root);

  /** @param {string} id */
  const byId = id => /** @type {HTMLElement} */ (document.getElementById(id));

  hScrollIndicator(byId('hsi-top'));
  hScrollIndicator(byId('hsi-bottom'), { position: 'bottom' });
  hScrollIndicator(byId('hsi-both'), { position: 'both' });
  hScrollIndicator(byId('hsi-sticky'), { sticky: true });

  // contenuto dinamico
  const dynamic = byId('hsi-dynamic');
  let cols = 4;
  hScrollIndicator(dynamic);

  root.addEventListener('click', e => {
    const btn = /** @type {HTMLElement} */ (e.target).closest('[data-action]');
    if (!btn) {
      return;
    }

    switch (/** @type {HTMLElement} */ (btn).dataset.action) {

      case 'add-col':
      case 'remove-col': {
        // stessa tabella, celle aggiunte o tolte: aggiornamento tramite ResizeObserver sul primo figlio
        const add = /** @type {HTMLElement} */ (btn).dataset.action === 'add-col';
        const tbl = /** @type {HTMLTableElement} */ (dynamic.querySelector('table'));
        for (let i = 0; i < 3; i++) {
          if (!add && cols <= 1) {
            break;
          }
          cols += add ? 1 : -1;
          [...tbl.rows].forEach((row, r) => {
            if (add) {
              row.insertAdjacentHTML('beforeend', r === 0 ? `<th>Colonna ${cols}</th>` : `<td>Riga ${r}, cella ${cols}</td>`);
            } else {
              row.lastElementChild?.remove();
            }
          });
        }
        break;
      }

      case 'toggle-width':
        // aggiornamento tramite ResizeObserver sul contenitore
        byId('hsi-dynamic-frame').classList.toggle(styles.narrow);
        break;

      case 'replace':
        // nuovo primo figlio: aggiornamento tramite MutationObserver
        cols = 12 + Math.floor(Math.random() * 12);
        dynamic.innerHTML = table(cols, 3);
        console.log(`[demo] tabella sostituita: ${cols} colonne`);
        break;

      case 'destroy':
        hScrollIndicator.get(dynamic)?.destroy();
        console.log('[demo] destroy(): istanza attiva →', hScrollIndicator.get(dynamic));
        break;

      case 'init':
        console.log('[demo] inizializzazione →', hScrollIndicator(dynamic));
        break;

      case 'init-twice': {
        const a = hScrollIndicator(dynamic);
        const b = hScrollIndicator(dynamic, { position: 'both' });
        console.log('[demo] due inizializzazioni, stessa istanza:', a === b, a);
        break;
      }
    }
  });
}

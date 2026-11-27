/* eslint-disable no-console */
import { mPopover } from '@minimoSrc/components/m-popover/m-popover.js';
import * as styles from './m-popover-demo.module.css';

/** Attesa simulata per i contenuti asincroni */
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const placements = ['top-start', 'top', 'top-end', 'left-start', 'right-start', 'left', 'right', 'left-end', 'right-end',
  'bottom-start', 'bottom', 'bottom-end'];

export function mPopoverDemo() {

  const root = /** @type {HTMLElement} */ (document.getElementById('root'));

  // default di progetto (vanno impostati prima delle aperture)
  mPopover.setDefaults({
    tooltip: { delay: [200, 100] },
  });

  root.insertAdjacentHTML('beforeend', `
    <p>Componente <code>mPopover</code>: tooltip e popup con Popover API e CSS anchor positioning.
    Vedi <code>src/components/m-popover/m-popover-docs.md</code>. Gli errori di configurazione sono segnalati in console.</p>

    <section class="${styles.section}">
      <h2>1. Tooltip dichiarativi (<code>mPopover.autoInit()</code>)</h2>
      <div class="${styles.btns}">
        <button type="button" class="btn btn-primary" data-minimo-popover="Tooltip semplice (top, default)"
          data-minimo-popover-type="tooltip">Hover / focus</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="Senza ritardo, in basso"
          data-minimo-popover-type="tooltip" data-minimo-popover-delay="0"
          data-minimo-popover-placement="bottom">Delay 0, bottom</button>
        <button type="button" class="btn btn-primary"
          data-minimo-popover="<strong>HTML</strong> nel contenuto, con larghezza massima ridotta: il testo va a capo"
          data-minimo-popover-type="tooltip" data-minimo-popover-max-width="10rem">HTML + maxWidth</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="<strong>non</strong> interpretato come HTML"
          data-minimo-popover-type="tooltip" data-minimo-popover-html="false">html=false</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="Distanza dal trigger di 20px"
          data-minimo-popover-type="tooltip" data-minimo-popover-offset="20">offset 20</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="Popup dichiarativo: clic per chiudere, clic fuori o Esc"
          data-minimo-popover-type="popup">Popup (click)</button>
        <button type="button" class="btn btn-secondary" data-minimo-popover="Manca il tipo: errore in console">Senza type (errore)</button>
        <button type="button" class="btn btn-secondary" data-minimo-popover="Attributo sbagliato: avviso in console"
          data-minimo-popover-type="tooltip" data-minimo-popover-placment="left">Attributo errato (avviso)</button>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>2. Posizioni e fallback</h2>
      <p>Tooltip in tutte le posizioni; avvicinandosi ai bordi della finestra la posizione viene ribaltata (<code>fallbacks: 'flip'</code>).</p>
      <div class="${styles.placements}">
        ${placements.map(p => `<button type="button" class="btn btn-outline-primary"
          data-minimo-popover="Posizione <strong>${p}</strong>" data-minimo-popover-type="tooltip"
          data-minimo-popover-placement="${p}">${p}</button>`).join('')}
      </div>
      <p>Contenitore con scroll: scorrere fino al pulsante, aprire il popup e continuare a scorrere: il popup segue il
      pulsante e si nasconde quando il pulsante esce del tutto dall'area visibile (<code>position-visibility: anchors-visible</code> / <code>anchor-visible</code>,
      solo con il supporto dell'anchor positioning).</p>
      <div class="${styles.scroller}"><div>
        <button type="button" class="btn btn-primary" data-minimo-popover="Popup dentro un contenitore con scroll"
          data-minimo-popover-type="popup" data-minimo-popover-placement="right">Popup a destra</button>
      </div></div>
      <p>Alternative esplicite (<code>data-minimo-popover-fallbacks="left,bottom"</code>), trigger al bordo destro:</p>
      <div class="${styles.edge}">
        <button type="button" class="btn btn-primary" data-minimo-popover="Preferita: right; alternative: left, poi bottom"
          data-minimo-popover-type="tooltip" data-minimo-popover-placement="right"
          data-minimo-popover-fallbacks="left,bottom">right → left, bottom</button>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>3. Popup con <code>&lt;template&gt;</code> e personalizzazione</h2>
      <template id="ppo-demo-template">
        <p><strong>Campagna primavera</strong></p>
        <p>Contenuto clonato da un elemento <code>&lt;template&gt;</code>.</p>
        <p><a href="#">Un link</a></p>
      </template>
      <div class="${styles.btns} ${styles.lightPopups}">
        <button type="button" class="btn btn-primary" data-minimo-popover data-minimo-popover-type="popup"
          data-minimo-popover-template="ppo-demo-template" data-minimo-popover-placement="right">Template (chiaro, via data-ppo-type)</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="Personalizzato con extraClass"
          data-minimo-popover-type="popup" data-minimo-popover-extra-class="${styles.custom}">extraClass</button>
        <button type="button" class="btn btn-primary" data-minimo-popover="Tooltip: non influenzato dalla regola sui popup"
          data-minimo-popover-type="tooltip">Tooltip (scuro)</button>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>4. Popup interattivo con form (JS)</h2>
      <div class="${styles.btns}">
        <button type="button" class="btn btn-primary" id="ppo-demo-form-btn">Cambia stato</button>
        <span id="ppo-demo-form-result"></span>
      </div>
    </section>

    <section class="${styles.section}">
      <h2>5. Delegato: righe ridisegnate e contenuto asincrono</h2>
      <p>Un solo popover per tutti i trigger della tabella; il contenuto viene caricato (attesa simulata di 800 ms) e
      memorizzato per trigger. L'ultima riga genera un errore.</p>
      <p><button type="button" class="btn btn-secondary" id="ppo-demo-redraw">Ridisegna le righe</button></p>
      <table class="table" id="ppo-demo-table">
        <thead><tr><th>Id</th><th>Nome</th><th>Info</th></tr></thead>
        <tbody></tbody>
      </table>
    </section>

    <section class="${styles.section}">
      <h2>6. Menu aperto da codice ed eventi</h2>
      <div class="${styles.btns}">
        <button type="button" class="btn btn-primary" id="ppo-demo-menu-btn">Menu</button>
        <button type="button" class="btn btn-secondary" id="ppo-demo-menu-open">Apri il menu da codice</button>
        <span id="ppo-demo-menu-result"></span>
      </div>
      <p>Eventi <code>ppo:*</code>:</p>
      <div class="${styles.log}" id="ppo-demo-log"></div>
    </section>
  `);

  // 1-3: tutti i trigger con data-minimo-popover
  mPopover.autoInit();

  // 4: popup con form interattivo, focus nel popup all'apertura
  const formResult = /** @type {HTMLElement} */ (document.getElementById('ppo-demo-form-result'));
  const formPopup = mPopover('#ppo-demo-form-btn', {
    type: 'popup',
    placement: 'bottom-start',
    focusContent: true,
    haspopup: 'dialog',
    extraClass: styles.custom,
    content: () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <fieldset>
          <legend>Stato</legend>
          <label><input type="radio" name="stato" value="attivo" checked> Attivo</label><br>
          <label><input type="radio" name="stato" value="sospeso"> Sospeso</label>
        </fieldset>
        <button type="submit" class="btn btn-light mbs-sm">Salva</button>`;
      form.addEventListener('submit', e => {
        e.preventDefault();
        formResult.textContent = `Salvato: ${new FormData(form).get('stato')}`;
        formPopup?.hide();
      });
      return form;
    },
  });

  // 5: delegato su tabella con righe ridisegnate
  const tbody = /** @type {HTMLElement} */ (document.querySelector('#ppo-demo-table tbody'));
  let redraws = 0;
  const drawRows = () => {
    redraws++;
    tbody.innerHTML = [1, 2, 3, 4, 5].map(id => `<tr>
      <td>${id}</td>
      <td>Contatto ${id} (disegno n. ${redraws})</td>
      <td><button type="button" class="btn btn-sm btn-outline-primary info-btn" data-id="${id}">info</button></td>
    </tr>`).join('');
  };
  drawRows();
  document.getElementById('ppo-demo-redraw')?.addEventListener('click', drawRows);

  mPopover.delegate('#ppo-demo-table', '.info-btn', {
    type: 'popup',
    placement: 'right',
    fallbacks: ['left', 'bottom'],
    content: async trigger => {
      await wait(800);
      if (trigger.dataset.id === '5') {
        throw new Error('errore simulato');
      }
      return `<strong>Contatto ${trigger.dataset.id}</strong><br>Caricato alle ${new Date().toLocaleTimeString()}`;
    },
  });

  // 6: menu aperto da codice, chiuso dopo la scelta di una voce; log degli eventi
  const log = /** @type {HTMLElement} */ (document.getElementById('ppo-demo-log'));
  const menuBtn = /** @type {HTMLElement} */ (document.getElementById('ppo-demo-menu-btn'));
  const menuResult = /** @type {HTMLElement} */ (document.getElementById('ppo-demo-menu-result'));

  const menu = document.createElement('ul');
  menu.className = styles.menu;
  menu.innerHTML = ['Conferma', 'Sospendi', 'Annulla'].map(v =>
    `<li><button type="button" class="btn btn-sm btn-light" data-value="${v}">${v}</button></li>`).join('');

  const menuPopup = mPopover(menuBtn, {
    type: 'popup',
    content: menu,
    haspopup: 'menu',
    placement: 'bottom-start',
    onShow: () => console.log('onShow'),
    onHidden: () => console.log('onHidden'),
  });

  menu.addEventListener('click', e => {
    const btn = /** @type {HTMLElement} */ (e.target).closest('button');
    if (btn) {
      menuResult.textContent = `Scelta: ${btn.dataset.value}`;
      menuPopup?.hide();
    }
  });

  document.getElementById('ppo-demo-menu-open')?.addEventListener('click', () => menuPopup?.show());

  ['ppo:show', 'ppo:shown', 'ppo:hide', 'ppo:hidden'].forEach(type => {
    menuBtn.addEventListener(type, () => {
      log.insertAdjacentHTML('afterbegin', `<div>${new Date().toLocaleTimeString()} — ${type}</div>`);
    });
  });
}

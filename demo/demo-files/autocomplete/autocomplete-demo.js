/* eslint-disable no-console */
import { autocompleteEngine } from '@minimoSrc/components/autocomplete/index.js';
// registra il custom element <json-table>
import '@minimoSrc/web-components/json-table/json-table-component.js';
import '@minimoSrc/components/autocomplete/autocomplete.css';

/*
  Demo dell'autocomplete transitorio (wrapper di @tarekraafat/autocomplete.js).
  La ricerca usa l'endpoint simulato `/demo-api/autocomplete/<query>` del devServer
  (demo/webpack-modules/json-table-dev-api.mjs): funziona solo in sviluppo.
*/

/** @type {(data: Array<{id: number, text: string}>) => Array<{id: number, val: string, list_display: string}>} */
const fetchResult = data => data.map(item => ({
  id: item.id,
  val: `#${item.id} ${item.text}`,
  list_display: `#${item.id} ${item.text}`
}));

const acUrl = '/demo-api/autocomplete/';


export function autocompleteDemo() {

  const root = /** @type {HTMLElement} */ (document.getElementById('root'));

  root.insertAdjacentHTML('beforeend', `
    <p>Autocomplete transitorio di minimo (<code>@massimo-cassandro/minimo/autocomplete</code>), in attesa della
    riscrittura. Digitare almeno tre caratteri (es. <code>lorem</code> o un numero). La ricerca usa un endpoint
    simulato, disponibile solo con il devServer.</p>

    <h2>1. Reset del form</h2>
    <p>Selezionare un valore in ognuno dei tre campi, poi premere <em>Reset</em>: hidden e select devono risultare
    vuoti (badge compresi), anche in <code>FormData</code> letto in un <code>setTimeout</code> dopo il reset, e il
    callback deve essere chiamato con valori vuoti. Il log è qui sotto e in console.</p>

    <form id="ac-demo-form">
      <div class="form-group">
        <label class="form-label" for="ac-hidden">Campo hidden (<code>hidden_id</code>)</label>
        <input class="form-control" id="ac-hidden">
      </div>
      <div class="form-group">
        <label class="form-label" for="ac-single">Select singola (<code>select_id</code>, <code>select_multiple: false</code>)</label>
        <input class="form-control" id="ac-single">
        <select id="ac-single-select" name="single" hidden></select>
      </div>
      <div class="form-group">
        <label class="form-label" for="ac-multiple">Select multipla con badge (con un valore preregistrato)</label>
        <input class="form-control" id="ac-multiple">
        <select id="ac-multiple-select" name="multiple[]" multiple hidden>
          <option value="3" selected>#3 Preregistrato</option>
        </select>
        <div id="ac-multiple-badges"></div>
      </div>
      <p>
        <button type="submit" class="btn btn-primary btn-sm">Mostra FormData</button>
        <button type="reset" class="btn btn-outline-secondary btn-sm">Reset</button>
      </p>
    </form>
    <pre id="ac-demo-log"></pre>

    <h2>2. Form di filtro di json-table (<code>filterForm</code>)</h2>
    <p>Selezionare un record e premere <em>Filtra</em>: la tabella mostra solo quel record. Con <em>Azzera</em>
    la richiesta successiva non deve più contenere il parametro <code>id</code> (verificare nel pannello Network;
    in console il log di <code>jt:update</code> riporta i filtri inviati).</p>

    <form id="ac-jt-filter-form">
      <div class="form-group">
        <label class="form-label" for="ac-jt">Record</label>
        <input class="form-control" id="ac-jt">
      </div>
      <p>
        <button type="submit" class="btn btn-primary btn-sm">Filtra</button>
        <button type="reset" class="btn btn-outline-secondary btn-sm">Azzera</button>
      </p>
    </form>
    <json-table id="ac-jt-table"></json-table>
  `);

  const form = /** @type {HTMLFormElement} */ (document.getElementById('ac-demo-form'));
  const logEl = /** @type {HTMLElement} */ (document.getElementById('ac-demo-log'));

  /** @param {string} msg */
  const log = msg => {
    logEl.textContent += msg + '\n';
    console.log('[autocomplete demo]', msg);
  };

  const formDataString = () => JSON.stringify([...new FormData(form)]);

  /** @type {(label: string) => (id: string|number, val: string) => void} */
  const callback = label => (id, val) => log(`callback ${label}: id=${JSON.stringify(id)}, val=${JSON.stringify(val)}`);

  autocompleteEngine({
    autocomplete_field: document.getElementById('ac-hidden'),
    ac_url: acUrl,
    fetch_result_function: fetchResult,
    hidden_id: 'ac-hidden-id',
    hidden_name: 'hidden_id',
    callback: callback('hidden')
  });

  autocompleteEngine({
    autocomplete_field: document.getElementById('ac-single'),
    ac_url: acUrl,
    fetch_result_function: fetchResult,
    select_id: 'ac-single-select',
    select_multiple: false,
    callback: callback('select singola')
  });

  autocompleteEngine({
    autocomplete_field: document.getElementById('ac-multiple'),
    ac_url: acUrl,
    fetch_result_function: fetchResult,
    select_id: 'ac-multiple-select',
    badges_container_id: 'ac-multiple-badges',
    callback: callback('select multipla'),
    badges_remove_callback: (id, text) => log(`badge rimosso: ${id} ${text}`)
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    log(`FormData: ${formDataString()}`);
  });

  form.addEventListener('reset', () => {
    log('--- reset ---');
    // stessa tempistica di json-table: lettura in un task successivo
    setTimeout(() => log(`FormData dopo il reset: ${formDataString()}`));
  });


  // json-table con form di filtro
  autocompleteEngine({
    autocomplete_field: document.getElementById('ac-jt'),
    ac_url: acUrl,
    fetch_result_function: fetchResult,
    hidden_id: 'ac-jt-id',
    hidden_name: 'id'
  });

  const table = /** @type {import('@minimoSrc/web-components/json-table/json-table-component.js').JsonTable} */ (document.getElementById('ac-jt-table'));
  table.addEventListener('jt:update', e => {
    const { reason, jsonTable } = /** @type {CustomEvent} */ (e).detail;
    if (reason === 'filter') {
      console.log('[autocomplete demo] jt:update (filter)', jsonTable._filters?.toString());
    }
  });
  table.init({
    jsonUrl: '/demo-api/json-table',
    serverSide: true,
    filterForm: 'ac-jt-filter-form',
    stateSave: false,
    perPage: 5,
    cols: [
      { key: 'id', title: 'ID', dataType: 'id' },
      { key: 'text', title: 'Testo' },
      { key: 'euro', title: 'Importo', dataType: 'euro' }
    ]
  });
}

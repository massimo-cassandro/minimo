/* eslint-disable no-console */
import { JsonTable } from '@minimoSrc/web-components/json-table/json-table-component.js';
import { domBuilder } from '@minimoSrc/utilities/dom-builder/dom-builder.js';

import demoData from './demo-data.js';
import * as styles from './json-table-demo.module.css';


/** set di dati più ampio per le demo di paginazione: i 30 record demo ripetuti con id univoci */
function bigData(times) {
  const rows = [];
  for (let i = 0; i < times; i++) {
    demoData.forEach((row, idx) => {
      rows.push({ ...row, id: i * demoData.length + idx + 1, text: `${row.text} (${i + 1})` });
    });
  }
  return rows;
}


/** colonne della tabella molto larga (demo `hScrollIndicator`): i campi demo ripetuti tre volte */
function wideCols() {
  const base = [
    { key: 'number1', dataType: 'num' },
    { key: 'number2', dataType: 'num' },
    { key: 'date', dataType: 'date' },
    { key: 'text' },
    { key: 'perc', dataType: 'perc' },
    { key: 'euro', dataType: 'euro' },
  ];
  return [
    { key: 'id', dataType: 'id', title: 'ID' },
    ...[1, 2, 3].flatMap(n => base.map(col => ({ ...col, title: `${col.key} (${n})` })))
  ];
}

/** classi della tabella molto larga: celle senza a capo, così la tabella supera la larghezza del contenitore */
const wideTableClasses = () => ({ table: `table table-bordered ${styles.nowrap}` });


export function jsonTableDemo(){

  const root = /** @type {HTMLElement} */ (document.getElementById('root'));

  /*
    valori di default a livello di progetto: vanno impostati prima di creare le istanze.
    Precedenza: init() > attributo HTML > setDefaults() > default predefinito.
    `classes` e `labels` vengono uniti a quelli predefiniti: servono solo le chiavi da sovrascrivere
  */
  JsonTable.setDefaults({
    labels: { searchPlaceholder: 'Cerca… (placeholder impostato con JsonTable.setDefaults)' },
    classes: { searchInput: 'form-control' }
  });

  /** @type {JsonTable} */
  let reloadableTable;

  /** @type {JsonTable} */
  let paginationTable;

  /** colonne comuni alle demo di paginazione */
  const paginationCols = [
    { key: 'id', dataType: 'id' },
    { key: 'text', title: 'Testo' },
    { key: 'date', title: 'Data', dataType: 'date' },
    { key: 'euro', title: 'Importo', dataType: 'euro' }
  ];

  /** @type {(label: string, onClick: () => void) => DomBuilderItem} */
  const apiBtn = (label, onClick) => ({
    tag: 'button',
    className: 'btn btn-outline-secondary btn-sm',
    attrs: { type: 'button' },
    content: label,
    callback: el => el.addEventListener('click', onClick)
  });

  // tabella molto larga (sezione 5)
  /** @type {JsonTable} */
  let wideTable;
  let wideTableNarrow = false;
  const wideTableConfig = () => ({
    data: bigData(2),
    perPage: 10,
    caption: 'Tabella molto larga',
    classes: wideTableClasses(),
    cols: wideCols()
  });

  domBuilder([

    // =>> 1. Solo attributi HTML (senza JS)
    'h2 1. Configurazione solo da attributi HTML (senza JS)',
    'p Tutto da attributi (via domBuilder <code>attrs</code>): <code>data</code>, <code>cols</code>, <code>labels</code>, <code>tfoot</code> e <code>perpage</code> serializzati. Il render della colonna "Testo" usa la sintassi mustache-like <code>[[key]]</code>, la colonna "Importo" ha <code>tfootRender: "@sum"</code>. Ordinamento e ricerca sono lato client; con <code>perpage="5"</code> la navigazione pagine compare nella barra sotto la tabella, centrata (caption su una riga propria, sopra la paginazione: <code>captionPosition: \'abovePagination\'</code> di default), e i pulsanti pagina precedente/successiva nel blocco info, tra testo e ricerca.',
    {
      tag: 'json-table',
      attrs: {
        caption: 'Tabella configurata solo da attributi HTML (12 record, 5 per pagina)',
        data: JSON.stringify(demoData.slice(0, 12)),
        tfoot: 'true',
        perpage: '5',
        initialsort: JSON.stringify([{ key: 'euro', dir: 'desc' }]),
        cols: JSON.stringify([
          { key: 'id', dataType: 'id' },
          { key: 'text', title: 'Testo (render mustache-like)', render: '<a href="#/json-table?id=[[id]]">[[text]]</a>' },
          { key: 'date', title: 'Data', type: 'date' },
          { key: 'euro', title: 'Importo', dataType: 'euro', tfootRender: '@sum' },
          { key: 'perc', title: 'Percentuale', dataType: 'perc', tfootRender: '@avg' },
          { key: 'bool', title: 'Attivo', dataType: 'bool' }
        ]),
        labels: JSON.stringify({ searchPlaceholder: 'Placeholder da attributo labels (prevale su setDefaults)' })
      }
    },

    // =>> 1b. paginazione
    'h2 1b. Paginazione: <code>paginationButtons</code>, pulsanti "…", navigazione rapida e pagine nel testo info',
    'p Navigazione sotto la tabella centrata: prima e ultima pagina sempre visibili, più una finestra di <code>paginationButtons</code> pulsanti consecutivi (default 10). I pulsanti "…" fanno scorrere la finestra di <code>paginationButtons</code> posizioni <strong>senza cambiare pagina</strong>, fermandosi agli estremi. Al cambio di pagina la finestra resta ferma se la nuova pagina è visibile, altrimenti si sposta del minimo indispensabile; sulla prima/ultima pagina si accosta all\'estremo. Nel blocco info, tra testo e ricerca, i pulsanti pagina precedente/successiva; il testo info termina con <code>labels.infoPages</code> (<code>\' (pag. {page} di {totPages})\'</code>), solo se c\'è più di una pagina.',
    'p <strong>Cosa provare:</strong> "…" in avanti e indietro (la pagina corrente non cambia, il focus resta sul pulsante "…"); pulsanti avanti/indietro ai bordi della finestra (scorrimento di una posizione); clic su prima/ultima pagina; avanti/indietro del blocco info (il focus resta lì, e passa all\'altro pulsante quando arriva alla prima/ultima pagina); una ricerca (es. "lorem") che riduce il numero di pagine; navigazione da tastiera (Tab, Invio).',

    'h3 600 record, 5 per pagina (120 pagine), <code>paginationButtons</code> di default (10)',
    {
      className: 'flex flex-wrap gap-2 mbe-sm',
      children: [
        apiBtn('goToPage(1)', () => paginationTable.goToPage(1)),
        apiBtn('goToPage(37)', () => paginationTable.goToPage(37)),
        apiBtn('goToPage(60)', () => paginationTable.goToPage(60)),
        apiBtn('goToPage(ultima)', () => paginationTable.goToPage(paginationTable.state.totPages)),
        apiBtn('setSearch("lorem")', () => paginationTable.setSearch('lorem')),
        apiBtn('setSearch("")', () => paginationTable.setSearch(''))
      ]
    },
    {
      tag: 'json-table',
      id: 'jt-pagination-default',
      callback: el => {
        paginationTable = /** @type {JsonTable} */ (el);
        paginationTable.init({
          data: bigData(20),
          perPage: 5,
          caption: 'Paginazione con 120 pagine (paginationButtons: 10)',
          cols: paginationCols
        });
      }
    },

    'h3 <code>paginationbuttons="4"</code> e <code>captionposition="belowPagination"</code> da attributo HTML, <code>labels.infoPages</code> personalizzata',
    'p 150 record, 5 per pagina (30 pagine), finestra di 4 pulsanti: ogni "…" scorre di 4 posizioni. <code>labels.infoPages</code> è <code>\' (pagina {page} su {totPages})\'</code>, mentre <code>labels.nextPages</code>/<code>prevPages</code> personalizzano il <code>title</code> dei pulsanti "…".',
    {
      tag: 'json-table',
      id: 'jt-pagination-4',
      attrs: {
        data: JSON.stringify(bigData(5)),
        perpage: '5',
        paginationbuttons: '4',
        captionposition: 'belowPagination',
        caption: 'Paginazione con 30 pagine (paginationButtons: 4, captionPosition: belowPagination, da attributo)',
        cols: JSON.stringify(paginationCols),
        labels: JSON.stringify({
          infoPages: ' (pagina {page} su {totPages})',
          nextPages: 'Avanti: pagine {start}–{end}',
          prevPages: 'Indietro: pagine {start}–{end}'
        })
      }
    },

    'h3 Casi limite: 12 pagine (tutte visibili) e 13 pagine (pagina mostrata al posto del "…")',
    'p Con al massimo <code>paginationButtons</code> + 2 pagine non ci sono pulsanti "…". Con 13 pagine il salto nasconderebbe una sola pagina, che viene quindi mostrata al suo posto. La prima tabella ha <code>captionPosition: \'top\'</code> (caption in cima, sopra il blocco info), la seconda <code>labels.infoPages: \'\'</code> (nessuna indicazione delle pagine nel testo info) e la classe <code>classes.miniNav</code>.',
    {
      tag: 'json-table',
      id: 'jt-pagination-12',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: bigData(2),
        perPage: 5,
        caption: '60 record, 12 pagine (captionPosition: top, sopra il blocco info)',
        captionPosition: 'top',
        cols: paginationCols
      })
    },
    {
      tag: 'json-table',
      id: 'jt-pagination-13',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: bigData(3).slice(0, 65),
        perPage: 5,
        caption: '65 record, 13 pagine, senza infoPages',
        cols: paginationCols,
        classes: { miniNav: styles.demoMiniNav },
        labels: { infoPages: '' }
      })
    },

    'h3 miniNav: numero di pagina e popover delle pagine suggerite',
    'p Il numero di pagina della miniNav ("12 / 50") compare solo con più di due pagine (<code>miniNavInput</code>, default true): è modificabile e apre (click o frecce su/giù) un popover con al massimo 10 pagine suggerite. Tabelle: 2 pagine (nessun numero), 3 pagine (popover 1, 2, 3), 20 pagine (popover 1, 3, 5, 7, 9, 12, 14, 16, 18, 20), 200 pagine con <code>miniNavPopoverPosition: \'top\'</code> (popover sopra il numero), <code>miniNavInput: false</code> (solo pulsanti, da attributo), <code>miniNav: false</code> (nessuna miniNav).',
    ...[
      { id: 'jt-mininav-2', rows: 10, caption: '10 record, 2 pagine: nessun numero di pagina' },
      { id: 'jt-mininav-3', rows: 15, caption: '15 record, 3 pagine: popover 1, 2, 3' },
      { id: 'jt-mininav-20', rows: 100, caption: '100 record, 20 pagine: popover di 10 elementi' },
      { id: 'jt-mininav-top', rows: 1000, position: 'top', caption: '1000 record, 200 pagine, miniNavPopoverPosition: top' }
    ].map(({ id, rows, caption, position = 'bottom' }) => ({
      tag: 'json-table',
      id,
      callback: el => /** @type {JsonTable} */ (el).init({
        data: bigData(Math.ceil(rows / 30)).slice(0, rows),
        perPage: 5,
        miniNavPopoverPosition: position,
        caption,
        cols: paginationCols
      })
    })),
    {
      tag: 'json-table',
      id: 'jt-mininav-noinput',
      attrs: {
        data: JSON.stringify(bigData(2)),
        perpage: '5',
        mininavinput: 'false',
        caption: '60 record, 12 pagine, miniNavInput: false (da attributo)',
        cols: JSON.stringify(paginationCols)
      }
    },
    {
      tag: 'json-table',
      id: 'jt-mininav-off',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: bigData(2),
        perPage: 5,
        miniNav: false,
        caption: '60 record, 12 pagine, miniNav: false',
        cols: paginationCols
      })
    },

    // =>> 2. init() + jsonUrl + cols con funzioni
    'h2 2. init() da script + jsonUrl: colonne con funzioni, tipi custom, tfoot, nessuna paginazione',
    'p Dati via fetch (<code>jsonUrl</code>, servito dal devServer come file statico: funziona solo in sviluppo), <code>debug: true</code> (vedi console), <code>perPage: 0</code> (tutte le righe, nessuna navigazione). Colonne: <code>rowHeading</code>, <code>render(row, tr, td)</code> che restituisce un array domBuilder, <code>render</code> che decora solo la cella (restituisce <code>undefined</code> → rendering di default), tipo custom <code>km</code> (<code>dataTypes</code> con <code>inheritsFrom</code>), <code>headerClass</code> propagato a <code>cellClass</code>, colonna con <code>condition: false</code>, <code>tfootRender</code> come funzione, aggregato e stringa statica, <code>trCallback</code>, <code>renderZeroAs</code>, <code>infoText</code> da funzione, evento <code>jt:update</code> in console.',
    {
      tag: 'json-table',
      id: 'jt-ajax',
      callback: el => {
        el.addEventListener('jt:ready', e => {
          console.log('[demo] jt:ready', /** @type {CustomEvent} */ (e).detail.jsonTable);
        });
        el.addEventListener('jt:update', e => {
          const { reason, jsonTable } = /** @type {CustomEvent} */ (e).detail;
          console.log(`[demo] jt:update (${reason})`, jsonTable.state);
        });

        /** @type {JsonTable} */ (el).init({
          jsonUrl: '/demo-files/json-table/demo-data.json',
          debug: true,
          perPage: 0,
          caption: () => `Tabella da jsonUrl (caption da funzione, ${new Date().toLocaleTimeString('it-IT')})`,
          tableId: 'demo-ajax-table',
          tfoot: true,
          renderZeroAs: '0 (renderZeroAs)',
          classes: { table: 'table', wrapper: 'demo-wrapper' },
          infoText: (start, end, totRec, filteredRec) =>
            `<strong>${filteredRec}</strong> record visualizzati (righe ${start}–${end} di ${totRec}, infoText da init)`,
          dataTypes: {
            // nuovo tipo basato sul tipo predefinito `num`: stesse classi, stessi valori di sort/search e stessa gestione di NaN/zero
            km: {
              inheritsFrom: 'num',
              render: (value, row, params) => `${Number(value).toLocaleString(params.locale, params.numbersLocaleOpts)} km`
            }
          },
          cols: [
            { key: 'id', title: 'ID', dataType: 'id', rowHeading: true },
            {
              key: 'text',
              title: 'Testo (render → domBuilder array)',
              render: row => {
                const [first, ...rest] = String(row.text).split(' ');
                return [{ tag: 'strong', content: first }, { text: ` ${rest.join(' ')}` }];
              }
            },
            { key: 'number1', title: 'Numero', dataType: 'num', tfootRender: '@sum' },
            { key: 'number2', title: 'Distanza (tipo custom)', dataType: 'km', tfootRender: '@max' },
            { key: 'sfDatetime', title: 'Data/ora (oggetto Symfony)', dataType: 'datetime', headerClass: 'text-center' },
            { key: 'percDecimal', title: '% decimale', dataType: 'percDecimal', tfootRender: '@avg' },
            { key: 'euro', title: 'Importo', dataType: 'euro', tfootRender: rows => `${rows.length} righe (tfootRender fn)` },
            { key: 'bool', title: 'Bool', dataType: 'bool' },
            {
              key: 'boolCustomized',
              title: 'Bool con null',
              dataType: 'bool',
              // decora solo la cella: restituendo `undefined` resta il rendering del data type
              render: (row, tr, td) => {
                if (row.boolCustomized === null && td) {
                  td.title = 'Valore null (render → renderNullAs)';
                }
              }
            },
            { key: 'text', title: 'Colonna nascosta', condition: false }
          ],
          trCallback: (tr, row) => {
            tr.title = `Record #${row.id} (title impostato da trCallback)`;
          }
        });
      }
    },

    // =>> 3. custom template + project defaults + reload/destroy + API
    'h2 3. Template personalizzato, default di progetto, reload() / destroy() e API di stato',
    'p <code>template</code> con slot riordinati: ricerca e navigazione pagine sopra la tabella (slot <code>search</code> e <code>pagination</code>), info sotto; la barra sotto la tabella contiene quindi solo la caption. <code>data</code> e <code>cols</code> da attributo, 150 record con <code>perPage: 20</code>, <code>updateFooterOnPageChange: true</code> (subtotali di pagina). Il placeholder dell\'input arriva da <code>JsonTable.setDefaults()</code>. I pulsanti testano <code>reload()</code>, <code>destroy()</code> / <code>init()</code> e i metodi <code>goToPage()</code>, <code>setSort()</code>, <code>setSearch()</code>.',
    {
      className: 'flex flex-wrap gap-2 mbe-sm',
      children: [
        {
          tag: 'button',
          className: 'btn btn-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'reload() con 3 record',
          callback: el => el.addEventListener('click', () => {
            reloadableTable.reload({ data: demoData.slice(0, 3), caption: 'Dopo reload() con 3 record' });
          })
        },
        {
          tag: 'button',
          className: 'btn btn-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'reload() da jsonUrl',
          callback: el => el.addEventListener('click', () => {
            reloadableTable.reload({ data: null, jsonUrl: '/demo-files/json-table/demo-data.json', caption: 'Dopo reload() da jsonUrl' });
          })
        },
        {
          tag: 'button',
          className: 'btn btn-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'reload() senza record',
          callback: el => el.addEventListener('click', () => {
            reloadableTable.reload({ data: [], caption: 'Dopo reload() senza record (labels.noRows)' });
          })
        },
        {
          tag: 'button',
          className: 'btn btn-outline-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'goToPage(4)',
          callback: el => el.addEventListener('click', () => reloadableTable.goToPage(4))
        },
        {
          tag: 'button',
          className: 'btn btn-outline-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'setSort("euro", "desc")',
          callback: el => el.addEventListener('click', () => reloadableTable.setSort('euro', 'desc'))
        },
        {
          tag: 'button',
          className: 'btn btn-outline-secondary btn-sm',
          attrs: { type: 'button' },
          content: 'setSearch("lorem")',
          callback: el => el.addEventListener('click', () => reloadableTable.setSearch('lorem'))
        },
        {
          tag: 'button',
          className: 'btn btn-danger btn-sm',
          attrs: { type: 'button' },
          content: 'destroy()',
          callback: el => el.addEventListener('click', () => reloadableTable.destroy())
        },
        {
          tag: 'button',
          className: 'btn btn-success btn-sm',
          attrs: { type: 'button' },
          content: 'init() dopo destroy()',
          callback: el => el.addEventListener('click', () => {
            reloadableTable.init({ caption: 'Dopo destroy() + init()' }); // data e cols dagli attributi
          })
        }
      ]
    },
    {
      tag: 'json-table',
      attrs: {
        data: JSON.stringify(bigData(5)),
        caption: 'Tabella con template personalizzato (150 record, 20 per pagina)',
        cols: JSON.stringify([
          { key: 'id', dataType: 'id' },
          { key: 'text', title: 'Testo' },
          { key: 'date', title: 'Data', dataType: 'date' },
          { key: 'euro', title: 'Importo', dataType: 'euro', tfootRender: '@sum' }
        ])
      },
      callback: el => {
        reloadableTable = /** @type {JsonTable} */ (el);
        reloadableTable.init({
          perPage: 20,
          tfoot: true,
          updateFooterOnPageChange: true,
          template: [
            {
              className: `flex flex-wrap gap-2 mbe-sm ${styles.customInfo}`,
              children: [{ slot: 'search' }, { slot: 'pagination' }]
            },
            { slot: 'table' },
            { slot: 'resultInfo' }
          ]
        });
      }
    },

    // =>> 4. server-side
    'h2 4. Modalità server-side (paginazione, ordinamento e ricerca delegati al server)',
    'p <code>serverSide: true</code>: ogni cambio pagina, ordinamento o ricerca invia una nuova richiesta a <code>jsonUrl</code> con i parametri <code>page</code>, <code>start</code>, <code>perPage</code>, <code>sort</code>, <code>dir</code>, <code>search</code> (nomi configurabili con <code>serverParams</code>); il JSON restituisce le sole righe della pagina più <code>totRec</code> e <code>filteredRec</code>. L\'endpoint <code>/demo-api/json-table</code> è simulato da un middleware del devServer (circa 1.000 record, ritardo artificiale di 300 ms): funziona solo in sviluppo. Il <code>tfoot</code> non è disponibile in questa modalità (richiesto qui apposta: vedi avviso in console). <code>infoText</code> con i segnaposto <code>{page}</code> e <code>{totPages}</code>.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        jsonUrl: '/demo-api/json-table',
        serverSide: true,
        perPage: 15,
        tfoot: true, // ignorato in modalità server-side (warning in console)
        caption: 'Tabella server-side',
        infoText: 'Righe {start}–{end} di {filteredRec} ({totRec} totali) — pagina {page} di {totPages}',
        initialSort: { id: 'asc' },
        cols: [
          { key: 'id', title: 'ID', dataType: 'id' },
          { key: 'text', title: 'Testo' },
          { key: 'sfDatetime', title: 'Data/ora', dataType: 'datetime' },
          { key: 'number1', title: 'Numero', dataType: 'num' },
          { key: 'euro', title: 'Importo', dataType: 'euro' },
          { key: 'bool', title: 'Attivo', dataType: 'bool' }
        ]
      })
    },

    // =>> 4b. filterForm
    'h2 4b. Form di filtro collegato: <code>filterForm</code>',
    'p Il form sotto è libero (campi a scelta, qui un select, due numeri e un gruppo di checkbox <code>anni[]</code>) ed è collegato alla tabella con <code>filterForm: \'jt-filter-form\'</code>. I valori non vuoti vengono aggiunti alla query string di ogni richiesta, compresa la prima. Al submit il form non viene inviato: la tabella richiede di nuovo i dati e si ridisegna senza ricostruirsi, torna alla prima pagina, azzera la ricerca interna e mantiene l\'ordinamento. Anche il reset del form aggiorna la tabella. L\'endpoint simulato filtra per <code>attivo</code>, <code>importoMin</code>, <code>importoMax</code> e <code>anni[]</code>; <code>totRec</code> resta il totale non filtrato. Evento <code>jt:update</code> con <code>reason: \'filter\'</code> in console.',
    {
      tag: 'form',
      id: 'jt-filter-form',
      className: 'flex flex-wrap gap-2 mbe-sm',
      children: [
        {
          tag: 'select',
          className: 'form-control',
          attrs: { name: 'attivo', 'aria-label': 'Attivo' },
          children: [
            { tag: 'option', attrs: { value: '' }, content: 'Attivo: tutti' },
            { tag: 'option', attrs: { value: '1' }, content: 'Solo attivi' },
            { tag: 'option', attrs: { value: '0' }, content: 'Solo non attivi' }
          ]
        },
        { tag: 'input', className: 'form-control', attrs: { type: 'number', name: 'importoMin', placeholder: 'Importo min', step: 'any', 'aria-label': 'Importo minimo' } },
        { tag: 'input', className: 'form-control', attrs: { type: 'number', name: 'importoMax', placeholder: 'Importo max', step: 'any', 'aria-label': 'Importo massimo' } },
        ...['2019', '2020', '2021', '2023', '2024'].map(year => ({
          tag: 'label',
          className: 'form-check',
          children: [
            { tag: 'input', className: 'form-check-input', attrs: { type: 'checkbox', name: 'anni[]', value: year } },
            { tag: 'span', content: year }
          ]
        })),
        { tag: 'button', className: 'btn btn-primary btn-sm', attrs: { type: 'submit' }, content: 'Filtra' },
        { tag: 'button', className: 'btn btn-outline-secondary btn-sm', attrs: { type: 'reset' }, content: 'Azzera' }
      ]
    },
    {
      tag: 'json-table',
      callback: el => {
        el.addEventListener('jt:update', e => {
          const { reason, jsonTable } = /** @type {CustomEvent} */ (e).detail;
          if (reason === 'filter') {
            console.log('[demo] jt:update (filter)', jsonTable._filters?.toString(), jsonTable.state.filteredRec);
          }
        });
        /** @type {JsonTable} */ (el).init({
          jsonUrl: '/demo-api/json-table',
          serverSide: true,
          filterForm: 'jt-filter-form',
          perPage: 10,
          caption: 'Tabella server-side con form di filtro',
          infoText: 'Righe {start}–{end} di {filteredRec} ({totRec} totali)',
          cols: [
            { key: 'id', title: 'ID', dataType: 'id' },
            { key: 'text', title: 'Testo' },
            { key: 'date', title: 'Data', dataType: 'date' },
            { key: 'euro', title: 'Importo', dataType: 'euro' },
            { key: 'bool', title: 'Attivo', dataType: 'bool' }
          ]
        });
      }
    },

    // =>> rowspan
    'h2 Record su più righe: <code>rowspan</code>',
    'p Le colonne con <code>rowspan</code> (numero o funzione <code>row => numero</code>) generano una sola cella, le altre una cella per ogni <code>&lt;tr&gt;</code>, usando gli elementi dell\'array. <code>render</code> riceve l\'indice <code>subIdx</code>. Ordinamento e paginazione operano sui record, la ricerca e <code>@sum</code> su tutti gli elementi.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        perPage: 2,
        tfoot: true,
        data: [
          { order: 'A-100', customer: 'Rossi', items: ['Tavolo', 'Sedia', 'Lampada'], prices: [250, 40, 35] },
          { order: 'A-101', customer: 'Bianchi', items: ['Divano'], prices: [800] },
          { order: 'A-102', customer: 'Verdi', items: ['Libreria', 'Scrivania'], prices: [320] }
        ],
        cols: [
          { key: 'order', title: 'Ordine', rowHeading: true, rowspan: row => row.items.length },
          { key: 'customer', title: 'Cliente', rowspan: row => row.items.length },
          { key: 'items', title: 'Articolo', render: (row, tr, td, subIdx) => `${(subIdx ?? 0) + 1}. ${row.items[subIdx ?? 0]}` },
          { key: 'prices', title: 'Prezzo', dataType: 'euro', tfootRender: '@sum' }
        ]
      })
    },

    // =>> parse
    'h2 Preelaborazione del valore: <code>parse</code>',
    'p La colonna <em>Scadenza</em> calcola la data aggiungendo i giorni di pagamento e usa il data type <code>date</code> standard, che si occupa di formattazione, ordinamento e ricerca, senza un <code>render</code> dedicato.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: [
          { invoice: 'F-1', issueDate: '2026-03-10', paymentDays: 30 },
          { invoice: 'F-2', issueDate: '2026-03-20', paymentDays: 60 },
          { invoice: 'F-3', issueDate: '2026-04-01', paymentDays: 15 }
        ],
        cols: [
          { key: 'invoice', title: 'Fattura', rowHeading: true },
          { key: 'issueDate', title: 'Emissione', dataType: 'date' },
          { key: 'paymentDays', title: 'Giorni', dataType: 'num' },
          {
            key: 'dueDate',
            title: 'Scadenza',
            dataType: 'date',
            parse: row => {
              const date = new Date(row.issueDate);
              date.setDate(date.getDate() + row.paymentDays);
              return date.toISOString();
            }
          }
        ]
      })
    },

    // =>> 5. hScrollIndicator
    'h2 5. Tabella molto larga: indicatore di scroll orizzontale (<code>hScrollIndicator</code>)',
    'p Default (<code>hScrollIndicator: true</code>): indicatore sottile sopra la tabella, visibile solo con overflow orizzontale. Verificare che resti al suo posto e si aggiorni cambiando pagina, ordinando, cercando (con una ricerca che lascia solo righe corte la tabella può smettere di scorrere) e con i pulsanti <code>refresh()</code>, <code>reload()</code> (struttura ricostruita: nuovo indicatore, uno solo) e <code>destroy()</code> / <code>init()</code>.',
    {
      className: 'flex flex-wrap gap-2 mbe-sm',
      children: [
        apiBtn('refresh()', () => wideTable.refresh()),
        apiBtn('reload() con meno / più colonne', () => {
          wideTableNarrow = !wideTableNarrow;
          wideTable.reload({ cols: wideTableNarrow ? wideCols().slice(0, 4) : wideCols() });
        }),
        apiBtn('destroy()', () => wideTable.destroy()),
        apiBtn('init()', () => wideTable.init(wideTableConfig())),
      ]
    },
    {
      tag: 'json-table',
      callback: el => {
        wideTable = /** @type {JsonTable} */ (el);
        wideTable.init(wideTableConfig());
      }
    },
    'p <code>hScrollIndicator: { position: \'both\', sticky: true }</code>, 60 righe per pagina: scorrendo la pagina l\'indicatore superiore resta in cima alla finestra finché la tabella (con la barra del footer) è visibile; un secondo indicatore sta sotto la tabella.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: bigData(3),
        perPage: 60,
        caption: 'Indicatore sopra (sticky) e sotto',
        classes: wideTableClasses(),
        hScrollIndicator: { position: 'both', sticky: true },
        cols: wideCols()
      })
    },
    'p Da attributo HTML: <code>hscrollindicator=\'{"position":"bottom"}\'</code> (indicatore solo sotto la tabella).',
    {
      tag: 'json-table',
      attrs: {
        hscrollindicator: '{"position":"bottom"}',
        perpage: '5',
        data: JSON.stringify(demoData.slice(0, 10)),
        cols: JSON.stringify(wideCols()),
        classes: JSON.stringify(wideTableClasses())
      }
    },
    'p <code>hScrollIndicator: false</code>: nessun indicatore, resta solo la barra di scroll nativa.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: demoData.slice(0, 5),
        perPage: 0,
        classes: wideTableClasses(),
        hScrollIndicator: false,
        cols: wideCols()
      })
    },
    'p Tabella stretta (nessun overflow): l\'indicatore resta nascosto e non lascia spazio vuoto.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: demoData.slice(0, 3),
        perPage: 0,
        search: false,
        cols: [{ key: 'id', dataType: 'id' }, { key: 'perc', dataType: 'perc' }]
      })
    },

    // =>> 6. errors
    'h2 6. Gestione errori (vedi console)',
    'p Attributo <code>data</code> con JSON malformato (ignorato: nessuna sorgente dati e nessun errore perché non è stato chiamato <code>init()</code>), <code>jsonUrl</code> inesistente (errore HTTP in console, componente vuoto), <code>cols</code> mancante (errore di configurazione in console, componente vuoto), <code>cols</code> con <code>dataType</code> sconosciuto (idem).',
    {
      tag: 'json-table',
      attrs: { data: '[{"id": 1,}' }
    },
    'p Parametri non riconosciuti (avvisi in console, solo in sviluppo): attributo <code>perpages</code>, chiavi <code>serach</code> e <code>paginationDelta</code> in <code>init()</code>, <code>labels.serachPlaceholder</code>, chiave <code>sortabel</code> in una colonna. La tabella funziona comunque, ignorandoli.',
    {
      tag: 'json-table',
      attrs: { perpages: '5' },
      // cast ad `any`: parametri volutamente errati
      callback: el => /** @type {JsonTable} */ (el).init(/** @type {any} */ ({
        data: demoData.slice(0, 6),
        serach: false,
        paginationDelta: 2,
        labels: { serachPlaceholder: 'Typo nella label' },
        cols: [
          { key: 'id', dataType: 'id' },
          { key: 'text', title: 'Testo', sortabel: false }
        ]
      }))
    },
    'p Chiavi delle colonne non presenti nei dati (<code>console.error</code>, solo in sviluppo): <code>key</code> <code>boll</code> invece di <code>bool</code> (senza segnalazione la colonna mostrerebbe solo valori nulli) e chiave <code>idd</code> nel template mustache del <code>render</code>. Non vengono segnalate le colonne virtuali (<code>virtual: true</code> o <code>key</code> con prefisso <code>_</code>) e quelle con <code>parse</code>.',
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: demoData.slice(0, 6),
        search: false,
        cols: [
          { key: 'id', dataType: 'id' },
          // errore: la chiave corretta è `bool`
          { key: 'boll', title: 'Attivo (key errata)', dataType: 'bool' },
          // errore: `idd` nel template, la chiave corretta è `id`
          { key: 'text', title: 'Testo (template errato)', render: '<a href="#/json-table?id=[[idd]]">[[text]]</a>' },
          // nessun errore: valore calcolato con `parse`
          { key: 'euroVat', title: 'Importo + IVA (parse)', dataType: 'euro', parse: row => row.euro * 1.22 },
          // nessun errore: colonna virtuale esplicita
          { key: 'actions', title: 'virtual: true', virtual: true, sortable: false, searchable: false, render: row => `<a href="#/json-table?edit=${row.id}">modifica</a>` },
          // nessun errore: colonna virtuale per il prefisso `_`
          { key: '_view', title: 'prefisso _', sortable: false, searchable: false, render: '<a href="#/json-table?view=[[id]]">vedi</a>' }
        ]
      })
    },
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({ jsonUrl: '/demo-files/json-table/missing.json', cols: [{ key: 'id' }] })
    },
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({ data: demoData.slice(0, 2) })
    },
    {
      tag: 'json-table',
      callback: el => /** @type {JsonTable} */ (el).init({
        data: demoData.slice(0, 2),
        cols: [{ key: 'id', dataType: 'unknownType' }]
      })
    }

  ], root);

}

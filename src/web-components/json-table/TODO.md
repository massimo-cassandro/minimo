# json-table TODO

## Da sistemare

## Punti aperti
  * `statePageStorage` (4/12/2026): da verificare nel browser (con `stateStorage: 'local'`, pagina ripristinata solo dalla sessione)

  * `_collapseKey` di s-datatable (raggruppamento visivo valori ripetuti): da decidere

  * `reload()` azzera ricerca/ordinamento/pagina: valutare se conservarli

  * fuso orario degli oggetti data Symfony non gestito in `parseDate`; `sfTime`/`sfDatetime` da definire (TODO in `src/data-types.js`)

  * demo server-side (`/demo-api/json-table`, middleware del devServer in `demo/webpack-modules/json-table-dev-api.mjs`) e demo `jsonUrl` funzionano solo in sviluppo, non nella build GitHub Pages

  * sanitizer di `Element.setHTML`: json-table e domBuilder passano `{ sanitizer: {} }` perché la configurazione di default rimuove `class`/`id`/`style`/`data-*` (verificato in Chrome 152). Da verificare in Firefox/Safari quando supporteranno l'API

  * eventuale ottimizzazione della paginazione server-side: chunk di più pagine (`fetchSize`) se le richieste risultassero troppe

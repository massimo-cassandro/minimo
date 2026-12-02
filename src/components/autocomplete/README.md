# Autocomplete (versione transitoria)

Wrapper di [@tarekraafat/autocomplete.js](https://tarekraafat.github.io/autoComplete.js/#/) per campi chiave-valore con ricerca remota: il testo scelto va nel campo visibile, l'id in un campo hidden o in una `<select>` (singola o multipla con badge).

È il porting del vecchio pacchetto `@massimo-cassandro/autocomplete`, adattato a minimo in attesa della riscrittura senza librerie esterne (piano in [TODO-autocomplete/TODO-refactoring.md](../TODO-autocomplete/TODO-refactoring.md)).

## Installazione

La libreria è una peer dependency opzionale di minimo e va installata nel progetto:

```bash
npm i -S @tarekraafat/autocomplete.js
```

## Import

Il componente ha un export dedicato e non è incluso nell'entry point principale di minimo (così i progetti che non lo usano non devono installare la libreria):

```javascript
import { autocompleteEngine, checkAutocomplete, ac_default_params } from '@massimo-cassandro/minimo/autocomplete';
```

Il CSS non viene importato dal JS e va incluso dal progetto:

```css
@import '@massimo-cassandro/minimo/src/components/autocomplete/autocomplete.css';
```

Personalizzabile con le custom properties `--ac-*` (`--ac-color`, `--ac-bg-color`, `--ac-border-color`, `--ac-danger-color`, `--ac-box-shadow`, `--ac-list-item-bg`, `--ac-hover-color`, `--ac-muted-color`), definite su `.ac-autocomplete-wrapper`.

## Uso

```javascript
autocompleteEngine({
  autocomplete_field: document.getElementById('cliente-ac'),
  ac_url: '/api/clienti/autocomplete/', // la query viene accodata all'URL
  fetch_result_function: data => data.map(item => ({
    id: item.id,
    val: item.nome, // testo nel campo dopo la selezione
    list_display: `${item.nome}<br><small>${item.citta}</small>` // voce dell'elenco
  })),
  hidden_id: 'cliente-id', // creato se non esiste
  hidden_name: 'cliente_id',
  callback: (id, val) => console.log(id, val)
});
```

L'elenco completo dei parametri, con i valori di default e la descrizione, è in `ac_default_params` ([autocomplete-engine.js](./autocomplete-engine.js)). In sintesi:

- destinazione dell'id: `hidden_field` (elemento), `hidden_id` + `hidden_name` (hidden creato se assente) oppure `select_id` (select esistente; multipla se `select_multiple`, default `true`, con badge in `badges_container_id`)
- il campo non deve avere per forza un `id` né essere già nel documento (es. nei callback di `domBuilder`)
- il contenitore del campo (`autocomplete_parent_selector`, default `.form-group`) riceve la classe `ac-autocomplete-wrapper`, a cui fa riferimento il CSS

`checkAutocomplete(campo, hidden)` svuota entrambi i campi se il testo non corrisponde più all'ultima selezione (es. in un listener `submit`).

## Azzeramento della selezione

- Se il testo del campo viene cancellato o non corrisponde più all'ultima selezione (eventi `search`, `blur`, `change`, `keydown`), vengono svuotati l'hidden e la select singola e il `callback` viene chiamato con id e valore vuoti.
- **Reset del form** (`<button type="reset">` o `form.reset()`): un listener `reset` sul form del campo svuota l'hidden e la select singola, toglie le voci della select multipla con i relativi badge (come alla rimozione di un badge; `badges_remove_callback` non viene chiamato), rimuove `dataset.sel` e chiama il `callback` con valori vuoti. Senza questo listener l'id resterebbe: per un hidden la proprietà `value` riscrive anche l'attributo `value`, quindi il reset riporterebbe l'ultimo id selezionato.
  - Il listener è sincrono: i campi sono già vuoti per chi legge il form subito dopo il reset (es. json-table con `filterForm`, che lo rilegge in un `setTimeout`).
  - Il reset svuota sempre la selezione, anche con valori preregistrati (es. form di modifica), invece di riportare i valori iniziali.
  - Se un listener `reset` registrato prima annulla l'evento (`preventDefault()`), la selezione resta.

## Demo

`demo/` → pagina *Autocomplete* (solo con il devServer): tre varianti con verifica del reset e un form di filtro di json-table.

/*
  build-tokens-src/props-sort-order.mjs
  Ordine delle proprietà CSS usato da comparePropNames (formats/css.mjs) per ordinare le
  custom properties i cui nomi contengono il nome di una proprietà CSS, ad es.:
    --mpopup-width, --mpopup-min-width, --mpopup-max-width,
    --mpopup-height, --mpopup-min-height, --mpopup-max-height
  L'ordine è quello di stylelint-config-recess-order (elenco `groups`), già tra le
  dipendenze di minimo per lo stylelint-config condiviso.

  Opzioni di config (vedi config.mjs), applicate da build-tokens.mjs con setPropsSortOptions():
    - propsAlphabeticalOrder: true = ordine solo alfabetico (con le scale di taglia e peso),
      senza tener conto delle proprietà CSS (default: false)
    - propsSortAliases: abbreviazioni usate nei nomi, ricondotte a una proprietà CSS
      (es. `bg` → `background-color`); si aggiungono a quelle di default
      (propsSortAliasesDefault, qui sotto); un valore null toglie l'alias di default
      con la stessa chiave
*/

/* eslint-disable no-console */

let recessOrder = [];
try {
  recessOrder = (await import('stylelint-config-recess-order/groups')).default
    .flatMap((group) => group.properties);
} catch {
  console.warn('stylelint-config-recess-order non trovato: le custom properties saranno ordinate solo alfabeticamente.');
}

// nome della proprietà CSS → posizione nell'ordine di recess-order
const RECESS_RANK = new Map(recessOrder.map((prop, idx) => [prop, idx]));

/*
  Abbreviazioni di default: chiave = uno o più segmenti del nome (separati da trattini),
  valore = proprietà CSS di riferimento per l'ordinamento.
*/
export const propsSortAliasesDefault = {
  'bg': 'background-color',
  'bg-color': 'background-color',
  'bg-image': 'background-image',
  'radius': 'border-radius',
  'shadow': 'box-shadow',
  'ff': 'font-family',
  'fs': 'font-size',
  'fw': 'font-weight',
  'lh': 'line-height',
};

let isAlphabetical = false;
let aliases = new Map(Object.entries(propsSortAliasesDefault));
const rankCache = new Map();

/**
 * Imposta le opzioni di ordinamento (da chiamare una volta, prima della build).
 * @param {object} opts
 * @param {Record<string, string>} [opts.aliases] - abbreviazioni → proprietà CSS, già unite ai default (default: propsSortAliasesDefault)
 * @param {boolean} [opts.alphabetical] - true = ordine solo alfabetico, senza le proprietà CSS (default: false)
 */
export const setPropsSortOptions = ({ alphabetical = false, aliases: aliasMap = propsSortAliasesDefault } = {}) => {
  isAlphabetical = Boolean(alphabetical);
  aliases = new Map(Object.entries(aliasMap));
  rankCache.clear();
};

// posizione della proprietà CSS (o dell'abbreviazione) formata dai segmenti indicati
const rankOf = (segments) => {
  const key = segments.join('-').toLowerCase();
  return RECESS_RANK.get(aliases.get(key) ?? key);
};

// true se una qualsiasi sequenza di segmenti consecutivi forma una proprietà CSS (o un'abbreviazione)
const containsCssProp = (segments) => segments.some((_, start) =>
  segments.slice(start).some((_, len) => rankOf(segments.slice(start, start + len + 1)) !== undefined));

/**
 * Posizione nell'ordine di recess-order della proprietà CSS che, nel nome, contiene il
 * segmento di indice `idx`. Fra le sequenze di segmenti che lo contengono vale quella che
 * inizia prima e, a parità d'inizio, la più lunga (così in `border-radius-lg` si trova
 * `border-radius`, in `mpopup-min-width` si trova `min-width`). Le abbreviazioni
 * (propsSortAliases) sono verificate prima dei nomi delle proprietà. Una proprietà seguita
 * nel nome da un'altra proprietà non vale: lì indica una parte del componente (es. in
 * `mpopup-content-padding` vale `padding`, non `content`).
 * @param {string[]} segments - segmenti del nome
 * @param {number} idx - indice del segmento da cercare
 * @returns {number|undefined} posizione, o undefined se nessuna proprietà contiene il segmento
 *   (sempre undefined con propsAlphabeticalOrder: true)
 */
export const getCssPropRank = (segments, idx) => {
  if (isAlphabetical || !RECESS_RANK.size) return undefined;

  const cacheKey = `${segments.join('-')}|${idx}`;
  if (rankCache.has(cacheKey)) return rankCache.get(cacheKey);

  let rank;
  search:
  for (let start = 0; start <= idx; start++) {
    for (let end = segments.length; end > idx; end--) {
      const spanRank = rankOf(segments.slice(start, end));
      if (spanRank !== undefined && !containsCssProp(segments.slice(end))) {
        rank = spanRank;
        break search;
      }
    }
  }

  rankCache.set(cacheKey, rank);
  return rank;
};

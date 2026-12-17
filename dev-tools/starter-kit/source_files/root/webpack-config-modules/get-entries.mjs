// legge una directory (e le sue sottodirectory, fino alla profondità indicata)
// e costruisce l'oggetto entries di webpack

import * as path from 'path';
import * as fs from 'fs';

/**
 * Costruisce l'oggetto `entries` di webpack a partire dai file di una directory.
 *
 * - i file `.js` diventano entry con il nome del file senza estensione
 * - i file `*-css-only.css` diventano entry senza js; il suffisso `-css-only` viene
 *   rimosso dal nome della entry
 * - file e directory il cui nome inizia con `_` o `.` vengono ignorati
 * - il nome della entry è il percorso del file relativo a `source_dir`, senza estensione
 *   (es. `sub/file`): nella build viene così riprodotta la struttura della directory sorgente
 *
 * @param {Object} params
 * @param {number} [params.deep=1] - Livelli di sottodirectory da esaminare: con `source_dir = a`, `0` legge solo `a/`, `1` anche `a/b/` ma non `a/b/c/`, `Infinity` tutti (default: 1)
 * @param {string} params.source_dir - Directory da leggere, assoluta o relativa alla directory di lavoro
 * @returns {Object<string, string>} oggetto `{ nome_entry: percorso_assoluto_file }`
 *
 * @example
 * // app/
 * // ├── blog/
 * // │   ├── blog.js
 * // │   ├── _utils.js     → ignorato (prefisso `_`)
 * // │   └── list/list.js  → ignorato (oltre `deep`)
 * // └── shop/
 * //     └── shop-css-only.css
 * getEntries({ source_dir: path.resolve(__dirname, './app') });
 * // { 'blog/blog': '/…/app/blog/blog.js', 'shop/shop': '/…/app/shop/shop-css-only.css' }
 */
export function getEntries({ deep = 1, source_dir }) {

  if (!source_dir) {
    throw new Error('getEntries: `source_dir` è obbligatorio');
  }

  const entries = {}
    ,maxDepth = Number.isFinite(deep) || deep === Infinity ? Math.max(0, deep) : 1;

  const addEntry = (name, file) => {
    if (entries[name]) {
      // eslint-disable-next-line no-console
      console.warn(`getEntries: la entry "${name}" è definita più volte, viene usato ${file}`);
    }
    entries[name] = file;
  };

  // `rel_dir`: percorso della directory relativo a `source_dir`, con separatore `/`
  // (usato nel nome della entry), `level`: profondità della directory corrente
  const scan = (dir, rel_dir, level) => {
    const name_prefix = rel_dir ? `${rel_dir}/` : '';

    fs.readdirSync(dir, { withFileTypes: true })
      .filter(item => !/^[_.]/.test(item.name))
      .forEach(item => {
        const full_path = path.join(dir, item.name);

        if (item.isDirectory()) {
          if (level < maxDepth) {
            scan(full_path, rel_dir ? `${rel_dir}/${item.name}` : item.name, level + 1);
          }

        } else if (item.isFile()) {
          if (/\.js$/.test(item.name)) {
            addEntry(name_prefix + path.basename(item.name, '.js'), full_path);

          } else if (/-css-only\.css$/.test(item.name)) {
            addEntry(name_prefix + path.basename(item.name, '.css').replace(/-css-only$/, ''), full_path);
          }
        }
      });
  };

  scan(path.resolve(source_dir), '', 0);

  return entries;
}

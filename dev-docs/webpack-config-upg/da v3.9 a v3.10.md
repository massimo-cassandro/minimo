# Da v3.9 a v3.10

Novità della v3.10: in sviluppo, con il css iniettato da style-loader (`inlineCssInDevMode: true`, il default), viene generato un runtime webpack unico (`optimization.runtimeChunk: 'single'`, file `runtime.js`).

Con style-loader ogni entry css (es. `layout.critical`) diventa un bundle js caricato nella pagina insieme alla entry principale. Senza chunk condiviso (`useSharedChunk: false`) ogni bundle ha il proprio runtime e tutti registrano lo stesso callback globale `webpackHotUpdate<uniqueName>`: l'ultimo caricato sovrascrive gli altri. A ogni modifica di un css l'aggiornamento arriva al runtime sbagliato e l'HMR fallisce con:

```
Uncaught runtime error: Cannot set properties of undefined (setting './node_modules/css-loader/dist/cjs.js??ruleSet[1]...')
```

Con un runtime unico il conflitto non c'è. `runtime.js` viene inserito nella pagina da HtmlWebpackPlugin, quindi i template ejs/html non cambiano.

Il runtime unico non viene attivato se il css è estratto (`inlineCssInDevMode: false`, ad esempio nel setup Symfony, o con `purgeCssInDev: true`). In quel caso le entry css non producono js e il problema non si presenta. Inoltre `_main-tpl.html.twig` linka `runtime.js` solo con `useSharedChunk: true`, quindi un runtime separato renderebbe inattivo `index.js`. Con `useSharedChunk: true` il comportamento non cambia: `runtimeChunk: 'single'` era già attivo.

I moduli in `webpack-config-modules/` non cambiano.

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Riga 2: `// v.3.9` → `// v.3.10`.
2. Nell'oggetto `optimization`, alla fine dello spread condizionale del chunk `shared`, sostituisci:

```javascript
      }
      : {})
  },
```

con:

```javascript
      }
      // in dev, con il css iniettato da style-loader, ogni entry css (es. `layout.critical`)
      // diventa un bundle js caricato nella pagina insieme alla entry principale, ognuno
      // col proprio runtime: tutti registrano lo stesso callback globale
      // `webpackHotUpdate<uniqueName>` e l'HMR fallisce con "Cannot set properties of
      // undefined". Un runtime unico evita il conflitto (HtmlWebpackPlugin inietta
      // runtime.js automaticamente). Con il css estratto (es. setup symfony, che non
      // linka runtime.js senza chunk condiviso) le entry css non producono js e il
      // problema non si presenta
      : (isDevelopment && inlineCssInDevMode && !purgeCssInDev) ? { runtimeChunk: 'single' } : {})
  },
```

3. Se il progetto non usa HtmlWebpackPlugin ma template che linkano gli script a mano (es. Symfony/twig) e ha `inlineCssInDevMode: true`, fermati e chiedimi come procedere: in dev quei template dovrebbero linkare anche `runtime.js`, prima degli altri script. Se `optimization` ha una struttura diversa da quella dello snippet (es. config precedenti alla v3.9, senza `useSharedChunk`), mostramela e chiedimi come procedere.
4. Verifica il config risultante in sviluppo e in produzione:

```bash
for e in development production; do NODE_ENV="$e" node -e "
import('./webpack.config.mjs').then(m=>{const c=m.default;console.log(process.env.NODE_ENV,JSON.stringify((Array.isArray(c)?c[0]:c).optimization.runtimeChunk))}).catch(e=>console.log(e.message))" 2>&1 | grep -E '^(development|production)'; done
```

Output atteso con `useSharedChunk: false` e `inlineCssInDevMode: true`: `development "single"` e `production undefined`. Con `useSharedChunk: true`: `"single"` in entrambi i casi. Con `inlineCssInDevMode: false` e `useSharedChunk: false`: `undefined` in entrambi i casi.

5. Avvia il dev server, modifica un css (di una entry `.critical` e di quella principale) e verifica che l'aggiornamento avvenga senza l'overlay di errore.
6. Mostrami il diff prima di salvare.

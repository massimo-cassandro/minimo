# Da v3.8 a v3.9

Novità della v3.9: Babel legge il browser target da `.browserslistrc`. Dal preset di `babel-loader` viene tolto `targets: 'defaults'`, così `.browserslistrc` nella root del progetto diventa l'unica fonte del target per tutta la build: era già usato da autoprefixer (CSS), da webpack per il proprio codice di runtime e da cssnano, ma non da Babel.

Il problema risolto: con `targets: 'defaults'` il JS era compilato per i browser della query `defaults` di browserslist, che dipende dalle quote d'uso e oggi esclude le versioni meno recenti di Safari. Prova del 16/12/2026 in un progetto con la configurazione standard precedente (Babel 8.0.9, browserslist 4.29.4):

- JS (`defaults`): Chrome 109, Edge 152, Firefox 153, Safari 26.6, iOS 18.5, Samsung 29
- CSS (`.browserslistrc`): Chrome / Edge / Firefox 109, Safari / iOS 16, Samsung 20

Le funzionalità JS arrivate in Safari dopo la 16 passavano quindi senza trasformazioni, pur essendo Safari 16 nel target dichiarato. Dopo l'aggiornamento il JS viene compilato per gli stessi browser del CSS; l'output può essere un po' più grande, perché le trasformazioni necessarie per i browser meno recenti del target ora vengono applicate.

Senza `targets`, Babel cerca `.browserslistrc` nella dir da cui si lancia webpack, risalendo le cartelle. Se non lo trova, Babel 8 usa la query `defaults`, cioè il comportamento precedente: la modifica non cambia nulla nei progetti senza `.browserslistrc`. Con Babel 7 invece, in assenza di `.browserslistrc`, il codice verrebbe trasformato tutto in ES5: in quel caso aggiornare prima Babel o aggiungere il file.

Il target standard dei nuovi progetti è `baseline 2023 with downstream` (`.browserslistrc` dello starter-kit); per i progetti esistenti l'aggiornamento della config webpack **non** richiede di cambiare `.browserslistrc`, che resta quello del progetto.

I moduli in `webpack-config-modules/` non cambiano e non ci sono dipendenze da aggiornare (le query `baseline …` richiedono browserslist ≥ 4.25, già presente con le versioni attuali di Babel).

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Controlla che nella root del progetto ci sia `.browserslistrc` e che `@babel/core` sia alla versione 8 (`node -p "require('@babel/core/package.json').version"`). Se manca `.browserslistrc`, fermati e chiedimi come procedere. Non modificare il contenuto di `.browserslistrc`.
2. Riga 2 di `webpack.config.mjs`: `// v.3.8` → `// v.3.9`.
3. Nelle opzioni di `babel-loader`, sostituisci il preset:

```javascript
              options: {
                presets: [['@babel/preset-env', { targets: 'defaults' }]]
              }
```

con:

```javascript
              options: {
                /*
                  Nessun `targets`: il browser target è letto da `.browserslistrc` nella root del
                  progetto (unica fonte, la stessa di autoprefixer). Senza `.browserslistrc` Babel 8
                  usa la query `defaults` di browserslist
                */
                presets: ['@babel/preset-env']
              }
```

4. Se il preset ha altre opzioni oltre a `targets` (es. `useBuiltIns`, `corejs`), togli solo `targets` e lascia le altre. Se `targets` è impostato altrove (top-level nelle opzioni di `babel-loader`, `babel.config.*`, `.babelrc`), segnalamelo prima di modificarlo.
5. Verifica che in nessuna configurazione esportata il preset abbia ancora `targets`:

```bash
NODE_ENV=production node -e "
import('./webpack.config.mjs').then(m=>[m.default].flat().forEach(c=>{const f=rs=>rs.flatMap(r=>[r,...f(r.oneOf||[]),...f(r.rules||[])]);console.log(JSON.stringify(f(c.module.rules).map(r=>r.use?.options?.presets).filter(Boolean)))})).catch(e=>console.log(e.message))"
```

Output atteso, una riga per ogni configurazione: `[["@babel/preset-env"]]`.

6. Verifica che i target usati da Babel coincidano con quelli di `.browserslistrc`:

```bash
node -e "
const b=require('@babel/core');let o='';const l=console.log;console.log=(...a)=>{o+=a.join(' ')+'\n'};
b.transformSync('x??1',{filename:process.cwd()+'/x.js',configFile:false,babelrc:false,presets:[['@babel/preset-env',{debug:true}]]});
console.log=l;console.log(o.match(/Using targets:[\s\S]*?}/)[0])"
npx browserslist
```

Le versioni minime per browser stampate dal primo comando devono corrispondere alle più basse elencate dal secondo.

7. Lancia la build di produzione e confronta le dimensioni degli asset JS con quelle della build precedente: un aumento contenuto è normale. Se è disponibile Chrome DevTools MCP, controlla nel browser che le pagine principali non diano errori in console.
8. Mostrami il diff prima di salvare.

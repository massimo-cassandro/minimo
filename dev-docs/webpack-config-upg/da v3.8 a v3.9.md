# Da v3.8 a v3.9

Novità della v3.9: Babel legge il browser target da `.browserslistrc`. Dal preset di `babel-loader` viene tolto `targets: 'defaults'`, così `.browserslistrc` nella root del progetto diventa l'unica fonte del target per tutta la build: era già usato da autoprefixer (CSS), da webpack per il proprio codice di runtime e da cssnano, ma non da Babel.

Il problema risolto: con `targets: 'defaults'` il JS era compilato per i browser della query `defaults` di browserslist, che dipende dalle quote d'uso e oggi esclude le versioni meno recenti di Safari. Prova del 16/12/2026 in un progetto con la configurazione standard precedente (Babel 8.0.9, browserslist 4.29.4):

- JS (`defaults`): Chrome 109, Edge 152, Firefox 153, Safari 26.6, iOS 18.5, Samsung 29
- CSS (`.browserslistrc`): Chrome / Edge / Firefox 109, Safari / iOS 16, Samsung 20

Le funzionalità JS arrivate in Safari dopo la 16 passavano quindi senza trasformazioni, pur essendo Safari 16 nel target dichiarato. Dopo l'aggiornamento il JS viene compilato per gli stessi browser del CSS; l'output può essere un po' più grande, perché le trasformazioni necessarie per i browser meno recenti del target ora vengono applicate.

Senza `targets`, Babel cerca `.browserslistrc` nella dir da cui si lancia webpack, risalendo le cartelle. Se non lo trova, Babel 8 usa la query `defaults`, cioè il comportamento precedente: la modifica non cambia nulla nei progetti senza `.browserslistrc`. Con Babel 7 invece, in assenza di `.browserslistrc`, il codice verrebbe trasformato tutto in ES5: in quel caso aggiornare prima Babel o aggiungere il file.

Il target standard è `baseline 2023 with downstream` (`.browserslistrc` dello starter-kit). Con il passaggio alla v3.9 anche nei progetti esistenti `.browserslistrc` viene allineato alla versione dello starter-kit di minimo, e si verifica che sia disponibile la skill Modern Web Guidance, installata come plugin di Claude Code a livello utente (vedi [`baseline e modern web guidance.md`](<../baseline e modern web guidance.md#installazione>)), che usa lo stesso target per i suggerimenti dell'agente.

I moduli in `webpack-config-modules/` non cambiano e non ci sono dipendenze da aggiornare (le query `baseline …` richiedono browserslist ≥ 4.25, già presente con le versioni attuali di Babel).

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Controlla che nel progetto sia installata la versione attuale di minimo: confronta la versione installata (`node -p "require('@massimo-cassandro/minimo/package.json').version"`) con l'ultima pubblicata (`npm view @massimo-cassandro/minimo version`). Se minimo manca o la versione installata è precedente, fermati e chiedimi conferma per installare l'ultima versione (`npm install @massimo-cassandro/minimo@latest`, o il comando equivalente del package manager del progetto) prima di procedere: i passi successivi usano i file dello starter-kit e della documentazione contenuti nel pacchetto.
2. Controlla che `@babel/core` sia alla versione 8 (`node -p "require('@babel/core/package.json').version"`) e browserslist almeno alla 4.25 (`npx browserslist --version`). Se non lo sono, fermati e chiedimi come procedere.
3. Aggiorna `.browserslistrc` nella root del progetto alla versione dello starter-kit di minimo, `node_modules/@massimo-cassandro/minimo/dev-tools/starter-kit/source_files/root/_browserslistrc`: sostituisci il contenuto del file con quello del modello, o crea il file se manca. Prima di sostituirlo, mostrami il contenuto attuale e il risultato di `npx browserslist` prima e dopo la modifica: se il target attuale è personalizzato (es. browser aggiunti per esigenze del progetto), chiedimi se mantenerlo.
4. Riga 2 di `webpack.config.mjs`: `// v.3.8` → `// v.3.9`.
5. Nelle opzioni di `babel-loader`, sostituisci il preset:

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

6. Se il preset ha altre opzioni oltre a `targets` (es. `useBuiltIns`, `corejs`), togli solo `targets` e lascia le altre. Se `targets` è impostato altrove (top-level nelle opzioni di `babel-loader`, `babel.config.*`, `.babelrc`), segnalamelo prima di modificarlo.
7. Verifica che in nessuna configurazione esportata il preset abbia ancora `targets`:

```bash
NODE_ENV=production node -e "
import('./webpack.config.mjs').then(m=>[m.default].flat().forEach(c=>{const f=rs=>rs.flatMap(r=>[r,...f(r.oneOf||[]),...f(r.rules||[])]);console.log(JSON.stringify(f(c.module.rules).map(r=>r.use?.options?.presets).filter(Boolean)))})).catch(e=>console.log(e.message))"
```

Output atteso, una riga per ogni configurazione: `[["@babel/preset-env"]]`.

8. Verifica che i target usati da Babel coincidano con quelli di `.browserslistrc`:

```bash
node -e "
const b=require('@babel/core');let o='';const l=console.log;console.log=(...a)=>{o+=a.join(' ')+'\n'};
b.transformSync('x??1',{filename:process.cwd()+'/x.js',configFile:false,babelrc:false,presets:[['@babel/preset-env',{debug:true}]]});
console.log=l;console.log(o.match(/Using targets:[\s\S]*?}/)[0])"
npx browserslist
```

Le versioni minime per browser stampate dal primo comando devono corrispondere alle più basse elencate dal secondo.

9. Lancia la build di produzione e confronta le dimensioni degli asset JS con quelle della build precedente: un aumento contenuto è normale. Se è disponibile Chrome DevTools MCP, controlla nel browser che le pagine principali non diano errori in console.
10. Modern Web Guidance (vedi <https://github.com/massimo-cassandro/minimo/blob/main/dev-docs/baseline%20e%20modern%20web%20guidance.md>, sezione *Installazione*):
   - controlla che il plugin di Claude Code sia installato a livello utente: `grep '"modern-web-guidance@' ~/.claude/plugins/installed_plugins.json`. Se manca, chiedimi conferma per installarlo con `claude plugin install modern-web-guidance --marketplace GoogleChrome/modern-web-guidance -s user`; non installare la skill nel progetto
   - se nel progetto c'è un'installazione per progetto (`.agents/skills/modern-web-guidance/`, `.claude/skills/modern-web-guidance`, `skills-lock.json`), rimuovila e togli le relative righe dal `.gitignore`, come descritto nella sezione *Passaggio dall'installazione per progetto al plugin*
   - se il progetto è condiviso con altri sviluppatori, proponimi di dichiarare il plugin nel `.claude/settings.json` del progetto (sezione *Progetti condivisi*)
   - controlla che il `CLAUDE.md` del progetto abbia il paragrafo `## Baseline target` con il rimando a `.browserslistrc` (senza, la skill usa *Baseline Widely available*); se manca, proponimi il testo da aggiungere
11. Mostrami il diff prima di salvare.

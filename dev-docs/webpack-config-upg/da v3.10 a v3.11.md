# Da v3.10 a v3.11

Novità della v3.11: i pdf hanno una regola propria e non sono più gestiti insieme alle immagini.

Prima i pdf finivano in `imgs/`, come le immagini. Ora vanno di default nella dir di output di js e css, cioè nella root dell'output, perché le entry dello starter-kit hanno nomi senza dir (`index`, `error-pages`).

Per i progetti con le entry raggruppate in dir per pagina (es. `'pagina/script': './app/pages/pagina/script.js'`, con output `pagina/script.[hash].js`), il config ha un'alternativa commentata. Con questa il pdf va nella dir della pagina che lo importa, cioè il primo livello sotto `app/pages`. Ad esempio `app/pages/pagina/docs/x.pdf` diventa `pagina/x.[hash].pdf`. Un pdf fuori da `app/pages` va nella root dell'output.

Corretto anche il nome dei file nella regola commentata di responsive-loader (`?metadata`). Lì `[ext]` non comprende il punto, a differenza degli asset module di webpack, quindi il nome giusto è `[name].[contenthash].[ext]`. Con `[name].[contenthash][ext]` si otteneva `x.<hash>png`.

Viceversa, negli asset module (`type: 'asset/resource'`) `[ext]` comprende già il punto. Con `.[ext]` si ottiene un nome con due punti (`x.<hash>..pdf`). Lo starter-kit non ha questo problema, ma i progetti con regole scritte a mano vanno controllati (vedi il passo 4 del prompt).

I moduli in `webpack-config-modules/` non cambiano.

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Riga 2: `// v.3.10` → `// v.3.11`.
2. Nelle `rules`, sostituisci l'inizio della regola delle immagini:

```javascript
      // =>> rules: Images / pdf
      {
        test: /\.(?:gif|png|jpg|jpeg|webp|avif|pdf)$/i,
```

con:

```javascript
      // =>> rules: pdf
      // nella dir di output di js e css (root dell'output, nomi delle entry senza dir)
      {
        test: /\.pdf$/i,
        type: 'asset/resource',
        generator: {
          filename: '[name].[contenthash][ext]'

          // in alternativa, con entry raggruppate in dir per pagina
          // (es. `'pagina/script': './app/pages/pagina/script.js'`, output `pagina/script.[hash].js`),
          // nella dir della pagina che li importa: primo livello sotto app/pages,
          // es. app/pages/pagina/docs/x.pdf => pagina/x.[hash].pdf; fuori da app/pages nella root.
          // pathData.filename è il percorso del sorgente relativo al `context`
          // (non impostato: la root del progetto)
          // filename: pathData => {
          //   const pageDir = pathData.filename.match(/^app\/pages\/([^/]+)\//)?.[1];
          //   return (pageDir? `${pageDir}/` : '') + '[name].[contenthash][ext]';
          // }
        }
      },

      // =>> rules: Images
      {
        test: /\.(?:gif|png|jpg|jpeg|webp|avif)$/i,
```

   Se il progetto ha già un'impostazione ad hoc per i pdf (es. una regola separata con una dir di output propria, o un `filename` diverso da `imgs/[name].[contenthash][ext]`), mantieni l'impostazione presente e non applicare lo snippet. Correggi solo l'eventuale doppio punto (vedi il passo 4) e mostrami la regola esistente.

   Altrimenti adegua lo snippet al progetto, mostrandomi prima i casi dubbi:
   - se i nomi delle entry hanno una dir per pagina (es. `'pagina/script'`), proponimi di attivare l'alternativa commentata;
   - se il config imposta `context` (es. `context: path.resolve(__dirname, './app')`), `pathData.filename` è relativo a quella dir: togli `app\/` dalla regexp (`/^pages\/([^/]+)\//`) e aggiorna il commento;
   - se le pagine non stanno in `app/pages`, adegua la regexp e chiedimi conferma;
   - se la regola delle immagini ha una forma diversa (es. senza `oneOf`) o il progetto ha più config webpack (es. un config separato per una dashboard), mostramele e chiedimi come procedere.
3. Se la regola commentata di responsive-loader (`'./img.jpg?metadata'`) contiene `name: '[name].[contenthash][ext]'`, sostituiscilo con `name: '[name].[contenthash].[ext]'` e aggiungi sopra il commento `// responsive-loader: [ext] senza punto (diverso dagli asset module)`. Se la regola è attiva e usa già `.[ext]`, lasciala così.
4. Cerca nel config (e negli eventuali altri config webpack) i `filename` degli asset module scritti con `.[ext]`:

```bash
grep -n "\.\[ext\]" webpack*.mjs webpack-config-modules/*.mjs
```

   Nelle regole `type: 'asset/resource'` sostituisci `.[ext]` con `[ext]`. Lascia invariati i `name` di responsive-loader. Elencami le righe trovate prima di modificarle.
5. Cerca negli import i pdf usati dal progetto, e nel codice o nei template eventuali url scritti a mano con `imgs/` per i pdf:

```bash
grep -rn "\.pdf" app templates --include=*.js --include=*.jsx --include=*.mjs --include=*.twig --include=*.ejs --include=*.html
```

   Gli url ricavati dall'import o dal manifest si aggiornano da soli. Segnalami quelli scritti a mano.
6. Verifica con una build di produzione:

```bash
NODE_ENV=production npx webpack
```

   Output atteso: nessun pdf in `imgs/`. I pdf sono nella root dell'output, o nella dir della pagina con l'alternativa attiva, con un solo punto prima dell'estensione. Lo stesso vale per i nomi nel manifest, se il progetto lo genera. I vecchi file in `imgs/` restano nell'output finché non vengono cancellati, a meno che `output.clean` sia attivo.
7. Mostrami il diff prima di salvare.

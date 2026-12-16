# Da v3.6 a v3.7

Novità della v3.7: in sviluppo la cache in memoria di webpack è limitata all'ultima generazione (`cache: { type: 'memory', maxGenerations: 1 }`). Con il default (`maxGenerations: Infinity`) il dev server conserva i moduli di tutte le build precedenti: dopo un paio d'ore di rebuild node esaurisce l'heap e termina con exit code 134 (out of memory). Con `maxGenerations: 1` restano in memoria solo i moduli dell'ultima build e l'heap non cresce a ogni rebuild. In produzione la cache è disattivata (`false`). I moduli in `webpack-config-modules/` non cambiano.

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Riga 2: `// v.3.6` → `// v.3.7`.
2. Nell'oggetto `config`, prima di `devtool`, aggiungi:

```javascript
  // cache in memoria limitata all'ultima generazione: con il default (maxGenerations
  // Infinity) il dev server conserva i moduli di tutte le build precedenti e, dopo
  // un paio d'ore di rebuild, node esaurisce l'heap e termina (exit 134, OOM)
  cache: isDevelopment ? { type: 'memory', maxGenerations: 1 } : false,
```

3. Se il config ha già una chiave `cache`, non aggiungerne una seconda: mostramela e chiedimi come procedere. Se `isDevelopment` non è definita (config precedenti alla v3.3), usa l'espressione equivalente già presente nel file (es. `process.env.NODE_ENV === 'development'`).
4. Verifica che il config sia valido in sviluppo e in produzione:

```bash
for e in development production; do NODE_ENV="$e" node -e "
import('./webpack.config.mjs').then(m=>{const c=m.default;console.log(process.env.NODE_ENV,JSON.stringify((Array.isArray(c)?c[0]:c).cache))}).catch(e=>console.log(e.message))"; done
```

Output atteso: `development {"type":"memory","maxGenerations":1}` e `production false`.

5. Mostrami il diff prima di salvare.

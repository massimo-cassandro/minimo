# Da v3.5 a v3.6

Novità della v3.6: compatibilità con **purgecss-webpack-plugin v9**, che richiede Node.js ≥ 22.12 e `webpack` come dipendenza diretta del progetto (ora è peer dependency).

Nella v9 l'opzione `only` del plugin è confrontata con il **nome del chunk** (per una entry, la sua chiave in `entry`) e non più come sottostringa del path dell'asset. Il modulo `purgecss-setup.mjs` v.3 usava `only: ['.critical']`, che con la v9 non trova nessun chunk: il passaggio stretto sui css `.critical` verrebbe saltato senza errori (i critical riceverebbero solo il purge generale).

Il modulo `webpack-config-modules/purgecss-setup.mjs` passa alla **v.4**: accetta il nuovo parametro `criticalEntries` (nomi delle entry critical) e lo usa come `only`; se l'elenco è vuoto il passaggio critical non viene creato. Il nome completo dell'entry funziona sia con la v8 (sottostringa del path `layout.critical.<hash>.css`) sia con la v9 (nome del chunk), quindi il modulo v.4 è compatibile con entrambe le versioni del plugin. Il plugin v9 va comunque **installato contestualmente all'upgrade del config**, nello stesso intervento: un progetto alla v3.6 deve avere purgecss-webpack-plugin v9.

Gli altri moduli in `webpack-config-modules/` non cambiano.

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Sostituisci `webpack-config-modules/purgecss-setup.mjs` con la v.4 dello starter-kit (`minimo/dev-tools/starter-kit/source_files/root/webpack-config-modules/purgecss-setup.mjs`). Se il file del progetto ha modifiche locali rispetto alla v.3, mostramele prima di sovrascrivere.
2. `webpack.config.mjs`, riga 2: `// v.3.5` → `// v.3.6`.
3. Nella chiamata `createPurgeCSSPlugins({`, aggiungi come prima opzione:

```javascript
        // entry critical per nome (con purgecss-webpack-plugin v9 `only` è
        // confrontato con il nome del chunk, non con il path dell'asset)
        criticalEntries: Object.keys(entries).filter(name => name.endsWith('.critical')),
```

   (`entries` è l'oggetto delle entry definito in testa al config; se nel progetto ha un altro nome, adegua.)
4. Verifica che Node sia ≥ 22.12 (`node -v`) e che `webpack` sia in `devDependencies`; se manca: `npm i -D webpack`.
5. Aggiorna il plugin nello stesso intervento (fa parte dell'upgrade alla v3.6, non è facoltativo): in `package.json` `"purgecss-webpack-plugin": "^9.0.0"`, poi `npm i`, e verifica che la versione installata sia la 9 (`grep '"version"' node_modules/purgecss-webpack-plugin/package.json`).
6. Lancia la build di produzione e verifica che termini senza errori. Se il progetto ha entry `.critical`, verifica il passaggio critical attivando temporaneamente `debug: true` in `createPurgeCSSPlugins`: nel log `[PurgeCSS] Selettori rimossi (critical)` devono comparire gli asset `*.critical*.css` (con il modulo v.3 + plugin v9 la sezione risulterebbe vuota).
7. Mostrami il diff prima di salvare.

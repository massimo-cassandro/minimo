# Da v3.7 a v3.8

Novità della v3.8: `RemoveEmptyScriptsPlugin` ignora i CSS Modules (`ignore: [/\.module\.css$/]`). Senza questa esclusione, nella build di produzione il plugin può eliminare il js di una entry che ha invece del contenuto.

Il plugin (verificato con `webpack-remove-empty-scripts` 1.1.1) cancella il js di una entry quando tutte le risorse che le attribuisce sono file di stile, ma nel cercarle salta le dipendenze già incontrate in una entry precedente. Se una entry importa un proprio `.module.css` e per il resto solo moduli condivisi con altre entry (es. i componenti di minimo), può restare solo il `.module.css`: la entry viene considerata vuota e il suo js viene eliminato, senza errori nella build. L'unico segnale è la riga `remove-empty-scripts  remove …/<entry>.<hash>.js` nel log. In sviluppo il problema non si presenta, perché il plugin è disattivato.

Le entry solo CSS (file `.css` o `.scss` indicati direttamente in `entry`) non sono interessate: il loro js vuoto continua a essere eliminato. I moduli in `webpack-config-modules/` non cambiano e non ci sono dipendenze da aggiornare.

Prompt per aggiornare un progetto esistente:

Riepilogo:

1. Riga 2: `// v.3.7` → `// v.3.8`.
2. Nelle opzioni di `new RemoveEmptyScriptsPlugin({ ... })` aggiungi `ignore`, lasciando invariate le altre opzioni:

```javascript
    new RemoveEmptyScriptsPlugin({
      enabled: !isDevelopment,
      verbose: true,
      /*
        I CSS Modules sono sempre importati da un js: senza questa esclusione il plugin può
        considerare vuota, ed eliminare, una entry il cui js ha invece del contenuto
        (succede se gli altri moduli che importa sono condivisi con entry già elaborate)
      */
      ignore: [/\.module\.css$/]
    }),
```

3. Se `ignore` è già presente, aggiungi la nuova espressione a quelle esistenti. Se il progetto usa CSS Modules con un'altra estensione (es. `.module.scss`), adegua l'espressione (es. `/\.module\.(css|scss)$/`). Se il plugin non è usato nel progetto, cambia solo la versione.
4. Verifica che l'opzione sia attiva in tutte le configurazioni esportate:

```bash
NODE_ENV=production node -e "
import('./webpack.config.mjs').then(m=>[m.default].flat().forEach(c=>console.log(String(c.plugins.find(p=>p?.options?.ignore&&p.options.remove)?.options.ignore)))).catch(e=>console.log(e.message))"
```

Output atteso, una riga per ogni configurazione: `/\.module\.css$/`.

5. Lancia la build di produzione e controlla nel log le righe `remove-empty-scripts  remove …`: devono riguardare solo entry che puntano direttamente a un file di stile.
6. Mostrami il diff prima di salvare.

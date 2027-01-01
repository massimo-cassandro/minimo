# Dev tools web app

Raccolta di utilità da utilizzare nel browser, raggiungibili online da https://massimo-cassandro.github.io/minimo/tools

- [Color & Font Set Builder](src/color-font-set-builder/): scale di colori a partire da un colore base, con verifica del contrasto ed esportazione in CSS, design token e SVG (<https://massimo-cassandro.github.io/minimo/tools/color-font-set-builder/>)

La build (`npm run "webpack WEB TOOLS prod"`) va eseguita prima del commit: il workflow di GitHub Pages pubblica il contenuto di `build/` così com'è. Tutti i percorsi sono relativi, quindi le pagine funzionano anche aprendo i file di `build/` direttamente dal disco.

Ogni web app usa un proprio set di custom properties, generato dai token in `src/<app>/design-tokens/` e indicato in `appsCustomPropsFiles` di [webpack.config.mjs](webpack.config.mjs). La pagina iniziale reindirizza soltanto a un'app e non ha css.

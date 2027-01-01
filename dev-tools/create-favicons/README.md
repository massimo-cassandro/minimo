# Create favicons

Crea i file favicon come descritto in [How to Favicon in 2026](https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs).

Il file sorgente può essere SVG o un formato raster (PNG, JPEG, WEBP, GIF, TIFF, AVIF). I file generati sono PNG (apple-touch-icon e icone per il manifest, compresa quella *maskable*) e ICO (un'altra favicon per la compatibilità con i browser più vecchi); viene generata anche una favicon SVG, ma solo quando il file sorgente è a sua volta SVG (da una sorgente raster non si può ricavare una favicon vettoriale). Viene generato anche il file `manifest.webmanifest`, insieme a uno snippet HTML opzionale con i tag `link` per inserire gli elementi generati (lo snippet omette il tag `link` SVG quando non è stata generata alcuna favicon SVG).

Le immagini vengono generate con [Sharp](https://sharp.pixelplumbing.com/), [SVGO](https://github.com/svg/svgo) e [sharp-ico](https://github.com/ssnangua/sharp-ico).

## Installazione

```bash
npm i -D @massimo-cassandro/minimo
```

## Creazione dei file di configurazione di esempio (vedi sotto)

```bash
npx create-favicons init
```

## Utilizzo

```bash
npx create-favicons [--dir=./path/to/dir]
```

Lo script viene normalmente eseguito nella directory corrente, ma con il parametro opzionale `--dir`
si può indicare una directory alternativa (percorso relativo alla directory di esecuzione).

Lo script cerca prima nella directory di lavoro il file `create-favicons-cfg.mjs`, che contiene un oggetto
con tutti i parametri necessari (vedi sotto).

Se manca, cerca il file `favicon-src.svg` da usare come sorgente per tutte le immagini, assumendo i valori di default (vedi sotto) per tutti gli altri parametri.

Tra gli altri, si può indicare il parametro `small_src_img` se serve un'immagine ottimizzata per le dimensioni ridotte (32px).

Il formato migliore per i file sorgente è SVG, oppure PNG/JPEG/WEBP/GIF/TIFF/AVIF.

Se entrambi i file mancano, viene restituito un errore.

I parametri di default sono elencati in dettaglio nel file `dev-tools/create-favicons/src/default-params.mjs`
e possono essere personalizzati nel file di configurazione, che deve avere questa forma:

```javascript
// file create-favicons-cfg.mjs
const params = [{ /* ... */ }];

export default params;
```

`params` può essere un oggetto o un array. Nel secondo caso, ogni elemento dell'array corrisponde a un set di favicon diverso.

Per creare un file cfg di esempio **nella directory corrente** (con tutti i valori di default e le relative descrizioni),
usare il comando:

```bash
npx create-favicons init
```

## Uso remoto

I comandi possono essere eseguiti anche senza installare prima il pacchetto:

```
npx --package=@massimo-cassandro/minimo create-favicons init
npx --package=@massimo-cassandro/minimo create-favicons [--dir=...]
```

## Sfondo e margini

`apple-touch-icon.png` e `icon-mask.png` non devono avere trasparenze e richiedono un margine attorno al logo. Di default l'immagine sorgente viene usata così com'è, quindi deve essere già completa di sfondo e margini. In alternativa, si possono aggiungere con due parametri:

- `icon_background` (default: `false`): colore di sfondo, es. `'#ffffff'`
- `icon_padding` (default: `false`): se `true` aggiunge il margine, con il logo a 140px su 180 per l'icona Apple e a 409px su 512 (la *safe zone*) per quella maskable

Nell'icona maskable il sistema può ritagliare tutto ciò che è fuori dal cerchio centrale di 409px su 512 (80% del lato): se il margine del sorgente è inferiore, il logo può risultare tagliato.

L'icona maskable viene richiamata solo dal file `manifest.webmanifest` (con `"purpose": "maskable"`) e non richiede un tag `link` nello snippet HTML: la usa soprattutto Android, quando il sito viene aggiunto alla schermata Home o installato come app. È utile anche quando la sorgente è già completa di sfondo e margini: in questo caso `icon_background` e `icon_padding` possono restare a `false`, ma è la dichiarazione nel manifest a indicare al sistema che l'immagine può essere ritagliata fino ai bordi.

Per verificare che il soggetto non venga tagliato, si può provare `icon-mask.png` su [maskable.app](https://maskable.app/), che mostra l'anteprima dell'icona con le diverse forme di ritaglio.

Le icone PNG sono sempre quadrate: se la sorgente non lo è, viene centrata senza deformarla.

## Snippet EJS e manifest

Con `snippet_language: 'ejs'` i percorsi delle immagini nello snippet sono risolti da webpack tramite `require`. Per il manifest ci sono due modalità, scelte con il parametro `webmanifest_ejs_require`:

- `false` (default): viene generato il template `manifest.webmanifest.ejs`, da elaborare con un `HtmlWebpackPlugin` dedicato. Nello snippet il percorso è fisso (`./manifest.webmanifest`) e quindi va corretto a mano nelle pagine in sottodirectory
- `true`: viene generato il file `manifest.webmanifest`, richiamato nello snippet con `require`, con il percorso corretto in ogni pagina

Con `true`, nel config webpack:

- va tolto l'`HtmlWebpackPlugin` che genera `manifest.webmanifest`
- la regola delle favicon deve comprendere l'estensione `webmanifest` e lasciare invariati i nomi dei file, perché il manifest cita le icone con il nome originale, nella sua stessa directory:

```javascript
{
  test: /\.(?:ico|png|svg|webmanifest)$/i,
  type: 'asset/resource',
  include: /favicons\/output/,
  generator: {
    filename: '[name][ext]?_=[contenthash]'
  }
}
```

Se si passa da una modalità all'altra, il manifest generato in precedenza va eliminato a mano dalla directory di output.

## Esecuzione

Lo script produce le varie immagini png e svg, il file `manifest.webmanifest` e uno snippet HTML (o nel linguaggio indicato nel parametro `snippet_language`).
La favicon SVG viene ottimizzata con [SVGO](https://github.com/svg/svgo), conservando le eventuali regole `@media (prefers-color-scheme: dark)`; i PNG vengono compressi con Sharp (parametro `png_parameters`).

Tutti i file vengono salvati nella directory indicata in `output_dir` (default: directory corrente).

Facoltativamente, il file dello snippet può essere salvato in una directory diversa (`snippet_path`) oppure si può scegliere di non crearlo,
impostando il valore `snippet_name` a `null`.

Nel file di configurazione si può impostare anche il parametro `webmanifest_extra`, che permette di aggiungere ulteriori voci al file *manifest*.
Per maggiori informazioni: <https://developer.mozilla.org/en-US/docs/Web/Manifest>

File generati:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32"> <!-- 32×32 + 16×16 -->
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"> <!-- 180×180 -->
<link rel="manifest" href="/manifest.webmanifest">
```

```javascript
// manifest.webmanifest
{ 
  "icons": [ 
    { "src": "./icon-192.png", "type": "image/png", "sizes": "192x192" },
    { "src": "./icon-mask.png", "type": "image/png", "sizes": "512x512", "purpose": "maskable" },
    { "src": "./icon-512.png", "type": "image/png", "sizes": "512x512" }
  ]
}
```

Vedi anche i file della demo

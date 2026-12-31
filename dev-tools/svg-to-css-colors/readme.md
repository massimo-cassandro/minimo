# svg-to-css-colors

Estrae un set di custom properties CSS dall'SVG generato da [Scale](https://hihayk.github.io/scale/).

> Per creare nuove scale è preferibile [Color & Font Set Builder](https://massimo-cassandro.github.io/minimo/tools/color-font-set-builder/), che genera i colori ed esporta direttamente CSS, design token e SVG. Questo script resta utile per convertire SVG già esistenti.

## Uso

```bash
npx svg-to-css-colors [--neutral=file.svg] [--primary=file.svg] [--secondary=file.svg] [-o colors.css]
```

Opzioni, tutte facoltative:

- `--neutral`: SVG della scala `neutral` (default: `neutral.svg`)
- `--primary`: SVG della scala `primary` (default: `primary.svg`)
- `--secondary`: SVG della scala `secondary` (default: `secondary.svg`)
- `--output`, `-o`: file CSS da creare (default: `colors.css`); se esiste già, viene sovrascritto

I percorsi sono relativi alla cartella corrente. Le scale il cui file non esiste vengono ignorate, ma ne serve almeno una.

## Nomi delle custom properties

Ogni file SVG contiene una sola scala, con un elemento `rect` o `path` per colore. I nomi sono del tipo `--{scala}-{indicatore}` e dipendono da dimensione e posizione degli elementi:

- l'elemento più grande è il colore principale, con indicatore `100`
- verso sinistra l'indicatore aumenta di 50 per ogni colore (`150`, `200`, …)
- verso destra diminuisce di 10 (`090`, `080`, …), per un massimo di 9 colori

Gli indicatori hanno sempre almeno tre cifre. Se più elementi hanno la dimensione massima, il colore principale non è determinabile e lo script termina con un errore.

Esempio di risultato:

```css
:root {
    --primary-150: #111111;
    --primary-100: #777777;
    --primary-090: #eeeeee;
}
```

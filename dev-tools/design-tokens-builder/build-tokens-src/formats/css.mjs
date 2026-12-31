/*
  build-tokens-src/formats/css.mjs
  Registra il format 'css/variables-sorted'.
  Genera un blocco :root { ... } con le custom properties ordinate (vedi comparePropNames).
  I token tipografici vengono scomposti in più proprietà CSS:
    - una shorthand `font` (quando sono presenti sia fontSize sia fontFamily)
    - proprietà singole per letterSpacing, textTransform, textDecoration
*/

import { readFileSync } from 'node:fs';
import StyleDictionary from 'style-dictionary';
import { getCommentedProps, mergeCustomProps, parseCustomProps } from '../merge-css.mjs';
import { commentAnchorsDefault } from '../../comment-anchors-default.mjs';
import { getCssPropRank } from '../props-sort-order.mjs';

const BASE_FONT_SIZE = 16;

// Converte un valore px in rem. Restituisce la stringa originale per i valori non px.
const toRem = (val) => {
  if (val === undefined || val === null) return '0';
  const str = String(val).trim();
  const num = parseFloat(str);
  if (isNaN(num) || num === 0) return num === 0 ? '0' : str;
  if (str.endsWith('px')) return `${num / BASE_FONT_SIZE}rem`;
  return str;
};

// Sostituisce i riferimenti {a.b.c} con var(--token-name) usando la mappa tokenByPath.
const makeResolveRefs = (tokenByPath) => (str) =>
  String(str).replace(/\{([^}]+)\}/g, (_, p) => {
    const ref = tokenByPath[p];
    return ref ? `var(--${ref.name})` : `{${p}}`;
  });

// ── Builder dei tipi complessi ───────────────────────────────────────────────

const buildShadow = (original, resolveRefs) => {
  const shadows = Array.isArray(original) ? original : [original];
  return shadows.map((s) => {
    const offsetX = toRem(s.offsetX ?? s.x);
    const offsetY = toRem(s.offsetY ?? s.y);
    const blur    = toRem(s.blur);
    const spread  = toRem(s.spread);
    const color   = resolveRefs(s.color ?? 'transparent');
    const inset   = s.inset ? 'inset ' : '';
    return `${inset}${offsetX} ${offsetY} ${blur} ${spread} ${color}`;
  }).join(', ');
};

const buildGradient = (original, resolveRefs) => {
  const { type = 'linear', angle = 90, stops = [] } = original;
  const stopsList = stops.map((s) => {
    let color = resolveRefs(s.color ?? 'transparent');
    if (s.alpha !== undefined) {
      color = `color-mix(in srgb, ${color} ${s.alpha * 100}%, transparent)`;
    }
    const position = s.position !== undefined ? ` ${s.position * 100}%` : '';
    return `${color}${position}`;
  }).join(', ');

  if (type === 'radial') return `radial-gradient(circle, ${stopsList})`;
  if (type === 'conic')  return `conic-gradient(from ${angle}deg, ${stopsList})`;
  return `linear-gradient(${angle}deg, ${stopsList})`;
};

const buildBorderLike = (original, resolveRefs) => {
  const parts = [resolveRefs(String(original.width ?? '1px'))];
  if (original.style !== undefined && original.style !== null && original.style !== '') {
    parts.push(resolveRefs(String(original.style)));
  }
  parts.push(resolveRefs(String(original.color ?? 'transparent')));
  return parts.join(' ');
};

const buildTransition = (original, resolveRefs) => [
  resolveRefs(String(original.duration       ?? '0s')),
  resolveRefs(String(original.timingFunction ?? 'ease')),
  resolveRefs(String(original.delay          ?? '0s')),
  resolveRefs(String(original.property       ?? 'all')),
].join(' ');

const buildAnimation = (original, resolveRefs) => [
  resolveRefs(String(original.duration       ?? '0s')),
  resolveRefs(String(original.timingFunction ?? 'ease')),
  resolveRefs(String(original.delay          ?? '0s')),
  resolveRefs(String(original.iterationCount ?? '1')),
  resolveRefs(String(original.direction      ?? 'normal')),
  resolveRefs(String(original.fillMode       ?? 'none')),
  resolveRefs(String(original.playState      ?? 'running')),
  resolveRefs(String(original.name           ?? 'none')),
].join(' ');

/*
  Costruisce le custom properties CSS per un token tipografico.
  Produce una shorthand `font` quando sono presenti sia fontSize sia fontFamily,
  più proprietà separate per letterSpacing, textTransform e textDecoration.
*/
const buildTypography = (tokenName, original, resolveRefs) => {
  const {
    fontStyle, fontVariant, fontWeight, fontStretch,
    fontSize, lineHeight, fontFamily,
    letterSpacing, textTransform, textDecoration,
  } = original;

  const lines = [];

  if (fontSize && fontFamily) {
    const parts = [];
    if (fontStyle)   parts.push(resolveRefs(String(fontStyle)));
    if (fontVariant) parts.push(resolveRefs(String(fontVariant)));
    if (fontWeight)  parts.push(resolveRefs(String(fontWeight)));
    if (fontStretch) parts.push(resolveRefs(String(fontStretch)));

    const sizeSlash = lineHeight
      ? `${resolveRefs(String(fontSize))}/${resolveRefs(String(lineHeight))}`
      : resolveRefs(String(fontSize));

    parts.push(sizeSlash);
    parts.push(resolveRefs(String(fontFamily)));
    lines.push(`  --${tokenName}-font: ${parts.join(' ')};`);
  }

  const EXTRA_PROPS = {
    letterSpacing:  ['letter-spacing',  letterSpacing],
    textTransform:  ['text-transform',  textTransform],
    textDecoration: ['text-decoration', textDecoration],
    // Fallback: espone size/family singolarmente se non è stato possibile costruire la shorthand
    ...(!fontSize   ? { fontSize:   ['font-size',   original.fontSize]   } : {}),
    ...(!fontFamily ? { fontFamily: ['font-family', original.fontFamily] } : {}),
  };

  for (const [, [cssProp, val]] of Object.entries(EXTRA_PROPS)) {
    if (val !== undefined) {
      lines.push(`  --${tokenName}-${cssProp}: ${resolveRefs(String(val))};`);
    }
  }

  return lines.join('\n');
};

/*
  Costruisce un commento CSS finale (stile slash-asterisco) dal $description di un token, da
  accodare alla fine della sua dichiarazione di custom prop generata (sulla stessa riga).
  I a capo vengono compattati (le dichiarazioni sono lette una riga alla volta, vedi
  parseCustomProps in ../merge-css.mjs) e la sequenza di chiusura del commento viene sottoposta a escape perché il commento
  non possa essere chiuso prematuramente dal proprio contenuto.
*/
const buildDescriptionComment = (description) => {
  if (!description) return '';
  const flat = String(description).replace(/\s*\n\s*/g, ' ').trim().replace(/\*\//g, '* /');
  return flat ? ` /* ${flat} */` : '';
};

// Costruisce il commento di titolo di un customPropsGroups, ad es.:
//   /* ****** LAYOUT ****** */
// Gli asterischi riempiono una larghezza totale fissa così che i titoli siano allineati a prescindere dalla lunghezza del nome.
const DECORATOR_LENGHT = 6;
const buildGroupTitle = (name) => {
  return `  /** ${'*'.repeat(DECORATOR_LENGHT)} ${name} ${'*'.repeat(DECORATOR_LENGHT)} **/`;
};

/*
  Commento anchor anteposto a ogni blocco di proprietà, ad es. `/* =>> form *\/`, per
  navigare il file generato con l'estensione VSCode "Comment Anchors" (`symbol` è il tag
  configurato nell'estensione, vedi l'opzione `anchorsTag`).
*/
const buildAnchorComment = (symbol, label) => `  /* ${symbol} ${label} */`;

/**
 * Indica se il nome di una custom property inizia con un prefisso, confrontato per segmenti
 * interi (separatore: trattino): `line-height` corrisponde a `line-height` e `line-height-xs`,
 * non a `line-heights`.
 * @param {string} name - Nome della proprietà, senza `--` iniziale
 * @param {string} prefix - Prefisso di uno o più segmenti
 * @returns {boolean}
 */
const matchesPrefix = (name, prefix) => name === prefix || name.startsWith(`${prefix}-`);

/**
 * Restituisce l'etichetta del blocco a cui appartiene una custom property: il valore della
 * prima voce di anchorsMap corrispondente (stringa: prefisso del nome per segmenti interi,
 * es. `inner-nav` per `inner-nav-*`; RegExp: verificata sul nome completo), altrimenti
 * l'etichetta `tokenGroupLabel` del file sorgente (vedi sotto), altrimenti il primo segmento del nome.
 * @param {string} name - Nome della proprietà, senza `--` iniziale
 * @param {Array<[string|RegExp, string]>} [anchorsMap] - Mappatura normalizzata (default: [])
 * @returns {string}
 */
export const getBlockLabel = (name, anchorsMap = []) => {
  for (const [key, label] of anchorsMap) {
    if (key instanceof RegExp) {
      key.lastIndex = 0; // le RegExp con flag g/y conservano lo stato tra una chiamata e l'altra
      if (key.test(name)) return label;
    } else if (matchesPrefix(name, key)) {
      return label;
    }
  }
  return fileGroupLabelByProp.get(name) ?? name.split('-')[0];
};

/*
  tokenGroupLabel: etichetta di default del blocco per tutte le proprietà generate da un
  file sorgente, dichiarata nel file stesso con un commento `/* tokenGroupLabel: etichetta *\/`
  (o `// tokenGroupLabel: etichetta`), di norma alla prima riga. Utile per i componenti,
  che così portano con sé la propria etichetta senza dover aggiornare anchorsMap in ogni
  progetto. anchorsMap prevale sempre; le proprietà senza file sorgente (ad es. quelle
  presenti solo nel CSS preesistente, vedi mergeCustomProps) usano il primo segmento del nome.
*/
const TOKEN_GROUP_LABEL_RE = /(?:\/\*|\/\/)\s*tokenGroupLabel\s*:\s*(.+?)\s*(?:\*\/|$)/m;
const fileGroupLabelCache = new Map(); // percorso file → etichetta (null se assente)
const fileGroupLabelByProp = new Map(); // nome proprietà → etichetta del file sorgente

const getFileGroupLabel = (filePath) => {
  if (!filePath) return null;
  if (!fileGroupLabelCache.has(filePath)) {
    let label = null;
    try {
      label = readFileSync(filePath, 'utf8').match(TOKEN_GROUP_LABEL_RE)?.[1] || null;
    } catch {
      // file non leggibile (ad es. sorgente virtuale): nessuna etichetta
    }
    fileGroupLabelCache.set(filePath, label);
  }
  return fileGroupLabelCache.get(filePath);
};

// ── Registrazione del format ─────────────────────────────────────────────────

// Contatore esportato — letto da build-tokens.mjs per la riga finale del log
export let customPropsCount = 0;

/*
  Live binding esportato che contiene la mappa nome → coda della dichiarazione calcolata per ultima
  da computeFinalProps() (vedi sotto), cioè il risultato strutturato della
  chiamata più recente al format 'css/variables-sorted'. Letto da
  build-tokens-src/build-source-modes.mjs subito dopo ogni chiamata per modalità a
  sd.formatPlatform('css') (sincrono, stesso schema di
  customPropsCount) — serve a build-tokens-src/light-dark.mjs per riconciliare
  le proprietà light/dark condivise in chiamate light-dark(), lavorando sulle
  props strutturate invece che sul testo CSS già reso.
*/
export let lastFinalProps = {};

/*
  Live binding esportato, compagno di lastFinalProps: mappa nome → `$type` del token
  che ha generato la proprietà, per l'ultima chiamata al format 'css/variables-sorted'.
  Le proprietà senza token di origine (ad es. quelle conservate da mergeCustomProps)
  non compaiono nella mappa. Serve a build-tokens-src/light-dark.mjs per unire in
  light-dark() solo le proprietà di tipo colore.
*/
export let lastPropTypes = {};

/*
  Scale ordinate in modo logico anziché alfabetico: quando due nomi di proprietà
  differiscono per un segmento (separato da trattini) presente in una di queste scale,
  vale la posizione nella scala (ad es. `font-size-xs` prima di `font-size-sm`,
  `font-weight-light` prima di `font-weight-regular`).
*/
const SCALE_SEQUENCES = [
  // taglie
  ['3xs', 'xxxs', '2xs', 'xxs', 'xs', 'sm', 'base', 'md', 'lg', 'xl',
    'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'],
  // pesi
  ['thin', 'xlight', 'light', 'regular', 'medium', 'semibold', 'bold', 'xbold', 'black'],
];

// segmento → posizione complessiva (le scale sono disposte una di seguito all'altra)
const SCALE_RANK = new Map(SCALE_SEQUENCES.flat().map((segment, idx) => [segment, idx]));

/**
 * Confronta due nomi di custom property (senza `--` iniziale) per l'ordinamento dell'output.
 * Il confronto avviene segmento per segmento (separatore: trattino), al primo segmento diverso:
 *   1. se entrambi appartengono a una scala di taglia o di peso (vedi SCALE_SEQUENCES)
 *      vale la posizione nella scala; se vi appartiene uno solo, questo precede l'altro;
 *   2. se il segmento diverso non è il primo e fa parte del nome di una proprietà CSS
 *      (o di un'abbreviazione, vedi props-sort-order.mjs), vale l'ordine delle proprietà di
 *      stylelint-config-recess-order (es. `mpopup-width`, `mpopup-min-width`,
 *      `mpopup-max-width`, `mpopup-height`); se lo è in uno solo dei due nomi, questo
 *      precede l'altro (come le dichiarazioni precedono le regole annidate). Disattivato
 *      con l'opzione `propsAlphabeticalOrder: true`. Il primo segmento è escluso perché
 *      i prefissi diversi vanno in blocchi diversi, ordinati per etichetta (vedi buildCssBlock);
 *   3. altrimenti l'ordine è alfabetico (con i numeri confrontati per valore).
 * @param {string} a - Primo nome
 * @param {string} b - Secondo nome
 * @returns {number} valore negativo, zero o positivo, come per Array.prototype.sort()
 */
export const comparePropNames = (a, b) => {
  const segmentsA = a.split('-');
  const segmentsB = b.split('-');
  const length = Math.min(segmentsA.length, segmentsB.length);

  for (let i = 0; i < length; i++) {
    const segA = segmentsA[i];
    const segB = segmentsB[i];
    if (segA === segB) continue;

    const rankA = SCALE_RANK.get(segA.toLowerCase());
    const rankB = SCALE_RANK.get(segB.toLowerCase());
    if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
    if (rankA !== undefined) return -1;
    if (rankB !== undefined) return 1;

    if (i > 0) {
      const propRankA = getCssPropRank(segmentsA, i);
      const propRankB = getCssPropRank(segmentsB, i);
      if (propRankA !== undefined && propRankB !== undefined) {
        if (propRankA !== propRankB) return propRankA - propRankB;
      } else if (propRankA !== undefined) {
        return -1;
      } else if (propRankB !== undefined) {
        return 1;
      }
    }

    const result = segA.localeCompare(segB, 'en', { numeric: true, sensitivity: 'base' });
    if (result !== 0) return result;
  }

  // un nome è il prefisso dell'altro: prima il più corto
  return segmentsA.length - segmentsB.length
    || a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
};

/**
 * Calcola la mappa finale `nome -> coda della dichiarazione` per un dizionario di token:
 * risolve il valore CSS di ogni token (inclusi i builder dei tipi complessi qui sopra),
 * poi vi unisce le eventuali custom properties preesistenti tramite mergeCustomProps()
 * (vedi ../merge-css.mjs e l'opzione di config `mergeCustomProps`).
 * @param {object} dictionary  dizionario dei token risolto di Style Dictionary (argomento `dictionary` di format())
 * @param {object} options     argomento `options` di format() — qui vengono lette solo `outputReferences` e `mode`
 * @returns {{finalProps: Record<string,string>, propTypes: Record<string,string>}}
 *   finalProps: nome → coda della dichiarazione (valore + `;` finale + eventuale commento finale);
 *   propTypes: nome → `$type` del token di origine (solo per le proprietà generate da un token tipizzato)
 */
export const computeFinalProps = (dictionary, options) => {
  const tokenByPath = {};
  for (const token of dictionary.allTokens) {
    tokenByPath[token.path.join('.')] = token;
  }

  const resolveRefs = makeResolveRefs(tokenByPath);

  /*
    I token caricati tramite `include` (sourceModes: token della modalità base resi
    disponibili alle altre modalità) restano in tokenByPath, quindi i riferimenti a essi
    si risolvono in var(--name), ma non vengono dichiarati nel blocco di questa modalità.
    nome della proprietà → file sorgente del token, usato da mergeCustomProps quando il
    merge è limitato ad alcuni file sorgente (un token può generare più
    proprietà, ad es. la tipografia)
  */
  const sourceFileMap = {};
  // nome della proprietà → $type del token di origine (vedi lastPropTypes)
  const propTypes = {};
  const trackSource = (token, tokenLines) => {
    const type = token.$type ?? token.type;
    const groupLabel = getFileGroupLabel(token.filePath);
    for (const name of Object.keys(parseCustomProps(tokenLines.join('\n')))) {
      sourceFileMap[name] = token.filePath;
      if (type) propTypes[name] = type;
      if (groupLabel) fileGroupLabelByProp.set(name, groupLabel);
    }
    return tokenLines;
  };

  const lines = dictionary.allTokens
    .filter((token) => token.isSource !== false)
    .sort((a, b) => comparePropNames(a.name, b.name))
    .flatMap((token) => {
      const type = token.$type ?? token.type;
      const orig = token.original?.$value ?? token.original?.value;
      const description = token.$description ?? token.description ?? token.comment;
      const commentSuffix = buildDescriptionComment(description);

      if (type === 'typography') {
        const typographyLines = buildTypography(token.name, orig ?? {}, resolveRefs)
          .split('\n')
          .map((line) => `${line}${commentSuffix}`)
          .join('\n');
        return trackSource(token, [typographyLines]);
      }

      let value;

      if (type === 'shadow' && options.outputReferences) {
        value = (typeof orig === 'string' && orig.startsWith('{'))
          ? resolveRefs(orig) : buildShadow(orig, resolveRefs);

      } else if (type === 'gradient' && options.outputReferences) {
        value = (typeof orig === 'string' && orig.startsWith('{'))
          ? resolveRefs(orig) : buildGradient(orig, resolveRefs);

      } else if ((type === 'border' || type === 'outline') && options.outputReferences) {
        value = (typeof orig === 'string' && orig.startsWith('{'))
          ? resolveRefs(orig) : buildBorderLike(orig, resolveRefs);

      } else if (type === 'transition' && options.outputReferences) {
        value = (typeof orig === 'string' && orig.startsWith('{'))
          ? resolveRefs(orig) : buildTransition(orig, resolveRefs);

      } else if (type === 'animation' && options.outputReferences) {
        value = (typeof orig === 'string' && orig.startsWith('{'))
          ? resolveRefs(orig) : buildAnimation(orig, resolveRefs);

      } else if (options.outputReferences && typeof orig === 'string' && orig.includes('{')) {
        /*
          Copre sia i semplici alias sia le funzioni CSS che contengono {riferimenti}
          ad es. color-mix(in srgb, {btn.secondary.background.color} 60%, #000)
          I {riferimenti} vengono sostituiti con var(--name); le operazioni aritmetiche ottengono calc().
        */
        const resolved = resolveRefs(orig);
        /*
          Rimuove var(...) e le chiamate a funzioni CSS (caratteri di parola + trattini seguiti da '(')
          prima di cercare gli operatori aritmetici, così che i trattini in nomi come
          "color-mix" o "linear-gradient" non attivino un calc() spurio.
        */
        const stripped = resolved
          .replace(/var\([^)]+\)/g, '0')
          .replace(/[\w-]+\(/g, '(');
        const isCalcNeeded = /[+\-*/]/.test(stripped);
        value = isCalcNeeded ? `calc(${resolved})` : resolved;

      } else {
        value = String(token.$value ?? token.value);
      }

      /*
        I valori su più righe (ad es. gli easing linear() di Open Props) vengono compattati
        su una sola riga: le dichiarazioni sono lette una riga alla volta (vedi
        parseCustomProps in ../merge-css.mjs), quindi un valore su più righe
        verrebbe troncato alla prima riga.
      */
      value = String(value)
        .replace(/\s*\n\s*/g, ' ')
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')');

      return trackSource(token, [`  --${token.name}: ${value};${commentSuffix}`]);
    });

  /*
    Costruisce una mappa nome → coda della dichiarazione dalle dichiarazioni generate
    qui sopra, poi la unisce alle eventuali custom properties preesistenti caricate tramite
    loadExistingCustomProps() / loadExistingCustomPropsScoped() (vedi
    ../merge-css.mjs). I valori preesistenti (inclusi i commenti finali)
    hanno priorità quando esistono entrambi; le proprietà presenti solo nel preesistente vengono mantenute.
    options.mode (solo build sourceModes, vedi ../build-source-modes.mjs)
    limita il merge a quella modalità, così che proprietà con lo stesso nome ma valori
    diversi tra le modalità non vengano mai confuse.
  */
  const generatedProps = parseCustomProps(lines.join('\n'));
  return {
    finalProps: mergeCustomProps(generatedProps, options.mode ?? null, sourceFileMap),
    propTypes,
  };
};

/**
 * Costruisce il testo finale del blocco CSS (`<selector> { ... }`) a partire da una mappa
 * nome → coda della dichiarazione già calcolata (vedi computeFinalProps() qui sopra):
 * ordina le proprietà (vedi comparePropNames), estrae i customPropsGroups, antepone una
 * dichiarazione `color-scheme` opzionale e, se richiesto, racchiude il risultato in
 * `@layer <addLayer> { ... }`.
 *
 * Estratta come funzione a sé (invece che inline nella chiamata a format()
 * più sotto) così che build-tokens-src/light-dark.mjs possa rieseguirla su una mappa
 * di props modificata — ad es. dopo aver spostato le proprietà condivise da `light` e `dark` in
 * un'unica dichiarazione `light-dark()` — e ottenere un blocco correttamente ordinato e
 * raggruppato, invece di accodare testo grezzo a posteriori.
 * @param {object} opts
 * @param {string|null} [opts.addLayer] racchiude il blocco in `@layer <addLayer> { ... }` (default: null — nessun layer)
 * @param {Array<[string|RegExp, string]>} [opts.anchorsMap] etichette dei commenti anchor dei blocchi, vedi getBlockLabel() (default: [])
 * @param {string|null} [opts.anchorsSectionTag] tag di sezione che racchiude i gruppi di customPropsGroups (`SECTION nome` … `!SECTION`); null o stringa vuota = gruppi introdotti da un titolo (default: 'SECTION')
 * @param {string|null} [opts.anchorsTag] tag dei commenti anchor; null o stringa vuota = nessun commento (default: '=>>')
 * @param {string} [opts.anchorSuffix] testo accodato all'etichetta di ogni commento anchor, ad es. ' (dark)' (default: '')
 * @param {string} [opts.colorScheme] valore opzionale per una dichiarazione `color-scheme: <valore>;` anteposta al blocco
 * @param {{name:string,text:string}[]} [opts.commentedProps] proprietà commentate da conservare, vedi getCommentedProps() in ../merge-css.mjs: ognuna è collocata subito prima della proprietà attiva con lo stesso nome o, se manca, nella posizione che le spetterebbe (default: [])
 * @param {{name:string,prefixes:string[]}[]} [opts.customPropsGroups] gruppi nominati di prefissi di nome, spostati in cima al blocco nell'ordine dell'elenco (default: [])
 * @param {Record<string,string>} opts.finalProps  nome → coda della dichiarazione, come restituito da computeFinalProps()
 * @param {string} [opts.selector] selettore CSS che racchiude il blocco (default: ':root')
 * @returns {string}
 * @example
 * buildCssBlock({
 *   finalProps: { 'accent-color': '#123;' },
 *   selector: ':root', // default: ':root'
 *   colorScheme: 'light dark', // default: undefined — nessuna riga color-scheme
 *   commentedProps: [], // default: []
 *   customPropsGroups: [], // default: []
 *   anchorsMap: [], // default: []
 *   anchorsTag: '=>>', // default: '=>>'
 *   anchorsSectionTag: 'SECTION', // default: 'SECTION'
 *   anchorSuffix: '', // default: ''
 *   addLayer: null, // default: null
 * });
 */
export const buildCssBlock = ({
  finalProps,
  selector = ':root',
  colorScheme,
  commentedProps = [],
  customPropsGroups = [],
  anchorsMap = [],
  anchorsTag = commentAnchorsDefault.anchorsTag,
  anchorsSectionTag = commentAnchorsDefault.anchorsSectionTag,
  anchorSuffix = '',
  addLayer = null,
}) => {
  /*
    L'output finale è sempre ordinato in modo crescente per nome della proprietà
    (vedi comparePropNames: alfabetico, con le scale di taglia e di peso e le proprietà CSS
    in ordine logico),
    a prescindere dal merge — questo mantiene in ordine anche le proprietà
    presenti solo nel preesistente (da merge-css.mjs) invece di accodarle alla fine.
  */
  /*
    Ogni proprietà appartiene a un blocco, identificato dalla sua etichetta (vedi
    getBlockLabel(): il primo segmento del nome o il valore di anchorsMap). I blocchi sono
    in ordine alfabetico di etichetta (così le proprietà con prefissi diversi mappati sulla
    stessa etichetta restano contigue); all'interno di un blocco, ordine crescente per nome
    (vedi comparePropNames),
    a prescindere dal merge — questo mantiene in ordine anche le proprietà presenti solo
    nel preesistente (da merge-css.mjs) invece di accodarle alla fine.
  */
  // Le proprietà commentate vanno per prime: l'ordinamento è stabile, quindi a parità di
  // nome restano prima di quella attiva e nell'ordine originale.
  const sortedProps = [
    ...commentedProps.map(({ name, text }) => ({ name, line: `  ${text}` })),
    ...Object.entries(finalProps).map(([name, tail]) => ({ name, line: `  --${name}: ${tail}` })),
  ]
    .map((entry) => ({ ...entry, label: getBlockLabel(entry.name, anchorsMap) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true, sensitivity: 'base' })
      || comparePropNames(a.name, b.name));

  /*
    customPropsGroups: le proprietà il cui nome inizia con uno dei prefissi di un gruppo
    (per segmenti interi, vedi matchesPrefix()) vengono estratte, etichettate con il
    nome di quel gruppo e collocate, nell'ordine dell'elenco dei gruppi, all'inizio del
    file di output. Una proprietà corrisponde al primo gruppo (in ordine di elenco) i cui
    prefissi la includono. All'interno di ogni gruppo i blocchi mantengono l'ordine
    alfabetico visto sopra.
  */
  const groupedProps = customPropsGroups.map(() => []);
  const restProps = [];
  for (const entry of sortedProps) {
    const groupIndex = customPropsGroups.findIndex(
      (g) => g.prefixes?.some((prefix) => matchesPrefix(entry.name, prefix))
    );
    if (groupIndex !== -1) {
      groupedProps[groupIndex].push(entry);
    } else {
      restProps.push(entry);
    }
  }

  /*
    Ogni blocco è preceduto da un commento anchor (vedi buildAnchorComment) e separato dal
    precedente da una riga vuota, per raggruppare visivamente le custom properties
    correlate e navigare il file con l'estensione VSCode "Comment Anchors".
  */
  const outLines = [];

  if (colorScheme) {
    outLines.push(`  color-scheme: ${colorScheme};`, '');
  }

  let prevLabel = null;
  const appendBlock = (props) => {
    for (const { line, label } of props) {
      if (label !== prevLabel) {
        if (prevLabel !== null) outLines.push('');
        if (anchorsTag) outLines.push(buildAnchorComment(anchorsTag, `${label}${anchorSuffix}`));
      }
      outLines.push(line);
      prevLabel = label;
    }
  };

  const hasGroups = groupedProps.some((props) => props.length);
  let isFirstBlock = true;
  groupedProps.forEach((props, i) => {
    if (!props.length) return;
    if (!isFirstBlock) outLines.push('');
    isFirstBlock = false;
    /*
      Con i commenti anchor e le sezioni attivi, il gruppo è racchiuso tra `<tag> <nome>` e
      `!<tag>` (anchorsSectionTag, default `SECTION`), i tag di sezione dell'estensione
      "Comment Anchors": nel pannello dell'estensione gli anchor dei blocchi compaiono così
      annidati sotto il nome del gruppo. Altrimenti il gruppo è introdotto da un titolo.
    */
    const groupName = customPropsGroups[i].name;
    const sectionTag = anchorsTag && anchorsSectionTag ? anchorsSectionTag : null;
    outLines.push(sectionTag ? `  /* ${sectionTag} ${groupName} */` : buildGroupTitle(groupName));
    prevLabel = null;
    appendBlock(props);
    if (sectionTag) outLines.push('', `  /* !${sectionTag} */`);
  });
  if (hasGroups && restProps.length) {
    outLines.push('', '  /* ---------------------- */', '');
  }
  prevLabel = null;
  appendBlock(restProps);

  const block = `${selector} {\n${outLines.join('\n')}\n}\n`;

  // addLayer: racchiude l'intero blocco in `@layer <name> { ... }`.
  // L'indentazione è lasciata al passaggio di fix di stylelint (eseguito subito dopo la build).
  return addLayer
    ? `@layer ${addLayer} {\n\n${block}}\n`
    : block;
};

StyleDictionary.registerFormat({
  name: 'css/variables-sorted',
  format: ({ dictionary, options }) => {
    const { finalProps, propTypes } = computeFinalProps(dictionary, options);
    lastFinalProps = finalProps;
    lastPropTypes = propTypes;
    customPropsCount = Object.keys(finalProps).length;

    return buildCssBlock({
      finalProps,
      selector: options.selector,
      colorScheme: options.colorScheme,
      commentedProps: getCommentedProps(options.mode ?? null),
      customPropsGroups: options.customPropsGroups,
      anchorsMap: options.anchorsMap,
      anchorsTag: options.anchorsTag,
      anchorsSectionTag: options.anchorsSectionTag,
      anchorSuffix: options.anchorSuffix,
      addLayer: options.addLayer,
    });
  },
});

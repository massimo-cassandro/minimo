/*
  build-tokens-src/merge-css.mjs
  Supporta l'opzione di config `mergeCustomProps`: le custom properties preesistenti
  nel file CSS di destinazione hanno priorità su quelle generate dalla build
  corrente (override/aggiunte manuali sopravvivono alle build successive).

  Utilizzo (build a `source` singolo):
    1. Chiamare loadExistingCustomProps(absDestPath) PRIMA che Style Dictionary venga eseguito,
       perché legge il file che sta per essere sovrascritto.
    2. Il format css/variables-sorted (vedi formats/css.mjs) chiama
       mergeCustomProps(generatedMap) mentre costruisce l'output, subito prima di
       serializzare il testo CSS finale.

  `mergeCustomProps` può essere anche un array di stringhe/RegExp: in tal caso
  vengono unite solo le proprietà generate il cui file sorgente di token corrisponde a una
  delle voci (vince il valore preesistente); le altre vengono sovrascritte dal
  valore generato. Le proprietà preesistenti non più generate
  (nessun token, quindi nessun file sorgente) vengono sempre mantenute. Vedi matchesSource().

  Utilizzo (build sourceModes, vedi build-source-modes.mjs):
    1. Chiamare loadExistingCustomPropsScoped(absDestPath, baseMode) PRIMA che venga eseguita
       una qualsiasi delle istanze di Style Dictionary per modalità.
    2. Il format css/variables-sorted chiama mergeCustomProps(generatedMap, mode)
       una volta per modalità. Le dichiarazioni vengono confrontate solo nell'ambito della stessa
       modalità (il blocco base `:root { ... }`, oppure il `:root { ... }` annidato
       dentro il `@media (prefers-color-scheme: <modalità>) { ... }` di quella modalità),
       così che lo stesso nome di custom property definito con valori diversi tra le
       modalità non venga mai confuso.

  Proprietà commentate: i commenti a inizio riga in cui subito dopo l'apertura c'è il nome
  di una custom property (es. `/* --font-size-sm: 1rem; *\/`) vengono conservati così come sono,
  separatamente dalle proprietà attive e a prescindere dai sorgenti indicati in
  `mergeCustomProps`. Vedi parseCommentedProps() e getCommentedProps(); vengono riscritti
  da buildCssBlock() (formats/css.mjs).
*/

import { existsSync, readFileSync } from 'node:fs';

const CUSTOM_PROP_RE = /^\s*--([\w-]+):\s*(.+)$/gm;

/*
  Stringhe (saltate, perché possono contenere i delimitatori dei commenti) oppure uno o più
  commenti consecutivi, separati solo da spazi sulla stessa riga.
*/
const STRING_OR_COMMENTS_RE = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\/(?:[ \t]*\/\*[\s\S]*?\*\/)*/g;

/**
 * Sostituisce ogni carattere dei commenti con un segnaposto, lasciando gli a capo: lunghezza,
 * posizioni e numeri di riga restano quelli del testo originale.
 * @param {string} cssText
 * @returns {string}
 */
export const maskComments = (cssText) => cssText.replace(
  STRING_OR_COMMENTS_RE,
  (match) => match.startsWith('/*') ? match.replace(/[^\n]/g, '\0') : match
);

/**
 * Estrae le custom properties commentate: i commenti a inizio riga in cui, subito dopo
 * l'apertura (spazi a parte), c'è `--nome:`. Il testo è conservato così com'è, compresi
 * gli eventuali altri commenti che seguono sulla stessa riga. Un commento su più righe
 * è conservato per intero e associato alla prima proprietà che contiene.
 * @param {string} cssText
 * @returns {{name: string, text: string}[]} in ordine di comparsa
 */
export const parseCommentedProps = (cssText) => {
  /** @type {{name: string, text: string}[]} */
  const commented = [];
  for (const match of cssText.matchAll(STRING_OR_COMMENTS_RE)) {
    const name = /^\/\*\s*--([\w-]+)\s*:/.exec(match[0])?.[1];
    if (!name) continue;
    const lineStart = cssText.lastIndexOf('\n', match.index - 1) + 1;
    // un commento che segue altro testo sulla riga appartiene alla dichiarazione che lo precede
    if (match.index > 0 && cssText.slice(lineStart, match.index).trim()) continue;
    commented.push({ name, text: match[0] });
  }
  return commented;
};

/**
 * Estrae le dichiarazioni `--name: <tail>` da un blocco di testo CSS. <tail> viene
 * catturato così com'è (valore, `;` finale e qualsiasi altra cosa sulla stessa
 * riga, ad es. un commento finale) così da attraversare un merge senza modifiche.
 * Sono supportate solo le dichiarazioni su una riga. Quelle dentro un commento sono ignorate
 * (vedi parseCommentedProps()).
 * @param {string} cssText
 * @returns {Record<string,string>} mappa nome → coda della dichiarazione, in ordine di prima comparsa
 */
export const parseCustomProps = (cssText) => {
  /** @type {Record<string,string>} */
  const map = {};
  for (const match of maskComments(cssText).matchAll(CUSTOM_PROP_RE)) {
    // la coda va letta dal testo originale, che contiene anche i commenti a fine riga
    const end = match.index + match[0].length;
    let tail = cssText.slice(end - match[2].length, end).trim();
    // Un commento su più righe viene troncato a fine riga (vengono lette solo le dichiarazioni
    // su una riga): va chiuso, altrimenti il CSS risultante non sarebbe valido
    if (tail.lastIndexOf('/*') > tail.lastIndexOf('*/')) tail += ' */';
    map[match[1]] = tail;
  }
  return map;
};

/*
  Restituisce l'indice della parentesi graffa di chiusura corrispondente alla `{` in openIndex, con un
  semplice conteggio della profondità. Le graffe dentro le stringhe non sono gestite in modo
  speciale — non ci si aspetta che compaiano nel CSS delle custom properties generato; per
  ignorare quelle dentro i commenti va passato il testo restituito da maskComments().
*/
/** @param {string} text @param {number} openIndex */
const matchBraces = (text, openIndex) => {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
};

/*
  Esegue l'escape di una stringa per l'uso letterale dentro una RegExp — necessario perché
  customPropsSelector (vedi config.mjs) può contenere caratteri speciali delle regex,
  ad es. ':where(html)'.
*/
/** @param {string} str */
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/*
  Trova ogni blocco @media (prefers-color-scheme: <modalità>) { ... } in un file di
  destinazione CSS sourceModes generato in precedenza, con offset assoluti dei caratteri in
  cssText. Usato per dividere il file in ambiti per modalità (vedi
  splitModeScopes() più sotto) e, da check-unresolved-custom-props.mjs, per
  capire a quale modalità appartiene una data dichiarazione di custom property.
  Un eventuale `@layer { ... }` che racchiude tutto (opzione addLayer) è trasparente per
  questa ricerca, dato che cerca solo il pattern `@media (prefers-color-scheme: ...)` stesso.
  @param {string} cssText
  @returns {{mode:string,start:number,end:number}[]} start/end sono gli
    indici della `{` esterna del blocco e della `}` corrispondente (inclusi)
*/
export const findMediaModeBlocks = (cssText) => {
  const MEDIA_RE = /@media\s*\(\s*prefers-color-scheme\s*:\s*([\w-]+)\s*\)\s*\{/g;
  /** @type {{mode:string,start:number,end:number}[]} */
  const mediaBlocks = [];
  const masked = maskComments(cssText);
  for (const match of masked.matchAll(MEDIA_RE)) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = matchBraces(masked, openIdx);
    if (closeIdx === -1) continue;
    mediaBlocks.push({ mode: match[1], start: openIdx, end: closeIdx });
  }
  return mediaBlocks;
};

/*
  Divide un file di destinazione CSS sourceModes generato in precedenza in ambiti
  per modalità (vedi build-source-modes.mjs per la forma del file generato):
    - l'ambito base è il blocco `<selector> { ... }` di primo livello, cioè
      quello NON annidato dentro una regola `@media (prefers-color-scheme: ...)`
    - ogni altro ambito è il blocco `<selector> { ... }` annidato dentro la propria
      regola `@media (prefers-color-scheme: <modalità>) { ... }`
  @param {string} cssText
  @param {string} [selector] il customPropsSelector con cui è stato generato il file
    (default: ':root' — vedi config.mjs)
  @returns {Record<string,string>} modalità → testo del corpo CSS (la modalità base ha chiave '__base__')
*/
const splitModeScopes = (cssText, selector = ':root') => {
  /** @type {Record<string,string>} */
  const scopes = {};
  const selectorRe = new RegExp(`${escapeRegExp(selector)}\\s*\\{`);

  // 1. Ogni blocco @media (prefers-color-scheme: <modalità>) { ... } e il corpo
  // <selector> { ... } annidato dentro ciascuno.
  const masked = maskComments(cssText);
  const mediaBlocks = findMediaModeBlocks(cssText);
  for (const { mode, start, end } of mediaBlocks) {
    const body = cssText.slice(start + 1, end);
    const maskedBody = masked.slice(start + 1, end);
    const rootMatch = selectorRe.exec(maskedBody);
    if (rootMatch) {
      const rootOpen = rootMatch.index + rootMatch[0].length - 1;
      const rootClose = matchBraces(maskedBody, rootOpen);
      if (rootClose !== -1) {
        scopes[mode] = body.slice(rootOpen + 1, rootClose);
      }
    }
  }

  // 2. Il blocco base <selector> { ... }: il primo non annidato dentro
  // nessuno dei blocchi media trovati qui sopra.
  const ROOT_RE = new RegExp(`${escapeRegExp(selector)}\\s*\\{`, 'g');
  for (const match of masked.matchAll(ROOT_RE)) {
    const openIdx = match.index + match[0].length - 1;
    const insideMedia = mediaBlocks.some((b) => openIdx > b.start && openIdx < b.end);
    if (insideMedia) continue;
    const closeIdx = matchBraces(masked, openIdx);
    if (closeIdx === -1) continue;
    scopes.__base__ = cssText.slice(openIdx + 1, closeIdx);
    break;
  }

  return scopes;
};

/*
  `true` = unisce ogni sorgente; un array = unisce solo le proprietà generate
  dai file sorgente di token che corrispondono a una delle sue voci. Impostato
  dalle funzioni loadExistingCustomProps*().
*/
/** @type {true|(string|RegExp)[]} */
let mergeSources = true;

/**
 * Indica se un file sorgente di token corrisponde a una delle voci dell'array
 * `mergeCustomProps`: una stringa corrisponde se è contenuta nel percorso del file
 * (separatori di percorso normalizzati in `/`), una RegExp se il test è positivo.
 * @param {(string|RegExp)[]} sources
 * @param {string|undefined} filePath percorso del file sorgente del token
 * @returns {boolean}
 */
const matchesSource = (sources, filePath) => {
  if (!filePath) return false;
  const normalized = filePath.replace(/\\/g, '/');
  return sources.some((entry) => {
    if (entry instanceof RegExp) {
      entry.lastIndex = 0;
      return entry.test(normalized);
    }
    return normalized.includes(entry.replace(/\\/g, '/'));
  });
};

// null = merge disattivato, oppure file di destinazione non ancora trovato (prima build)
/** @type {Record<string,string>|null} */
let existingCustomProps = null;

// Equivalente per modalità di existingCustomProps, popolato da
// loadExistingCustomPropsScoped() per una build sourceModes.
/** @type {Record<string, Record<string,string>>|null} */
let scopedExistingCustomProps = null;

// Proprietà commentate del file di destinazione (vedi parseCommentedProps()), popolate
// insieme alle due mappe qui sopra: elenco unico e, per una build sourceModes, per modalità.
/** @type {{name: string, text: string}[]} */
let existingCommentedProps = [];
/** @type {Record<string, {name: string, text: string}[]>} */
let scopedExistingCommentedProps = {};

/**
 * Proprietà commentate preesistenti, da riscrivere nel file generato.
 * @param {string|null} [mode] modalità (build sourceModes); null = build a sorgente singola (default: null)
 * @returns {{name: string, text: string}[]} elenco vuoto se il merge è disattivato
 */
export const getCommentedProps = (mode = null) =>
  (mode !== null ? scopedExistingCommentedProps[mode] : existingCommentedProps) ?? [];

/**
 * Legge il file CSS di destinazione (se esiste) e memorizza una mappa nome → valore
 * delle sue custom properties attuali per il merge successivo.
 * @param {string} absDestPath percorso assoluto del file CSS da leggere
 * @param {true|(string|RegExp)[]} [sources] `true` unisce ogni sorgente, un
 *   array solo i file sorgente dei token corrispondenti a una delle sue voci (default: true)
 * @returns {Record<string,string>|null}
 */
export const loadExistingCustomProps = (absDestPath, sources = true) => {
  mergeSources = sources;
  const cssText = existsSync(absDestPath) ? readFileSync(absDestPath, 'utf8') : null;
  existingCustomProps = cssText !== null ? parseCustomProps(cssText) : null;
  existingCommentedProps = cssText !== null ? parseCommentedProps(cssText) : [];
  return existingCustomProps;
};

/*
  Se la coda di una dichiarazione (valore + `;` + eventuale commento finale) è interamente
  una chiamata `light-dark(X, Y)`, restituisce le due metà con il commento finale; altrimenti
  null. La virgola di primo livello è individuata contando la profondità delle parentesi,
  così che argomenti come `var(--a, red)` non vengano spezzati.
*/
/** @param {string} tail @returns {{light:string, dark:string}|null} */
const splitLightDarkTail = (tail) => {
  const match = /^light-dark\(/.exec(tail);
  if (!match) return null;
  let depth = 0;
  let commaIdx = -1;
  let closeIdx = -1;
  for (let i = match[0].length - 1; i < tail.length; i++) {
    const ch = tail[i];
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) { closeIdx = i; break; }
    } else if (ch === ',' && depth === 1) {
      if (commaIdx !== -1) return null;
      commaIdx = i;
    }
  }
  if (commaIdx === -1 || closeIdx === -1) return null;
  const rest = tail.slice(closeIdx + 1);
  if (!/^\s*;\s*(\/\*.*\*\/)?\s*$/.test(rest)) return null;
  const suffix = rest.trim();
  const open = match[0].length;
  return {
    light: `${tail.slice(open, commaIdx).trim()}${suffix}`,
    dark: `${tail.slice(commaIdx + 1, closeIdx).trim()}${suffix}`,
  };
};

/**
 * Equivalente sourceModes di loadExistingCustomProps(): legge il file CSS di
 * destinazione (se esiste) e memorizza una mappa nome → valore per modalità,
 * limitata al blocco `<selector> { ... }` di ciascuna modalità (vedi splitModeScopes()).
 * @param {string} absDestPath percorso assoluto del file CSS da leggere
 * @param {string} baseMode modalità le cui dichiarazioni stanno nel blocco
 *   `<selector> { ... }` di primo livello, non annidato (nessun default — sempre passata esplicitamente
 *   da build-source-modes.mjs, a partire dal sourceModesBase risolto)
 * @param {true|(string|RegExp)[]} [sources] `true` unisce ogni sorgente, un
 *   array solo i file sorgente dei token corrispondenti a una delle sue voci (default: true)
 * @param {string} [selector] il customPropsSelector con cui è stato generato il file
 *   preesistente (default: ':root' — vedi config.mjs)
 * @param {string[]} [modeNames] chiavi di sourceModes: se includono sia `light` sia `dark`, le
 *   dichiarazioni preesistenti `light-dark(X, Y)` vengono scomposte in X (light) e Y (dark),
 *   per evitare che vengano ricombinate annidate (default: [])
 * @returns {Record<string, Record<string,string>>|null}
 */
export const loadExistingCustomPropsScoped = (absDestPath, baseMode, sources = true, selector = ':root', modeNames = []) => {
  mergeSources = sources;
  scopedExistingCommentedProps = {};
  if (!existsSync(absDestPath)) {
    scopedExistingCustomProps = null;
    return scopedExistingCustomProps;
  }
  const scopes = splitModeScopes(readFileSync(absDestPath, 'utf8'), selector);
  scopedExistingCustomProps = {};
  if (scopes.__base__ !== undefined) {
    scopedExistingCustomProps[baseMode] = parseCustomProps(scopes.__base__);
    scopedExistingCommentedProps[baseMode] = parseCommentedProps(scopes.__base__);
  }
  for (const [mode, body] of Object.entries(scopes)) {
    if (mode === '__base__') continue;
    scopedExistingCustomProps[mode] = parseCustomProps(body);
    scopedExistingCommentedProps[mode] = parseCommentedProps(body);
  }

  if (modeNames.includes('light') && modeNames.includes('dark')) {
    const baseProps = scopedExistingCustomProps[baseMode] ?? {};
    for (const [name, tail] of Object.entries(baseProps)) {
      const halves = splitLightDarkTail(tail);
      if (!halves) continue;
      scopedExistingCustomProps.light ??= {};
      scopedExistingCustomProps.dark ??= {};
      // una voce esplicita già presente nel blocco della modalità ha la precedenza
      scopedExistingCustomProps.light[name] ??= halves.light;
      scopedExistingCustomProps.dark[name] ??= halves.dark;
      // se la base è light/dark, la voce è stata appena riassegnata sopra: va comunque
      // allineata alla propria metà
      if (baseMode === 'light') scopedExistingCustomProps.light[name] = halves.light;
      else if (baseMode === 'dark') scopedExistingCustomProps.dark[name] = halves.dark;
      else delete baseProps[name];
    }
  }
  return scopedExistingCustomProps;
};

/**
 * Unisce le custom properties appena generate a quelle caricate in precedenza
 * tramite loadExistingCustomProps() / loadExistingCustomPropsScoped(). I valori
 * preesistenti hanno priorità; vengono mantenute anche le custom properties presenti
 * solo nel file preesistente (non più generate). Quando il merge è limitato ad alcuni
 * file sorgente dei token (opzione array), una proprietà generata il cui file sorgente
 * non corrisponde non viene sovrascritta dal suo valore preesistente.
 * @param {Record<string,string>} generated mappa nome → valore prodotta da questa build
 * @param {string|null} [mode] se impostato (build sourceModes), cerca le props
 *   preesistenti limitate a questa modalità invece della mappa piatta/globale (default: null)
 * @param {Record<string,string>} [sourceFileMap] nome della proprietà → percorso del file
 *   sorgente del token, usata solo quando il merge è limitato ad alcuni sorgenti (default: {})
 * @returns {Record<string,string>}
 */
export const mergeCustomProps = (generated, mode = null, sourceFileMap = {}) => {
  const existing = mode !== null ? scopedExistingCustomProps?.[mode] : existingCustomProps;
  if (!existing) return generated;
  if (mergeSources === true) return { ...generated, ...existing };

  const merged = { ...generated };
  for (const [name, tail] of Object.entries(existing)) {
    if (!(name in generated) || matchesSource(mergeSources, sourceFileMap[name])) {
      merged[name] = tail;
    }
  }
  return merged;
};

/// <reference types="node" />
/*
  build-tokens-src/config.mjs
  Legge il flag --config da argv, importa il file di configurazione del progetto,
  risolve tutti i percorsi e li esporta per build-tokens.mjs.

  Tenere questa logica separata dal punto di ingresso ne facilita il test
  e il riutilizzo in altri script.
*/

/* globals process */

import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { splitSourceEntries } from './source-prefixes.mjs';
import { commentAnchorsDefault } from '../comment-anchors-default.mjs';
import { propsSortAliasesDefault } from './props-sort-order.mjs';

// ---------------------------------------------------------------------------
// Legge il flag --config
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const configFlagIndex = args.indexOf('--config');

if (configFlagIndex === -1 || !args[configFlagIndex + 1]) {
  // eslint-disable-next-line no-console
  console.error(
    'Error: you must specify the config file with --config ./path/to/config/file'
  );
  process.exit(1);
}

const configArgPath = args[configFlagIndex + 1];
export const configAbsPath = path.resolve(process.cwd(), configArgPath);
export const configDir     = path.dirname(configAbsPath);

// ---------------------------------------------------------------------------
// Importa la config del progetto
// ---------------------------------------------------------------------------
const buildConfig = (await import(pathToFileURL(configAbsPath).href)).default;

// Helper: risolve un percorso relativo alla directory della config.
// Lascia invariati i percorsi già assoluti.
/** @param {string} p */
const resolveFromConfig = (p) => path.resolve(configDir, p);

// ---------------------------------------------------------------------------
// Risoluzione dei percorsi
// ---------------------------------------------------------------------------

// Output CSS
export const buildPath = resolveFromConfig(buildConfig.buildPath);
export const destFile  = buildConfig.destFile;

// Stylelint
export const stylelintConfigPath = resolveFromConfig(buildConfig.stylelintConfigPath);

// JSON — la platform è attiva solo se jsonBuildPath è impostato nella config
const jsonBuildPathRaw = buildConfig.jsonBuildPath ?? null;
export const jsonBuildPath = jsonBuildPathRaw ? resolveFromConfig(jsonBuildPathRaw) : null;

/*
  jsonDestFile: nome base (senza estensione) del file aggregato di output.
  null  → un file per sorgente (replica la struttura dei sorgenti)
  string → singolo file aggregato (ad es. 'tokens' → 'tokens.jsonc')
  L'estensione viene aggiunta automaticamente in base a jsonFormat.
*/
export const jsonDestFile = buildConfig.jsonDestFile ?? null;

/*
  jsonFormat: controlla il formato di output dei file JSON dei token generati.
  'jsonc' → estensione .jsonc + intestazione che segnala il file generato
  'json'  → .json semplice, senza intestazione
  Qualsiasi valore diverso da 'jsonc' viene normalizzato a 'json'.
*/
export const jsonFormat = buildConfig.jsonFormat === 'jsonc' ? 'jsonc' : 'json';

/*
  jsonExpression: controlla come vengono gestite le espressioni matematiche nei valori dei token dimension.
    'keep'    (default) — scrive l'espressione così com'è
    'calc'    — la racchiude in calc() CSS
    'resolve' — la valuta numericamente; unità ereditata dal primo token referenziato
*/
const VALID_EXPR_MODES = ['keep', 'calc', 'resolve'];
export const jsonExpression = VALID_EXPR_MODES.includes(buildConfig.jsonExpression)
  ? buildConfig.jsonExpression
  : 'resolve';

/*
  pxToRem: se true (default), i valori dei token dimension espressi in px vengono
  convertiti in rem nel CSS generato (vedi la transform size/pxToRem-smart
  in build-tokens-src/transforms.mjs). I valori in altre unità
  (em, %, vh, dvw, ...) non vengono mai toccati, indipendentemente da questa opzione.
*/
export const pxToRem = buildConfig.pxToRem !== false;

/*
  mergeCustomProps: se true, le custom properties già presenti nel file CSS di
  destinazione hanno priorità su quelle generate da questa build (vedi
  build-tokens-src/merge-css.mjs). Può essere anche un array di stringhe/RegExp:
  vengono unite solo le proprietà generate dai file token sorgente che corrispondono a una
  delle sue voci. Un array vuoto o non valido equivale a false. false esplicito
  disattiva del tutto il merge (il file di destinazione viene rigenerato completamente).
  Default: true (cioè quando la chiave non è impostata).
*/
/** @type {boolean|(string|RegExp)[]} */
export const mergeCustomProps = (() => {
  const value = buildConfig.mergeCustomProps;
  if (value === undefined) return true;
  if (value === true) return true;
  if (Array.isArray(value)) {
    const entries = value.filter((entry) => typeof entry === 'string' || entry instanceof RegExp);
    return entries.length ? entries : false;
  }
  return false;
})();

/*
  addLayer: racchiude le custom properties generate in una at-rule CSS `@layer`
  (vedi formats/css.mjs), ad es. `@layer project { :root { ... } }`.
  Impostare a null, undefined o false (default) per non emettere alcun layer.
*/
export const addLayer = buildConfig.addLayer ? String(buildConfig.addLayer).trim() : null;

/*
  customPropsSelector: selettore CSS che racchiude i blocchi di custom properties
  generati (vedi formats/css.mjs buildCssBlock()), al posto del default
  `:root`. Si applica in modo uniforme a una build a sorgente singola e a una build
  con sourceModes (il blocco di primo livello della modalità base e il blocco di ogni altra modalità,
  annidato nella propria regola `@media (prefers-color-scheme: <modalità>)`, usano
  lo stesso selettore). Valori falsy o vuoti ripiegano su ':root'.
*/
export const customPropsSelector = typeof buildConfig.customPropsSelector === 'string'
  && buildConfig.customPropsSelector.trim()
  ? buildConfig.customPropsSelector.trim()
  : ':root';

/*
  useLightDarkFunc: con sourceModes impostato (vedi sotto) e che definisce sia una
  chiave `light` sia una `dark`, le custom properties presenti in entrambe vengono scritte
  una sola volta come `--name: light-dark(<light>, <dark>);` invece di essere divise
  tra il blocco della modalità base e una regola
  `@media (prefers-color-scheme: dark) { ... }` (vedi light-dark.mjs).
  Si applica solo ai colori (`$type: 'color'`, oppure, per le proprietà senza tipo, valori
  che sono sicuramente colori): light-dark() non accetta altri valori, quindi le proprietà
  non di colore (url(), dimensioni, gradienti, ...) restano divise con la regola `@media`.
  Ignorata quando sourceModes non è impostato o non definisce sia una modalità light sia una
  dark. Default: true.
*/
export const useLightDarkFunc = buildConfig.useLightDarkFunc !== false;

/*
  propsAlphabeticalOrder: true = custom properties in ordine solo alfabetico (con le scale
  di taglia e di peso in ordine logico). Con false (default) i nomi che contengono una
  proprietà CSS seguono, dal secondo segmento in poi, l'ordine di stylelint-config-recess-order
  (es. `--mpopup-width`, `--mpopup-min-width`, `--mpopup-max-width`, `--mpopup-height`):
  vedi props-sort-order.mjs e comparePropNames in formats/css.mjs.
*/
export const propsAlphabeticalOrder = buildConfig.propsAlphabeticalOrder === true;

/*
  propsSortAliases: abbreviazioni usate nei nomi delle custom properties, ricondotte a una
  proprietà CSS per l'ordinamento: `{ chiave: proprietà }`, dove la chiave è uno o più
  segmenti del nome (es. `{ bg: 'background-color' }`). Si aggiungono a quelle di default
  (propsSortAliasesDefault in props-sort-order.mjs) e le sostituiscono a parità di chiave;
  un valore null toglie l'alias di default con la stessa chiave.
*/
export const propsSortAliases = (() => {
  const projectAliases = buildConfig.propsSortAliases ?? {};
  if (typeof projectAliases !== 'object' || Array.isArray(projectAliases)) {
    console.warn('propsSortAliases: deve essere un oggetto, ignorato:', projectAliases);
    return { ...propsSortAliasesDefault };
  }
  const merged = { ...propsSortAliasesDefault, ...projectAliases };
  return Object.fromEntries(Object.entries(merged).filter(([key, value]) => {
    if (value === null) return false;
    const valid = typeof value === 'string' && value.trim() !== '';
    if (!valid) console.warn('propsSortAliases: voce non valida, ignorata:', key, value);
    return valid;
  }).map(([key, value]) => [key.toLowerCase(), value.trim().toLowerCase()]));
})();

/*
  customPropsGroups: le custom properties il cui nome inizia con uno dei prefissi di un
  gruppo (per segmenti interi, es. `line-height` per `line-height-*`) vengono estratte, etichettate con
  il nome del gruppo e spostate all'inizio del file CSS generato, nell'ordine
  dell'elenco dei gruppi (vedi formats/css.mjs). Ogni voce: { name, prefixes }.
  I gruppi di default sono in ../comment-anchors-default.mjs; quelli del progetto si
  aggiungono ai default con lo stesso meccanismo di anchorsMap: vengono prima, sostituiscono
  il gruppo di default con lo stesso `name`, e `prefixes: null` toglie il gruppo di default
  con lo stesso nome (es. `{ name: 'UI', prefixes: null }`).
*/
const toGroupsEntries = (groups) => {
  if (!groups) return [];
  if (!Array.isArray(groups)) {
    console.warn('customPropsGroups: deve essere un array, ignorato:', groups);
    return [];
  }
  return groups.filter((group) => {
    const valid = group && typeof group.name === 'string'
      && (Array.isArray(group.prefixes) || group.prefixes === null);
    if (!valid) console.warn('customPropsGroups: voce non valida, ignorata:', group);
    return valid;
  });
};
const mergeCustomPropsGroups = (defaultGroups, projectGroups) => {
  const projectEntries = toGroupsEntries(projectGroups);
  const overridden = new Set(projectEntries.map(({ name }) => name));
  return [
    ...projectEntries,
    ...toGroupsEntries(defaultGroups).filter(({ name }) => !overridden.has(name)),
  ].filter(({ prefixes }) => prefixes !== null);
};
export const customPropsGroups = mergeCustomPropsGroups(
  commentAnchorsDefault.customPropsGroups,
  buildConfig.customPropsGroups,
);

/*
  Commenti anchor: i valori di default (anchorsTag, anchorsSectionTag, anchorsMap) sono in
  ../comment-anchors-default.mjs; le stesse chiavi nella config del progetto servono solo
  per cambiarli o disattivarli.

  anchorsMap: etichette dei commenti anchor (`/* =>> etichetta *\/`) anteposti a ogni
  blocco di custom properties nel file CSS generato (vedi formats/css.mjs). Senza una voce
  corrispondente l'etichetta è quella dichiarata nel file sorgente con
  `/* tokenGroupLabel: … *\/`, altrimenti il primo segmento del nome. Formati:
    - oggetto `{ chiave: etichetta }`: la chiave è un prefisso del nome, confrontato per
      segmenti interi (`'inner-nav'` corrisponde a `inner-nav-*`, non a `inner-navbar-*`)
    - array di coppie `[chiave, etichetta]` (o Map): la chiave può essere una stringa (come
      sopra) o una RegExp, verificata sul nome completo della proprietà, senza `--` iniziale
  La mappa del progetto si aggiunge a quella di default: le sue voci vengono prima (e
  sostituiscono quelle di default con la stessa chiave; le RegExp sono confrontate per
  sorgente e flag); una voce con etichetta null toglie la voce di default con la stessa
  chiave (es. `['z-index', null]`). Vale la prima corrispondenza, nell'ordine risultante.
  Qui viene normalizzata in un array di coppie `[string|RegExp, string]`.
*/
const toAnchorsEntries = (map) => {
  if (!map) return [];
  const entries = (Array.isArray(map) || map instanceof Map) ? [...map] : Object.entries(map);
  return entries.filter((entry) => {
    const valid = Array.isArray(entry)
      && (typeof entry[0] === 'string' || entry[0] instanceof RegExp)
      && (typeof entry[1] === 'string' || entry[1] === null);
    if (!valid) console.warn('anchorsMap: voce non valida, ignorata:', entry);
    return valid;
  });
};
const anchorKeyId = (key) => (key instanceof RegExp ? `re:${key.source}/${key.flags}` : `str:${key}`);

const mergeAnchorsMap = (defaultMap, projectMap) => {
  const projectEntries = toAnchorsEntries(projectMap);
  const overridden = new Set(projectEntries.map(([key]) => anchorKeyId(key)));
  return [
    ...projectEntries,
    ...toAnchorsEntries(defaultMap).filter(([key]) => !overridden.has(anchorKeyId(key))),
  ].filter(([, label]) => label !== null);
};
export const anchorsMap = mergeAnchorsMap(commentAnchorsDefault.anchorsMap, buildConfig.anchorsMap);

// Normalizza un tag: undefined = valore di default; false, null o stringa vuota = disattivato
const resolveAnchorTag = (value, defaultValue) => {
  const tag = value === undefined ? defaultValue : value;
  return tag ? String(tag).trim() || null : null;
};

/*
  anchorsTag: tag dei commenti anchor dei blocchi (`/* <anchorsTag> etichetta *\/`),
  da far corrispondere a uno dei tag configurati nell'estensione VSCode "Comment Anchors"
  (`commentAnchors.tags.list`). false, null o stringa vuota disattivano i commenti
  anchor (i blocchi restano comunque separati da una riga vuota).
  Default: vedi comment-anchors-default.mjs ('=>>').
*/
export const anchorsTag = resolveAnchorTag(buildConfig.anchorsTag, commentAnchorsDefault.anchorsTag);

/*
  anchorsSectionTag: tag di sezione dell'estensione "Comment Anchors" che racchiude ogni
  gruppo di customPropsGroups (`/* <tag> nome *\/` … `/* !<tag> *\/`), così nel pannello
  dell'estensione gli anchor dei blocchi compaiono annidati sotto il nome del gruppo.
  false, null o stringa vuota disattivano le sezioni: il gruppo è introdotto da un titolo
  (come quando anchorsTag è disattivato). Default: vedi comment-anchors-default.mjs ('SECTION').
*/
export const anchorsSectionTag = resolveAnchorTag(buildConfig.anchorsSectionTag, commentAnchorsDefault.anchorsSectionTag);

/*
  ---------------------------------------------------------------------------
  Source: risolve i pattern relativi alla directory della config e li normalizza in
  percorsi assoluti con forward slash (fast-glob, usato internamente da Style Dictionary,
  richiede i forward slash anche su Windows). Vedi resolve-source-paths.mjs.

  ATTENZIONE: nel file di configurazione del progetto, evitare di costruire i pattern glob con
  path.join() — può corrompere la sintassi del pattern. Usare i template literal:
    OK:  `${minimo_path}/**\/*.{json,mjs}`
    NO:  path.join(minimo_path, '/**\/*.{json,mjs}')

  sourceModes: alternativa a `source`, per una suddivisione light/dark (o altra) delle
  custom properties — vedi build-tokens-src/build-source-modes.mjs. Quando è impostato
  (buildConfig.sourceModes è un oggetto non null), `source` viene ignorato e
  l'array di pattern sorgente di ogni modalità viene risolto allo stesso modo.

  Le voci di `source` / di ogni modalità possono essere anche oggetti `{ src, prefix, transform }`,
  per rendere le custom properties di quei file con un prefisso
  (vedi source-prefixes.mjs) e/o per rinominare i nodi dei token al loro interno
  (vedi source-transforms.mjs). Qui vengono appiattite in semplici pattern
  per Style Dictionary; quelle con prefisso/transform vengono raccolte anche in
  `prefixedSources`/`transformedSources`, da registrare in
  build-tokens.mjs.
  ---------------------------------------------------------------------------
*/
const sourceModesRaw = buildConfig.sourceModes ?? null;

/** @type {import('./source-prefixes.mjs').PrefixedSource[]} */
export const prefixedSources = [];

/** @type {import('./source-prefixes.mjs').TransformedSource[]} */
export const transformedSources = [];

/**
 * @param {Parameters<typeof splitSourceEntries>[0]} entries
 * @returns {string[]}
 */
const parseSourceEntries = (entries) => {
  const { patterns, prefixed, transformed } = splitSourceEntries(entries, configDir);
  prefixedSources.push(...prefixed);
  transformedSources.push(...transformed);
  return patterns;
};

export const sourceModes = sourceModesRaw
  ? Object.fromEntries(
    Object.entries(sourceModesRaw).map(([mode, modeSource]) => [
      mode,
      parseSourceEntries(modeSource),
    ])
  )
  : null;

/*
  sourceModesBase: la modalità le cui dichiarazioni vengono scritte nel blocco
  `:root { ... }` di primo livello (le altre sono annidate in
  `@media (prefers-color-scheme: <modalità>) { ... }`). Default: la prima chiave
  di sourceModes (ordine di inserimento), ad es. 'light'. Ignorata quando sourceModes
  non è impostato.
*/
export const sourceModesBase = sourceModes
  ? (Object.prototype.hasOwnProperty.call(sourceModes, buildConfig.sourceModesBase)
    ? buildConfig.sourceModesBase
    : Object.keys(sourceModes)[0])
  : null;

if (sourceModes && buildConfig.sourceModesBase && sourceModesBase !== buildConfig.sourceModesBase) {
  // eslint-disable-next-line no-console
  console.warn(
    `[build-tokens] config: sourceModesBase "${buildConfig.sourceModesBase}" is not a key of sourceModes — falling back to "${sourceModesBase}"`
  );
}

export const source = sourceModes ? null : parseSourceEntries(buildConfig.source);

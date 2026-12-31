/*
  Valori di default dei commenti anchor del CSS generato (estensione VSCode "Comment Anchors"),
  letti da build-tokens-src/config.mjs. Le stesse chiavi nella config del progetto servono
  solo per cambiarli o disattivarli:
    - anchorsSectionTag, anchorsTag: sostituiscono il default; false, null o stringa vuota
      disattivano rispettivamente le sezioni dei customPropsGroups e i commenti anchor
    - anchorsMap: si aggiunge a quella di default; le voci del progetto vengono prima e
      sostituiscono quelle con la stessa chiave; un'etichetta null toglie la voce di default
      con la stessa chiave, es. `['z-index', null]`
    - customPropsGroups: stesso meccanismo di anchorsMap; i gruppi del progetto vengono
      prima e sostituiscono quelli con lo stesso `name`; `prefixes: null` toglie il gruppo
      di default con lo stesso nome, es. `{ name: 'UI', prefixes: null }`
  Le etichette dei componenti non stanno qui: sono dichiarate nei rispettivi file token
  con il commento `/* tokenGroupLabel: … *\/`.
*/
export const commentAnchorsDefault = {
  anchorsSectionTag: 'SECTION',
  anchorsTag: '=>>',
  anchorsMap: [
    [/^(h\d|headings?)-/, 'headings'],  // --h1-*, --heading-*, --headings-*
    ['box-shadow', 'box-shadow'],
    ['line-height', 'line-height'],
    ['z-index', 'z-index'],
    ['btn-primary', 'btn-primary'],
    ['btn-secondary', 'btn-secondary'],
  ],
  customPropsGroups: [
    {
      name: 'COLORS',
      prefixes: ['accent', 'primary', 'secondary', 'neutral', 'color'],
    },
    {
      name: 'LAYOUT',
      prefixes: ['body', 'layout', 'font', 'headings', 'line-height', 'flex'],
    },
    {
      name: 'UI',
      prefixes: ['ui'],
    },
  ],
};

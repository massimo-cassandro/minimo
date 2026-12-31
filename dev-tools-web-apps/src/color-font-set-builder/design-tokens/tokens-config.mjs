// Set di custom properties di color-font-set-builder: token di minimo + token propri dell'app.
// Tutti i percorsi sono relativi a questo file di configurazione (non alla CWD).

const minimo_path = '../../../..';

const config = {
  stylelintConfigPath: `${minimo_path}/stylelint.config.mjs`,

  // file generato: color-font-set-builder/custom-properties.css
  buildPath: '../',
  destFile: 'custom-properties.css',

  // i token dell'app sono in ultima posizione, per prevalere su quelli di minimo
  sourceModes: {
    light: [
      `${minimo_path}/design-tokens/_src/**/*.tokens.mjs`,
      `${minimo_path}/src/**/!(s-datatable-component)/*.tokens.mjs`,
      './*.tokens.mjs',
    ],
    dark: [
      `${minimo_path}/design-tokens/_src/**/*.tokens-dark.mjs`,
      `${minimo_path}/src/**/*.tokens-dark.mjs`,
      './*.tokens-dark.mjs',
    ],
  },

  pxToRem: false,

  // controllo delle custom properties non risolte
  dirToCheck: '../',
  excludePattern: [
    /^--_/,
  ]
};

export default config;

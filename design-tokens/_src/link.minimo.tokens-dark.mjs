/*
  Token dark mode dei link (valori inversi di link.minimo.tokens.mjs)
  vedi `sourceModes` in design-tokens/tokens-config.mjs
*/
export default {
  link: {
    color: {
      $type: 'color',
      $value: '#a5b0ff'
    },
    visited: {
      color: {
        $type: 'color',
        $value: '#ef9be8'
      }
    },
    // il testo del link attivo ha il colore di sfondo della pagina: serve uno sfondo chiaro
    active: {
      background: {
        color: {
          $type: 'color',
          $value: '{link.color}'
        }
      }
    }
  }
};

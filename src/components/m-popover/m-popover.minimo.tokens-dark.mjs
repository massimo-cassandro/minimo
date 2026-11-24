/*
  Token dark mode di popover (colori invertiti rispetto a m-popover.minimo.tokens.mjs: testo nero su fondo bianco)
  vedi `sourceModes` in design-tokens/tokens-config.mjs
*/
export default {
  ppo: {
    color: {
      $type: 'color',
      $value: '#000'
    },
    background: {
      color: {
        $type: 'color',
        $value: '#fff'
      }
    },
    border: {
      color: {
        $type: 'color',
        $value: '#fff'
      }
    },
    error: {
      color: {
        $type: 'color',
        $value: '{status.danger.color}'
      }
    }
  }
};

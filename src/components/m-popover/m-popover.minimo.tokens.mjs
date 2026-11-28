/* tokenGroupLabel: m-popover */
/*
  Token di popover (prefisso `--ppo-*`), modalità chiara: testo bianco su fondo nero.
  La modalità scura (colori invertiti) è in `m-popover.minimo.tokens-dark.mjs`.
  Le custom properties si possono ridefinire per tipo con `[data-ppo-type='tooltip'|'popup']` (vedi m-popover-docs.md).
*/
export default {
  ppo: {
    // distanza dal trigger
    offset: {
      $type: 'dimension',
      $value: '8px'
    },
    // distanza minima dai bordi della finestra
    'viewport-margin': {
      $type: 'dimension',
      $value: '8px'
    },
    'max-width': {
      $type: 'dimension',
      $value: '20rem'
    },
    padding: {
      block: {
        $type: 'dimension',
        $value: '6px'
      },
      inline: {
        $type: 'dimension',
        $value: '10px'
      }
    },
    radius: {
      $type: 'dimension',
      $value: '{radius.xs}'
    },
    font: {
      size: {
        $type: 'dimension',
        $value: '14px'
      }
    },
    'line-height': {
      $type: 'number',
      $value: 1.4
    },
    color: {
      $type: 'color',
      $value: '#fff'
    },
    background: {
      color: {
        $type: 'color',
        $value: '#000'
      }
    },
    border: {
      width: {
        $type: 'dimension',
        $value: '0px'
      },
      color: {
        $type: 'color',
        $value: '#000'
      }
    },
    shadow: {
      $type: 'shadow',
      $value: '{box-shadow.base}'
    },
    transition: {
      duration: {
        $type: 'duration',
        $value: '150ms'
      }
    },
    error: {
      color: {
        $type: 'color',
        $value: '#ff8a80'
      }
    },
    spinner: {
      size: {
        $type: 'dimension',
        $value: '1.5rem'
      },
      color: {
        $type: 'color',
        $value: 'currentColor'
      },
      'stroke-width': {
        $type: 'dimension',
        $value: '2px'
      }
    }
  }
};

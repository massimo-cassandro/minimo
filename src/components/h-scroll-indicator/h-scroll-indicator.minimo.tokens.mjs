/* tokenGroupLabel: h-scroll-indicator */
/*
  Token di h-scroll-indicator (prefisso `--hsi-*`).
  Le custom properties si possono ridefinire per un singolo indicatore tramite la classe aggiuntiva (`className`),
  vedi h-scroll-indicator-docs.md.
*/
export default {
  hsi: {
    // altezza dell'indicatore (spazio occupato)
    height: {
      $type: 'dimension',
      $value: '3px'
    },
    // altezza in hover e durante il trascinamento (si espande sopra e sotto, senza spostare il contenuto)
    'height-hover': {
      $type: 'dimension',
      $value: '7px'
    },
    margin: {
      block: {
        start: {
          $type: 'dimension',
          $value: '5px'
        },
        end: {
          $type: 'dimension',
          $value: '5px'
        }
      }
    },
    // cursore
    thumb: {
      color: {
        $type: 'color',
        $value: '{secondary.100}'
      },
      'min-width': {
        $type: 'dimension',
        $value: '2rem'
      }
    },
    // traccia (sfondo)
    track: {
      color: {
        $type: 'color',
        $value: 'transparent'
      }
    },
    // distanza dal bordo superiore della finestra con `sticky: true` (es. altezza di un header fisso)
    sticky: {
      top: {
        $type: 'dimension',
        $value: '0px'
      }
    }
  }
};

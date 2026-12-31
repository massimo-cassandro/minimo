/*
  Token di color-font-set-builder per il tema scuro: comprendono quelli
  di minimo privi di una propria variante scura
*/
const color = value => ({ $type: 'color', $value: value });

export default {
  text: {
    muted: color('#b5b5b5')
  },

  mpopup: {
    header: {
      background: { color: color('#333') }
    }
  },

  table: {
    border: { color: color('#888') },
    tbody: {
      tr: {
        'alt-bg-color': color('#262626'),
        'hover-bg-color': color('#3a3a3a')
      }
    },
    thead: {
      background: { color: color('#333') }
    }
  }
};

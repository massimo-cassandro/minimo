/*
  Token propri di color-font-set-builder: ridefiniscono quelli di minimo con lo stesso nome.
  I valori per il tema scuro sono in color-font-set-builder.tokens-dark.mjs
*/
export default {
  font: {
    family: {
      $type: 'fontFamily',
      $value: '\'JetBrains Mono\', \'SFMono-Regular\', \'Menlo\', \'Monaco\', \'Consolas\', \'Courier New\', monospace'
    }
  },

  text: {
    muted: {
      $type: 'color',
      $value: '#595959'
    }
  },

  form: {
    control: {
      required: {
        flag: {
          top: {
            $type: 'dimension',
            $value: '-.25em'
          },
          font: {
            size: {
              $type: 'dimension',
              $value: '1.25em'
            }
          }
        }
      }
    }
  }
};

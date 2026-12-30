import { domBuilder, randomId } from '@minimoSrc/index.js';
import { normalizeHex } from '../core/color-utils.js';
import * as styles from './app.module.css';

/* canvas di un pixel usato per convertire in sRGB qualsiasi colore css */
let context;

/**
 * Converte in esadecimale un colore css (`#rgb`, `rgb()`, `oklch()`, nomi, ...).
 * @param {string} value
 * @returns {string | null} `null` se il colore non è valido o ha una trasparenza
 */
export function parseColor(value) {
  const hex = normalizeHex(value);
  if (hex) {
    return hex;
  }

  context ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 })
    .getContext('2d', { willReadFrequently: true });

  // un valore non valido non modifica `fillStyle`: con due valori di partenza diversi si riconosce
  const [first, second] = ['#000000', '#ffffff'].map(start => {
    context.fillStyle = start;
    context.fillStyle = value;
    return context.fillStyle;
  });
  if (first !== second) {
    return null;
  }

  context.clearRect(0, 0, 1, 1);
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
  return a === 255 ? '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('') : null;
}

/**
 * Campo colore: picker nativo e campo di testo collegati.
 * @param {string} label
 * @param {string} value - colore iniziale (`#rrggbb`)
 * @param {(hex: string) => void} onInput
 * @param {(hex: string) => string} format - notazione del progetto (vedi core/notation.js)
 * @param {((setValue: (hex: string) => void) => void) | null} [callback=null] - riceve la funzione che
 *   aggiorna il campo quando il colore cambia altrove (default: null)
 * @returns {HTMLElement}
 */
export function colorField(label, value, onInput, format, callback = null) {
  const id = randomId();
  let picker, text, error;

  const setValid = isValid => {
    text.setAttribute('aria-invalid', String(!isValid));
    error.textContent = isValid ? '' : 'Colore non valido';
  };

  const element = domBuilder([{
    className: 'form-group',
    children: [
      { tag: 'label', className: 'form-label', attrs: { for: id }, content: label },
      {
        className: styles.colorField,
        children: [
          {
            tag: 'input',
            attrs: { type: 'color', value, 'aria-label': `${label}: selettore` },
            callback: el => {
              picker = el;
              el.addEventListener('input', () => {
                text.value = format(el.value);
                setValid(true);
                onInput(el.value);
              });
            }
          },
          {
            tag: 'input',
            id,
            className: 'form-control form-control-sm',
            attrs: { type: 'text', value: format(value), spellcheck: 'false', autocomplete: 'off', 'aria-describedby': `${id}-error` },
            callback: el => {
              text = el;
              el.addEventListener('input', () => {
                const hex = parseColor(el.value);
                if (hex) {
                  setValid(true);
                  picker.value = hex;
                  onInput(hex);
                }
              });
              // l'errore compare solo a digitazione conclusa
              el.addEventListener('change', () => {
                const hex = parseColor(el.value);
                setValid(Boolean(hex));
                el.value = hex ? format(hex) : el.value;
              });
            }
          }
        ]
      },
      { id: `${id}-error`, className: styles.error, attrs: { role: 'status' }, callback: el => { error = el; } }
    ]
  }]);

  callback?.(hex => {
    picker.value = hex;
    // il testo in corso di digitazione non va riscritto
    if (text !== document.activeElement) {
      text.value = format(hex);
      setValid(true);
    }
  });
  return element;
}

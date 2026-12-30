import { buildInput, modalAlert, randomId, snackbar } from '@minimoSrc/index.js';
import * as styles from './app.module.css';

/**
 * Nodo di testo letterale. I nomi inseriti dall'utente (o letti da un file) vanno passati a
 * domBuilder solo così: le stringhe che contengono `<` sarebbero interpretate come markup.
 * @param {string} value
 * @returns {Text}
 */
export const textNode = value => document.createTextNode(value);

/**
 * Pulsante, come oggetto domBuilder.
 * @param {string} label
 * @param {(event: Event) => void} onClick
 * @param {Object} [options={}] (default: {})
 * @param {Object} [options.attrs={}] (default: {})
 * @param {((el: HTMLButtonElement) => void) | null} [options.callback=null] (default: null)
 * @param {string} [options.className='btn-secondary btn-hollow'] (default: 'btn-secondary btn-hollow')
 * @returns {Object}
 */
export const button = (label, onClick, { attrs = {}, callback = null, className = 'btn-secondary btn-hollow' } = {}) => ({
  tag: 'button',
  className: `btn btn-sm ${className}`,
  attrs: { type: 'button', ...attrs },
  content: label,
  callback: el => {
    el.addEventListener('click', onClick);
    callback?.(el);
  }
});

/**
 * Campo di testo o numerico. I numeri non validi o fuori dai limiti sono ignorati durante la
 * digitazione e corretti all'uscita dal campo.
 * @param {Object} params
 * @param {Object} [params.attrs={}] (default: {})
 * @param {string | null} [params.help=null] (default: null)
 * @param {string} params.label
 * @param {(value: string | number) => void} params.onInput
 * @param {'text' | 'number'} [params.type='text'] (default: 'text')
 * @param {string | number} params.value
 * @returns {Object}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * field({
 *   attrs: {}, // attributi extra, FAC
 *   help: null, // testo di aiuto, FAC
 *   label: '...', // label, OBBL
 *   onInput: value => {}, // chiamata a ogni modifica valida, OBBL
 *   type: 'text', // 'text' | 'number', FAC
 *   value: '...', // valore iniziale, OBBL
 * });
 */
export const field = ({ attrs = {}, help = null, label, onInput, type = 'text', value }) => {
  let lastValue = value;
  return buildInput({
    attrs,
    className: 'form-control-sm',
    help,
    label,
    type,
    value,
    callback: el => {
      const input = /** @type {HTMLInputElement} */ (el);
      input.addEventListener('input', () => {
        if (type !== 'number') {
          onInput(input.value);
        } else if (input.value !== '' && input.validity.valid) {
          lastValue = input.valueAsNumber;
          onInput(lastValue);
        }
      });
      if (type === 'number') {
        input.addEventListener('change', () => {
          input.value = String(lastValue);
        });
      }
    }
  });
};

/**
 * Cursore con il valore corrente accanto alla label.
 * @param {Object} params
 * @param {string} params.label
 * @param {number} params.max
 * @param {number} params.min
 * @param {(value: number) => void} params.onInput
 * @param {string} [params.unit=''] - unità di misura (default: '')
 * @param {number} params.value
 * @returns {Object}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * rangeField({
 *   label: '...', // label, OBBL
 *   max: 100, // valore massimo, OBBL
 *   min: 0, // valore minimo, OBBL
 *   onInput: value => {}, // chiamata a ogni modifica, OBBL
 *   unit: '', // unità di misura, FAC
 *   value: 50, // valore iniziale, OBBL
 * });
 */
export const rangeField = ({ label, max, min, onInput, unit = '', value }) => {
  const id = randomId();
  const format = v => `${min < 0 && v > 0 ? '+' : ''}${v}${unit}`;
  let output;
  return {
    className: `form-group ${styles.range}`,
    children: [
      {
        className: styles.rangeLabel,
        children: [
          { tag: 'label', className: 'form-label', attrs: { for: id }, content: label },
          { tag: 'output', attrs: { for: id }, content: format(value), callback: el => { output = el; } }
        ]
      },
      {
        tag: 'input',
        id,
        attrs: { type: 'range', min, max, step: 1, value, 'aria-valuetext': format(value) },
        callback: el => el.addEventListener('input', () => {
          output.textContent = format(el.valueAsNumber);
          el.setAttribute('aria-valuetext', format(el.valueAsNumber));
          onInput(el.valueAsNumber);
        })
      }
    ]
  };
};

/**
 * Menu a discesa.
 * @param {Object} params
 * @param {Object} [params.attrs={}] (default: {})
 * @param {string} params.label
 * @param {(value: string) => void} params.onChange
 * @param {{label: string, value: string | number}[]} params.options
 * @param {string | number} params.value
 * @returns {Object}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * selectField({
 *   attrs: {}, // attributi extra, FAC
 *   label: '...', // label, OBBL
 *   onChange: value => {}, // scelta di una voce, OBBL
 *   options: [{ label: '...', value: '...' }], // voci, OBBL
 *   value: '...', // valore iniziale, OBBL
 * });
 */
export const selectField = ({ attrs = {}, label, onChange, options, value }) => {
  const id = randomId();
  return {
    className: 'form-group',
    children: [
      { tag: 'label', className: 'form-label', attrs: { for: id }, content: label },
      {
        tag: 'select',
        id,
        className: 'form-control form-control-sm',
        attrs,
        children: options.map(option => ({
          tag: 'option', attrs: { value: option.value }, content: textNode(option.label)
        })),
        callback: el => {
          el.value = String(value);
          el.addEventListener('change', () => onChange(el.value));
        }
      }
    ]
  };
};

/**
 * Checkbox con label.
 * @param {string | Text} label - `Text` (vedi textNode) se contiene dati inseriti dall'utente o letti da un file
 * @param {boolean} checked
 * @param {(checked: boolean) => void} onChange
 * @param {((el: HTMLInputElement) => void) | null} [callback=null] - riceve il checkbox (default: null)
 * @returns {Object}
 */
export const checkField = (label, checked, onChange, callback = null) => {
  const id = randomId();
  return {
    className: `form-check ${styles.check}`,
    children: [
      {
        tag: 'input',
        id,
        className: 'form-check-input',
        attrs: { type: 'checkbox' },
        callback: el => {
          el.checked = checked;
          el.addEventListener('change', () => onChange(el.checked));
          callback?.(el);
        }
      },
      { tag: 'label', className: 'form-label', attrs: { for: id }, content: label }
    ]
  };
};

/**
 * Notifica temporanea.
 * @param {string} message - testo senza dati inseriti dall'utente
 * @param {'success' | 'danger' | 'info'} [status='success'] (default: 'success')
 * @returns {void}
 */
export function notify(message, status = 'success') {
  if ('popover' in HTMLElement.prototype) {
    snackbar(message, { status });
  } else {
    modalAlert({ type: status === 'danger' ? 'error' : status, title: null, mes: message });
  }
}

/**
 * Richiesta di conferma.
 * @param {string} title
 * @param {string} mes - testo o markup (i dati dell'utente vanno passati a escapeHTML)
 * @param {string} okBtnText
 * @returns {Promise<boolean>}
 */
export const confirmAction = async (title, mes, okBtnText) =>
  await modalAlert({ type: 'confirm', title, mes, okBtnText }) === true;

/**
 * Copia un testo negli appunti, anche dove la Clipboard API non è disponibile.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // dentro un dialog modale il resto della pagina è inerte: il campo temporaneo va inserito lì
    const parent = document.activeElement?.closest('dialog') ?? document.body;
    const previousFocus = /** @type {HTMLElement | null} */ (document.activeElement);
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;opacity:0';
    parent.append(textarea);
    textarea.select();
    let isCopied = false;
    try {
      isCopied = document.execCommand('copy');
    } catch {
      // copia non consentita dal browser
    }
    textarea.remove();
    previousFocus?.focus();
    return isCopied;
  }
}

/**
 * Pulsante di copia con esito mostrato (e annunciato) accanto.
 * @param {string} label
 * @param {() => string} getText
 * @param {string} [className] - classi del pulsante
 * @param {((el: HTMLButtonElement) => void) | null} [callback=null] - riceve il pulsante (default: null)
 * @returns {Object}
 */
export const copyButton = (label, getText, className, callback = null) => {
  let status, timer;
  return {
    className: styles.copy,
    children: [
      button(label, async () => {
        const isCopied = await copyText(getText());
        clearTimeout(timer);
        status.textContent = isCopied ? 'Copiato' : 'Copia non riuscita';
        timer = setTimeout(() => { status.textContent = ''; }, 2500);
      }, { callback, className }),
      { tag: 'span', attrs: { role: 'status' }, callback: el => { status = el; } }
    ]
  };
};

/**
 * Scarica un contenuto testuale come file.
 * @param {string} content
 * @param {string} filename
 * @param {string} mime
 * @returns {void}
 */
export function downloadFile(content, filename, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * @param {string} isoDate
 * @returns {string}
 */
export const formatDate = isoDate =>
  new Date(isoDate).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

import { domBuilder, modalPopup, randomId } from '@minimoSrc/index.js';
import { findColorSeries, getBaseOptions, seriesToSet } from '../core/css-import.js';
import { parseColor } from './color-field.js';
import { button, checkField, selectField, textNode } from './helpers.js';
import * as styles from './app.module.css';

const PARSE_DELAY = 300; // ms

/**
 * Importazione delle serie di colori da un css di custom properties, incollato o letto da file.
 * @param {(sets: Object[]) => Promise<boolean>} onImport - riceve i set da importare; false se l'utente annulla
 * @param {HTMLElement} triggerElement
 * @returns {void}
 */
export function openCssImportPopup(onImport, triggerElement) {
  const cssId = randomId();
  /** @type {{baseIndex: number, isSelected: boolean, series: import('../core/css-import.js').ColorSeries}[]} */
  let items = [];
  let timer, cssInput, fileInput, status, list, importBtn;

  const updateButton = () => {
    const count = items.filter(({ isSelected }) => isSelected).length;
    importBtn.disabled = !count;
    importBtn.textContent = count ? `Crea il progetto (${count} set)` : 'Crea il progetto';
  };

  const buildItem = item => {
    const { colors, inherited, isDark, name } = item.series;
    const label = `${name} (${colors.length} colori)`;
    return {
      tag: 'li',
      children: [
        {
          children: [
            checkField(textNode(label), item.isSelected, checked => {
              item.isSelected = checked;
              updateButton();
            }),
            {
              className: styles.seriesColors,
              attrs: { 'aria-hidden': 'true' },
              // scuri a sinistra e chiari a destra, come nelle scale
              children: colors.toReversed().map(color => ({
                tag: 'span', attrs: { style: `background-color: ${color.hex}`, title: `${color.name}: ${color.hex}` }
              }))
            },
            {
              tag: 'p',
              className: styles.note,
              condition: isDark,
              content: inherited
                ? `Tema scuro: ${colors.length - inherited} colori ridefiniti, ${inherited} ripresi dal tema chiaro.`
                : 'Tema scuro.'
            }
          ]
        },
        selectField({
          attrs: { 'aria-label': `Colore base di ${name}` },
          label: 'Colore base',
          onChange: value => { item.baseIndex = Number(value); },
          options: getBaseOptions(item.series).map(index => ({ label: colors[index].name, value: index })),
          value: item.baseIndex
        })
      ]
    };
  };

  const parse = () => {
    clearTimeout(timer);
    items = findColorSeries(cssInput.value, parseColor).map(series => ({
      baseIndex: series.baseIndex, isSelected: !series.isUncertain, series
    }));
    const main = items.filter(({ series }) => !series.isUncertain);
    const others = items.filter(({ series }) => series.isUncertain);

    if (!cssInput.value.trim()) {
      status.textContent = '';
    } else {
      status.textContent = items.length
        ? `Serie riconosciute: ${main.length}. Altri gruppi di colori: ${others.length}.`
        : 'Nessuna serie di colori riconosciuta.';
    }
    domBuilder([
      { tag: 'ul', className: styles.series, condition: main.length > 0, children: main.map(buildItem) },
      {
        tag: 'details',
        condition: others.length > 0,
        attrs: main.length ? {} : { open: true },
        children: [
          { tag: 'summary', content: `Altri gruppi con lo stesso prefisso (${others.length})` },
          { tag: 'p', className: styles.note, content: 'Colori con un prefisso in comune, ma con nomi che non indicano una scala: selezionare solo quelli da importare.' },
          { tag: 'ul', className: styles.series, children: others.map(buildItem) }
        ]
      }
    ], list, { emptyParent: true });
    updateButton();
  };

  const content = domBuilder([{
    children: [
      { tag: 'p', content: 'Caricare uno o più file CSS di custom properties o incollarne il contenuto: le serie di colori, cioè quelle con lo stesso prefisso (es. <code>--primary-90</code>, <code>--primary-100</code>), diventano i set di un nuovo progetto. Gli altri valori e i colori semitrasparenti sono ignorati.' },
      button('Carica file CSS', () => fileInput.click()),
      {
        className: `form-group ${styles.importCss}`,
        children: [
          { tag: 'label', className: 'form-label', attrs: { for: cssId }, content: 'Oppure incolla il CSS' },
          {
            tag: 'textarea',
            id: cssId,
            className: `form-control ${styles.code}`,
            attrs: { rows: 8, spellcheck: 'false', autocomplete: 'off' },
            callback: el => {
              cssInput = el;
              el.addEventListener('input', () => {
                clearTimeout(timer);
                timer = setTimeout(parse, PARSE_DELAY);
              });
            }
          }
        ]
      },
      {
        tag: 'input',
        attrs: { type: 'file', accept: '.css,text/css', multiple: true, hidden: true, 'aria-label': 'File CSS' },
        callback: el => {
          fileInput = el;
          el.addEventListener('change', async () => {
            const contents = await Promise.all([...el.files].map(file => file.text()));
            el.value = ''; // permette di riaprire lo stesso file
            if (contents.length) {
              cssInput.value = contents.join('\n');
              parse();
            }
          });
        }
      },
      { tag: 'p', className: styles.importStatus, attrs: { role: 'status' }, callback: el => { status = el; } },
      { callback: el => { list = el; } },
      {
        className: styles.actions,
        children: [
          button('Crea il progetto', async () => {
            const sets = items
              .filter(({ isSelected }) => isSelected)
              .map(({ baseIndex, series }) => seriesToSet(series, baseIndex));
            if (await onImport(sets)) {
              dialog.close();
            }
          }, { callback: el => { importBtn = el; }, className: 'btn-primary' }),
          button('Annulla', () => dialog.close())
        ]
      }
    ]
  }]);

  updateButton();
  const dialog = modalPopup({
    content, dialogWidth: 'min(52rem, 94vw)', headerContent: 'Importa da CSS', triggerElement
  });
  dialog.addEventListener('close', () => clearTimeout(timer), { once: true });
  cssInput.focus();
}

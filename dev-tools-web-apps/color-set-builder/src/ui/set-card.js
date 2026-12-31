import { classnames, domBuilder, escapeHTML, randomId } from '@minimoSrc/index.js';
import { formatRatio, readableColor, wcagContrast, wcagLevel } from '../core/color-utils.js';
import { hasTweak, MAX_COLORS, MAX_LAST_NAME } from '../core/project.js';
import { buildScale, getNameWarnings } from '../core/scale.js';
import { buildColorEditor } from './color-editor.js';
import { colorField } from './color-field.js';
import { button, confirmAction, field, rangeField, textNode } from './helpers.js';
import * as styles from './app.module.css';

/**
 * Scheda di un set: scala dei colori, impostazioni e pannello del colore selezionato.
 * @param {Object} params
 * @param {(hex: string) => string} params.format - notazione del progetto
 * @param {() => string[]} params.getBackgrounds - colori di sfondo del progetto
 * @param {() => string[]} params.getCompare - colori del testo del progetto
 * @param {() => void} params.onChange - chiamata a ogni modifica del set
 * @param {() => void} params.onDuplicate
 * @param {() => void} params.onRemove
 * @param {Object} params.set - set normalizzato, modificato direttamente
 * @returns {{element: HTMLElement, update: () => void}}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * createSetCard({
 *   format: hex => hex, // notazione del progetto, OBBL
 *   getBackgrounds: () => project.backgrounds, // colori di sfondo, OBBL
 *   getCompare: () => project.compare, // colori del testo, OBBL
 *   onChange: () => {}, // modifica del set, OBBL
 *   onDuplicate: () => {}, // richiesta di duplicazione, OBBL
 *   onRemove: () => {}, // richiesta di eliminazione, OBBL
 *   set: set, // set normalizzato, OBBL
 * });
 */
export function createSetCard({ format, getBackgrounds, getCompare, onChange, onDuplicate, onRemove, set }) {
  const editorId = randomId();
  let title, strip, warnings, fixedNote, setBaseValue, backgroundsWrapper, editorWrapper, editor = null;
  /** @type {{light: HTMLInputElement[], dark: HTMLInputElement[]}} */
  const ranges = { light: [], dark: [] };
  /** @type {number | null} */
  let selected = null;

  const select = pos => {
    selected = pos;
    editor = null;
    editorWrapper.replaceChildren();
    update();
  };

  const change = () => {
    update();
    onChange();
  };

  /*
    esito di un accostamento, con un campione reale; il rapporto di contrasto è nel `title`. Con `bandName` (nome del colore) il campione è una
    fascia a tutta larghezza con un riquadro pieno
  */
  const buildContrast = (foreground, background, label, bandName = null) => {
    const isBand = bandName !== null;
    const ratio = wcagContrast(foreground, background);
    const level = wcagLevel(ratio);
    return {
      tag: 'li',
      attrs: { title: `${label}: ${formatRatio(ratio)}, ${level.description}` },
      children: [
        {
          tag: 'span',
          className: classnames(styles.sample, isBand && styles.band),
          attrs: { style: `background-color: ${background}; color: ${foreground}`, 'aria-hidden': 'true' },
          children: [{ tag: 'span', className: styles.block, condition: isBand }, { text: 'Aa' }]
        },
        { tag: 'span', className: 'visually-hidden', content: textNode(`${label}: ${formatRatio(ratio)}`) },
        { tag: 'span', className: styles.bandName, condition: isBand, attrs: { 'aria-hidden': 'true' }, content: textNode(bandName ?? '') },
        { tag: 'span', className: classnames(styles.level, styles[level.key]), content: level.label }
      ]
    };
  };

  /* se la scala occupa più righe, accanto agli esiti sugli sfondi serve il nome del colore */
  const updateBandNames = () => {
    const isWrapped = strip.firstElementChild?.offsetTop !== strip.lastElementChild?.offsetTop;
    backgroundsWrapper.classList.toggle(styles.showNames, isWrapped);
  };

  const buildSwatch = ({ hex, isFixed, isMid, isTuned, name, pos }) => ({
    tag: 'li',
    className: classnames(styles.color, pos === 0 && styles.isBase),
    children: [
      {
        tag: 'button',
        className: styles.swatch,
        attrs: {
          type: 'button',
          'aria-controls': editorId,
          'aria-expanded': String(pos === selected),
          'data-pos': pos,
          title: format(hex),
          style: `background-color: ${hex}; color: ${readableColor(hex)}`
        },
        children: [
          { tag: 'strong', content: textNode(name) },
          // solo i valori, senza il nome della funzione: lo spazio è ridotto
          { tag: 'span', content: format(hex).replace(/^\w+\((.+)\)$/, '$1') },
          {
            tag: 'small',
            content: [pos === 0 && 'base', isMid && 'intermedio', isFixed && 'fisso', isTuned && 'regolato'].filter(Boolean).join(', ')
          }
        ],
        callback: el => el.addEventListener('click', () => select(pos === selected ? null : pos))
      },
      {
        tag: 'ul',
        className: styles.contrasts,
        condition: getCompare().length > 0,
        children: getCompare().map(text => buildContrast(text, hex, `Con testo ${format(text)}`))
      }
    ]
  });

  function update() {
    const colors = buildScale(set);
    const displayColors = colors.toReversed(); // sulla pagina: scuri a sinistra, chiari a destra
    if (selected !== null && !colors.some(({ pos }) => pos === selected)) {
      select(null);
      return;
    }

    title.textContent = set.name;
    const focusedPos = strip.contains(document.activeElement) ? document.activeElement.dataset.pos : null;
    domBuilder(displayColors.map(buildSwatch), strip, { emptyParent: true });

    // una riga per ogni sfondo, con le stesse colonne della scala
    domBuilder(getBackgrounds().map(background => ({
      tag: 'ul',
      className: styles.bands,
      attrs: { 'aria-label': `Sfondo ${format(background)}` },
      children: displayColors.map(({ hex, name }) =>
        buildContrast(hex, background, `Colore ${name} su sfondo ${format(background)}`, name)
      )
    })), backgroundsWrapper, { emptyParent: true });
    updateBandNames();
    if (focusedPos != null) {
      strip.querySelector(`[data-pos="${focusedPos}"]`)?.focus();
    }

    setBaseValue(set.base);
    fixedNote.hidden = !colors.some(({ isFixed }) => isFixed);
    // le variazioni non hanno effetto se tutti i colori della scala hanno un valore proprio
    Object.entries(ranges).forEach(([side, inputs]) => {
      const sideColors = colors.filter(({ isMid, pos }) => !isMid && (side === 'light' ? pos < 0 : pos > 0));
      const isDisabled = sideColors.length > 0 && sideColors.every(({ isFixed }) => isFixed);
      inputs.forEach(input => { input.disabled = isDisabled; });
    });

    const messages = getNameWarnings(colors, set);
    warnings.hidden = !messages.length;
    warnings.replaceChildren(...messages.map(message => domBuilder([{ tag: 'p', content: textNode(message) }])));

    if (selected !== null) {
      if (!editor) {
        editor = buildColorEditor({
          format,
          onChange: change,
          onClose: () => {
            const pos = selected;
            select(null);
            strip.querySelector(`[data-pos="${pos}"]`)?.focus();
          },
          onSelect: pos => {
            select(pos);
            strip.querySelector(`[data-pos="${pos}"]`)?.focus();
            onChange();
          },
          pos: selected,
          set
        });
        editorWrapper.replaceChildren(editor.element);
      }
      editor.update(colors, getCompare(), getBackgrounds());
    }
  }

  const buildSide = (side, legend) => ({
    tag: 'fieldset',
    className: styles.side,
    children: [
      { tag: 'legend', content: legend },
      {
        className: styles.sideNumbers,
        children: [
          field({
            attrs: { min: 0, max: MAX_COLORS, step: 1 },
            label: 'Numero di colori',
            onInput: value => { set[side].count = value; change(); },
            type: 'number',
            value: set[side].count
          }),
          side === 'light'
            ? field({
              attrs: { min: 1, max: MAX_LAST_NAME, step: 1 },
              label: 'Nome dell\'ultimo',
              onInput: value => { set.light.last = value; change(); },
              type: 'number',
              value: set.light.last
            })
            : field({
              attrs: { min: 1, max: 1000, step: 1 },
              label: 'Incremento nomi',
              onInput: value => { set.dark.step = value; change(); },
              type: 'number',
              value: set.dark.step
            })
        ]
      },
      rangeField({
        label: side === 'light' ? 'Luminosità (verso il bianco)' : 'Luminosità (verso il nero)',
        min: 0, max: 100, unit: '%', value: set[side].lum,
        onInput: value => { set[side].lum = value; change(); }
      }),
      rangeField({
        label: 'Tinta', min: -180, max: 180, unit: '°', value: set[side].hue,
        onInput: value => { set[side].hue = value; change(); }
      }),
      rangeField({
        label: 'Saturazione', min: -100, max: 100, unit: '%', value: set[side].sat,
        onInput: value => { set[side].sat = value; change(); }
      })
    ],
    callback: el => { ranges[side] = [...el.querySelectorAll('input[type="range"]')]; }
  });

  /* i colori con un valore proprio lasciano il posto a quelli calcolati, mantenendo nomi e regolazioni */
  const removeFixed = async () => {
    if (!await confirmAction(
      'Usare i colori calcolati?',
      'I valori importati o modificati saranno sostituiti da quelli calcolati a partire dal colore base. L\'operazione non è reversibile.',
      'Usa i colori calcolati'
    )) {
      return;
    }
    Object.entries(set.tweaks).forEach(([pos, tweak]) => {
      tweak.hex = null;
      if (!hasTweak(tweak)) {
        delete set.tweaks[pos];
      }
    });
    change();
  };

  const element = domBuilder([{
    tag: 'section',
    className: styles.card,
    attrs: { 'aria-labelledby': `${editorId}-title` },
    children: [
      {
        className: styles.cardHeader,
        children: [
          { tag: 'h2', id: `${editorId}-title`, callback: el => { title = el; } },
          {
            className: styles.actions,
            children: [
              button('Duplica set', onDuplicate),
              button('Elimina set', async () => {
                if (await confirmAction('Eliminare il set?', `Il set <strong>${escapeHTML(set.name)}</strong> sarà rimosso dal progetto.`, 'Elimina')) {
                  onRemove();
                }
              })
            ]
          }
        ]
      },
      {
        className: styles.settings,
        children: [
          {
            tag: 'fieldset',
            className: styles.side,
            children: [
              { tag: 'legend', content: 'Set' },
              field({
                attrs: { maxlength: 100 },
                label: 'Nome del set',
                onInput: value => { set.name = value.trim() || 'set'; change(); },
                value: set.name
              }),
              colorField('Colore base', set.base, hex => { set.base = hex; change(); }, format, setValue => { setBaseValue = setValue; }),
              field({
                attrs: { maxlength: 40 },
                help: 'Se è un numero, i nomi degli altri colori sono calcolati di conseguenza.',
                label: 'Nome del colore base',
                onInput: value => { set.baseName = value.trim() || '100'; change(); },
                value: set.baseName
              })
            ]
          },
          buildSide('dark', 'Colori scuri'),
          buildSide('light', 'Colori chiari')
        ]
      },
      {
        className: styles.fixedNote,
        callback: el => { fixedNote = el; },
        children: [
          { tag: 'p', className: styles.note, content: 'I colori indicati come «fisso», importati o modificati singolarmente, mantengono il proprio valore: il colore base e le variazioni di luminosità, tinta e saturazione del set non hanno effetto su di loro.' },
          button('Usa i colori calcolati', removeFixed)
        ]
      },
      { tag: 'ol', className: styles.strip, callback: el => { strip = el; } },
      { className: styles.warnings, attrs: { role: 'status' }, callback: el => { warnings = el; } },
      { id: editorId, callback: el => { editorWrapper = el; } },
      {
        className: styles.backgrounds,
        children: [
          { tag: 'h3', content: 'Sfondi' },
          { callback: el => { backgroundsWrapper = el; } }
        ]
      }
    ]
  }]);

  update();
  new ResizeObserver(updateBandNames).observe(strip);
  return { element, update };
}

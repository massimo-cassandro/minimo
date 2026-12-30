import { domBuilder } from '@minimoSrc/index.js';
import { apcaContrast, formatRatio, wcagContrast, wcagLevel } from '../core/color-utils.js';
import { getMidPosition } from '../core/scale.js';
import { button, copyButton, field, notify, rangeField, textNode } from './helpers.js';
import * as styles from './app.module.css';

/**
 * Pannello del colore selezionato: nome, regolazione, colori intermedi e dettaglio dei contrasti.
 * @param {Object} params
 * @param {() => void} params.onChange - chiamata a ogni modifica del set
 * @param {() => void} params.onClose
 * @param {(pos: number | null) => void} params.onSelect - richiesta di selezione di un altro colore, dopo una modifica
 * @param {number} params.pos - posizione del colore
 * @param {Object} params.set - set normalizzato, modificato direttamente
 * @returns {{element: HTMLElement, update: (colors: Object[], compare: string[], backgrounds: string[]) => void}}
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * buildColorEditor({
 *   onChange: () => {}, // modifica del set, OBBL
 *   onClose: () => {}, // chiusura del pannello, OBBL
 *   onSelect: pos => {}, // selezione di un altro colore, OBBL
 *   pos: 1, // posizione del colore, OBBL
 *   set: set, // set normalizzato, OBBL
 * });
 */
export function buildColorEditor({ onChange, onClose, onSelect, pos, set }) {
  const isBase = pos === 0;
  const isMid = !Number.isInteger(pos);
  let title, preview, contrasts, tuning, nameInput, lighterBtn, darkerBtn;
  /** @type {Object[]} */
  let currentColors = [];

  const setTweak = (key, value) => {
    const tweak = { h: 0, l: 0, name: '', s: 0, ...set.tweaks[pos], [key]: value };
    if (tweak.name || tweak.h || tweak.l || tweak.s) {
      set.tweaks[pos] = tweak;
    } else {
      delete set.tweaks[pos];
    }
    onChange();
  };

  /* direction: -1 = verso i chiari, 1 = verso gli scuri */
  const addMid = direction => {
    const index = currentColors.findIndex(color => color.pos === pos);
    const midPos = getMidPosition(pos, currentColors[index + direction].pos);
    if (midPos === null) {
      notify('Tra questi due colori non è possibile aggiungere altri intermedi.', 'info');
      return;
    }
    set.mids.push(midPos);
    onSelect(midPos);
  };

  const buildTuning = () => domBuilder([
    rangeField({
      label: 'Tinta', min: -180, max: 180, unit: '°', value: set.tweaks[pos]?.h ?? 0,
      onInput: value => setTweak('h', value)
    }),
    rangeField({
      label: 'Saturazione', min: -100, max: 100, unit: '%', value: set.tweaks[pos]?.s ?? 0,
      onInput: value => setTweak('s', value)
    }),
    rangeField({
      label: 'Luminosità', min: -50, max: 50, unit: '%', value: set.tweaks[pos]?.l ?? 0,
      onInput: value => setTweak('l', value)
    })
  ], tuning, { emptyParent: true });

  const element = domBuilder([{
    className: styles.editor,
    children: [
      {
        className: styles.cardHeader,
        children: [
          { tag: 'h3', callback: el => { title = el; } },
          button('Chiudi', onClose)
        ]
      },
      {
        className: styles.editorGrid,
        children: [
          {
            children: [
              { className: styles.preview, callback: el => { preview = el; } },
              copyButton('Copia il codice', () => preview.textContent),
              ...(isBase
                ? [{ tag: 'p', className: styles.note, content: 'Il nome e il colore base si modificano nelle impostazioni del set.' }]
                : [field({
                  attrs: { maxlength: 40 },
                  help: 'Lasciare vuoto per usare il nome automatico.',
                  label: 'Nome del colore',
                  onInput: value => setTweak('name', value.trim()),
                  value: set.tweaks[pos]?.name ?? ''
                })])
            ]
          },
          { condition: !isBase, callback: el => { tuning = el; } },
          {
            className: styles.editorActions,
            children: [
              button('Aggiungi intermedio più chiaro', () => addMid(-1), { callback: el => { lighterBtn = el; } }),
              button('Aggiungi intermedio più scuro', () => addMid(1), { callback: el => { darkerBtn = el; } }),
              ...(isBase ? [] : [button('Azzera la regolazione', () => {
                const name = set.tweaks[pos]?.name;
                delete set.tweaks[pos];
                if (name) {
                  setTweak('name', name);
                } else {
                  onChange();
                }
                buildTuning();
              })]),
              ...(isMid ? [button('Elimina intermedio', () => {
                const index = currentColors.findIndex(color => color.pos === pos);
                const nextPos = currentColors[index - 1].pos;
                set.mids = set.mids.filter(item => item !== pos);
                delete set.tweaks[pos];
                onSelect(nextPos);
              })] : [])
            ]
          }
        ]
      },
      { className: 'table-responsive', callback: el => { contrasts = el; } }
    ]
  }]);

  nameInput = element.querySelector('input[type="text"]');
  if (!isBase) {
    buildTuning();
  }

  const update = (colors, compare, backgrounds) => {
    currentColors = colors;
    const index = colors.findIndex(color => color.pos === pos);
    const { autoName, hex, name } = colors[index];

    title.textContent = `Colore ${name}`;
    preview.style.backgroundColor = hex;
    preview.style.color = wcagContrast(hex, '#ffffff') >= wcagContrast(hex, '#000000') ? '#ffffff' : '#000000';
    preview.textContent = hex;
    nameInput?.setAttribute('placeholder', autoName);
    lighterBtn.disabled = index === 0;
    darkerBtn.disabled = index === colors.length - 1;

    const pairs = [
      ...backgrounds.map(background => ({ background, color: background, foreground: hex, label: 'Colore su sfondo' })),
      ...compare.map(text => ({ background: hex, color: text, foreground: text, label: 'Sul colore, testo' }))
    ];

    domBuilder([{
      tag: 'table',
      className: `table ${styles.contrastTable}`,
      children: [
        { tag: 'caption', content: 'Contrasto con gli sfondi e con i colori del testo. APCA è un valore sperimentale (Lc) e non sostituisce la verifica WCAG 2.' },
        {
          tag: 'thead',
          children: [{
            tag: 'tr',
            children: ['Accostamento', 'WCAG 2', 'Esito', 'APCA']
              .map(content => ({ tag: 'th', attrs: { scope: 'col' }, content }))
          }]
        },
        {
          tag: 'tbody',
          children: pairs.map(({ background, color, foreground, label }) => {
            const ratio = wcagContrast(foreground, background);
            const level = wcagLevel(ratio);
            return {
              tag: 'tr',
              children: [
                {
                  tag: 'th',
                  attrs: { scope: 'row' },
                  children: [
                    { text: `${label} ` },
                    { tag: 'span', className: styles.dot, attrs: { style: `background-color: ${color}`, 'aria-hidden': 'true' } },
                    { text: ` ${color}` }
                  ]
                },
                { tag: 'td', content: `${formatRatio(ratio)}:1` },
                { tag: 'td', content: textNode(`${level.label} (${level.description})`) },
                { tag: 'td', content: `Lc ${Math.round(apcaContrast(foreground, background))}` }
              ]
            };
          })
        }
      ]
    }], contrasts, { emptyParent: true });
  };

  return { element, update };
}

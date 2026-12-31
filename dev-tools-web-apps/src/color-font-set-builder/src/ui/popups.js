import { domBuilder, escapeHTML, modalPopup, randomId } from '@minimoSrc/index.js';
import { DEFAULT_DIGITS, DEFAULT_FG_SUFFIX, EXPORT_FORMATS, exportProject, MAX_DIGITS } from '../core/exporters.js';
import { button, checkField, confirmAction, copyButton, downloadFile, field, formatDate, textNode } from './helpers.js';
import * as styles from './app.module.css';

/**
 * @typedef {Object} ProjectEntry
 * @property {boolean} isCurrent - true se è il progetto aperto
 * @property {boolean} isDraft - true per la bozza (progetto non salvato)
 * @property {Object} project
 */

/**
 * Elenco dei progetti presenti nel browser.
 * @param {Object} params
 * @param {() => ProjectEntry[]} params.getEntries
 * @param {(entry: ProjectEntry) => void} params.onOpen
 * @param {(entry: ProjectEntry) => void} params.onRemove - rimuove il progetto dallo storage
 * @param {HTMLElement} params.triggerElement
 * @returns {void}
 */
export function openProjectsPopup({ getEntries, onOpen, onRemove, triggerElement }) {
  const list = document.createElement('div');

  const renderList = () => {
    const entries = getEntries();
    domBuilder([
      { tag: 'p', condition: !entries.length, content: 'Non ci sono progetti salvati in questo browser.' },
      {
        tag: 'ul',
        className: styles.projects,
        condition: entries.length > 0,
        children: entries.map(entry => {
          const { isCurrent, isDraft, project } = entry;
          const notes = [isDraft && 'non salvato', isCurrent && 'aperto'].filter(Boolean).join(', ');
          return {
            tag: 'li',
            children: [
              {
                className: styles.projectInfo,
                children: [
                  { tag: 'strong', content: textNode(project.name + (notes ? ` (${notes})` : '')) },
                  { tag: 'p', condition: Boolean(project.description), content: textNode(project.description) },
                  {
                    className: styles.projectColors,
                    attrs: { 'aria-hidden': 'true' },
                    children: project.sets.map(({ base }) => ({
                      tag: 'span', className: styles.dot, attrs: { style: `background-color: ${base}` }
                    }))
                  },
                  { tag: 'small', content: `Creato: ${formatDate(project.createdAt)}. Modificato: ${formatDate(project.updatedAt)}.` }
                ]
              },
              {
                className: styles.actions,
                children: [
                  button('Apri', () => {
                    dialog.close();
                    onOpen(entry);
                  }, { attrs: { 'aria-label': `Apri ${project.name}` }, className: 'btn-primary' }),
                  button('Elimina', async () => {
                    if (await confirmAction('Eliminare il progetto?', `Il progetto <strong>${escapeHTML(project.name)}</strong> sarà eliminato da questo browser. L'operazione non è reversibile.`, 'Elimina')) {
                      onRemove(entry);
                      renderList();
                    }
                  }, { attrs: { 'aria-label': `Elimina ${project.name}` } })
                ]
              }
            ]
          };
        })
      }
    ], list, { emptyParent: true });
  };

  renderList();
  const dialog = modalPopup({
    content: list,
    dialogWidth: 'min(48rem, 94vw)',
    headerContent: 'Progetti salvati',
    triggerElement
  });
}

/**
 * Richiesta del nome per il primo salvataggio di un progetto.
 * @param {string} name - nome proposto
 * @param {HTMLElement} triggerElement
 * @returns {Promise<string | null>} `null` se l'operazione è annullata
 */
export function askProjectName(name, triggerElement) {
  return new Promise(resolve => {
    let currentName = name;
    let result = null;

    const dialog = modalPopup({
      dialogMinHeight: '0',
      dialogWidth: 'min(32rem, 94vw)',
      headerContent: 'Salva il progetto',
      triggerElement,
      content: [{
        tag: 'form',
        children: [
          field({
            attrs: { maxlength: 100, required: true, pattern: '.*\\S.*', title: 'Indicare un nome', autocomplete: 'off' },
            label: 'Nome del progetto',
            onInput: value => { currentName = value; },
            value: name
          }),
          {
            className: styles.actions,
            children: [
              button('Salva', () => {}, { attrs: { type: 'submit' }, className: 'btn-primary' }),
              button('Annulla', () => dialog.close())
            ]
          }
        ],
        callback: el => el.addEventListener('submit', event => {
          event.preventDefault();
          result = currentName.trim();
          dialog.close();
        })
      }]
    });
    dialog.querySelector('input').focus();
    dialog.addEventListener('close', () => resolve(result), { once: true });
  });
}

/**
 * Esportazione dei colori.
 * @param {Object} project
 * @param {HTMLElement} triggerElement
 * @returns {void}
 */
export function openExportPopup(project, triggerElement) {
  const name = randomId();
  let format = EXPORT_FORMATS[0].key;
  let includeFg = false;
  let includeRoot = true;
  let fgSuffix = DEFAULT_FG_SUFFIX;
  let hasDigits = false;
  let digits = DEFAULT_DIGITS;
  let fgFields, output, rootInput, status, toggleBtn;
  const selectedIds = new Set(project.sets.map(({ id }) => id));
  const setInputs = [];
  const actionBtns = [];

  const isAllSelected = () => selectedIds.size === project.sets.length;
  const getResult = () => exportProject(project, format, {
    digits: hasDigits ? digits : null, fgSuffix, includeFg, includeRoot, setIds: [...selectedIds]
  });
  const update = () => {
    output.value = getResult().content;
    const { hasFg, hasRoot } = EXPORT_FORMATS.find(({ key }) => key === format);
    fgFields.querySelectorAll('input').forEach(el => { el.disabled = !hasFg; });
    rootInput.disabled = !hasRoot;
    actionBtns.forEach(btn => { btn.disabled = !selectedIds.size; });
    status.textContent = selectedIds.size ? '' : 'Seleziona almeno un set';
    if (toggleBtn) {
      toggleBtn.textContent = isAllSelected() ? 'Deseleziona tutti' : 'Seleziona tutti';
    }
  };
  const toggleSet = (id, isSelected) => selectedIds[isSelected ? 'add' : 'delete'](id);

  const content = domBuilder([{
    children: [
      {
        tag: 'fieldset',
        className: styles.formats,
        children: [
          { tag: 'legend', content: 'Formato' },
          ...EXPORT_FORMATS.map(({ key, label }) => ({
            className: `form-check ${styles.check}`,
            children: [
              {
                tag: 'input',
                id: `${name}-${key}`,
                className: 'form-check-input',
                attrs: { type: 'radio', name, value: key },
                callback: el => {
                  el.checked = key === format;
                  el.addEventListener('change', () => { format = key; update(); });
                }
              },
              { tag: 'label', className: 'form-label', attrs: { for: `${name}-${key}` }, content: label }
            ]
          }))
        ]
      },
      {
        tag: 'fieldset',
        className: `${styles.formats} ${styles.exportSets}`,
        condition: project.sets.length > 1,
        children: [
          { tag: 'legend', content: 'Set da esportare' },
          ...project.sets.map(({ id, name: setName }) => checkField(textNode(setName), true, checked => {
            toggleSet(id, checked);
            update();
          }, el => { setInputs.push(el); })),
          button('Deseleziona tutti', () => {
            const isSelected = !isAllSelected();
            project.sets.forEach(({ id }) => toggleSet(id, isSelected));
            setInputs.forEach(el => { el.checked = isSelected; });
            update();
          }, { callback: el => { toggleBtn = el; } })
        ]
      },
      { tag: 'p', className: styles.exportStatus, attrs: { role: 'status' }, callback: el => { status = el; } },
      checkField('Racchiudi le custom properties in <code>:root</code>', includeRoot, checked => {
        includeRoot = checked;
        update();
      }, el => { rootInput = el; }),
      {
        className: styles.exportOption,
        callback: el => { fgFields = el; },
        children: [
          checkField('Aggiungi il colore del testo per ogni colore', includeFg, checked => {
            includeFg = checked;
            update();
          }),
          field({
            attrs: { autocomplete: 'off', maxlength: 40, spellcheck: 'false' },
            label: 'Suffisso',
            onInput: value => { fgSuffix = value; update(); },
            value: fgSuffix
          })
        ]
      },
      {
        className: styles.exportOption,
        children: [
          checkField('Usa un numero fisso di cifre nei nomi numerici (es. 050)', hasDigits, checked => {
            hasDigits = checked;
            update();
          }),
          field({
            attrs: { min: 2, max: MAX_DIGITS, step: 1 },
            label: 'Cifre',
            onInput: value => { digits = value; update(); },
            type: 'number',
            value: digits
          })
        ]
      },
      {
        tag: 'textarea',
        className: `form-control ${styles.code}`,
        attrs: { readonly: true, rows: 16, spellcheck: 'false', 'aria-label': 'Codice esportato' },
        callback: el => { output = el; }
      },
      {
        className: styles.actions,
        children: [
          button('Scarica il file', () => {
            const { content: text, filename, mime } = getResult();
            downloadFile(text, filename, mime);
          }, { callback: el => { actionBtns.push(el); }, className: 'btn-primary' }),
          copyButton('Copia', () => output.value, undefined, el => { actionBtns.push(el); })
        ]
      }
    ]
  }]);

  update();
  modalPopup({ content, dialogWidth: 'min(52rem, 94vw)', headerContent: 'Esporta i colori', triggerElement });
}

/**
 * Scelta da effettuare quando il progetto caricato da file esiste già nello storage.
 * @param {Object} stored - progetto nello storage
 * @param {Object} loaded - progetto letto dal file
 * @returns {Promise<{action: 'replace'} | {action: 'keep', storedName: string, loadedName: string} | null>}
 *   `null` se l'operazione è annullata
 */
export function askImportConflict(stored, loaded) {
  return new Promise(resolve => {
    let result = null;
    let storedName = stored.name;
    let loadedName = `${loaded.name} (caricato)`;

    const finish = value => {
      result = value;
      dialog.close();
    };

    const describe = (label, { name, updatedAt }) => ({
      tag: 'li', content: textNode(`${label}: ${name}, modificato ${formatDate(updatedAt)}`)
    });

    const dialog = modalPopup({
      dialogWidth: 'min(40rem, 94vw)',
      headerContent: 'Il progetto esiste già',
      content: [
        { tag: 'p', content: 'Il progetto contenuto nel file è già salvato in questo browser. È possibile sostituirlo oppure mantenerli entrambi, modificandone i nomi.' },
        { tag: 'ul', children: [describe('Nel browser', stored), describe('Nel file', loaded)] },
        field({
          attrs: { maxlength: 100 }, label: 'Nome del progetto nel browser',
          onInput: value => { storedName = value.trim() || stored.name; }, value: storedName
        }),
        field({
          attrs: { maxlength: 100 }, label: 'Nome del progetto nel file',
          onInput: value => { loadedName = value.trim() || loaded.name; }, value: loadedName
        }),
        {
          className: styles.actions,
          children: [
            button('Mantieni entrambi', () => finish({ action: 'keep', loadedName, storedName }), { className: 'btn-primary' }),
            button('Sostituisci quello nel browser', () => finish({ action: 'replace' })),
            button('Annulla', () => finish(null))
          ]
        }
      ]
    });
    dialog.addEventListener('close', () => resolve(result), { once: true });
  });
}

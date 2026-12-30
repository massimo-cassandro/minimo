import { domBuilder, escapeHTML, modalPopup, randomId } from '@minimoSrc/index.js';
import { EXPORT_FORMATS, exportProject } from '../core/exporters.js';
import { listProjects } from '../core/storage.js';
import { button, checkField, confirmAction, copyButton, downloadFile, field, formatDate, textNode } from './helpers.js';
import * as styles from './app.module.css';

/**
 * Elenco dei progetti salvati nel browser.
 * @param {Object} params
 * @param {string} params.currentId - id del progetto aperto
 * @param {(id: string) => void} params.onOpen
 * @param {(id: string) => void} params.onRemove - rimuove il progetto dallo storage
 * @param {HTMLElement} params.triggerElement
 * @returns {void}
 */
export function openProjectsPopup({ currentId, onOpen, onRemove, triggerElement }) {
  const list = document.createElement('div');

  const renderList = () => {
    const projects = listProjects();
    domBuilder([
      { tag: 'p', condition: !projects.length, content: 'Non ci sono progetti salvati in questo browser.' },
      {
        tag: 'ul',
        className: styles.projects,
        condition: projects.length > 0,
        children: projects.map(project => ({
          tag: 'li',
          children: [
            {
              className: styles.projectInfo,
              children: [
                { tag: 'strong', content: textNode(project.name + (project.id === currentId ? ' (aperto)' : '')) },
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
                  onOpen(project.id);
                }, { attrs: { 'aria-label': `Apri ${project.name}` }, className: 'btn-primary' }),
                button('Elimina', async () => {
                  if (await confirmAction('Eliminare il progetto?', `Il progetto <strong>${escapeHTML(project.name)}</strong> sarà eliminato da questo browser. L'operazione non è reversibile.`, 'Elimina')) {
                    onRemove(project.id);
                    renderList();
                  }
                }, { attrs: { 'aria-label': `Elimina ${project.name}` } })
              ]
            }
          ]
        }))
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
 * Esportazione dei colori.
 * @param {Object} project
 * @param {HTMLElement} triggerElement
 * @returns {void}
 */
export function openExportPopup(project, triggerElement) {
  const name = randomId();
  let format = EXPORT_FORMATS[0].key;
  let includeFg = false;
  let output;

  const getResult = () => exportProject(project, format, includeFg);
  const update = () => { output.value = getResult().content; };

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
      checkField('Aggiungi il colore del testo per ogni colore (-fg, bianco o nero; non incluso in SVG)', includeFg, checked => {
        includeFg = checked;
        update();
      }),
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
          }, { className: 'btn-primary' }),
          copyButton('Copia', () => output.value)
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

import { domBuilder, randomId } from '@minimoSrc/index.js';
import { MAX_BACKGROUNDS, normalizeProject, normalizeSet, parseProjectFile } from '../core/project.js';
import { getProject, listProjects, removeProject, saveProject } from '../core/storage.js';
import { toIdent } from '../core/exporters.js';
import { colorField } from './color-field.js';
import { button, checkField, confirmAction, downloadFile, field, formatDate, notify } from './helpers.js';
import { askImportConflict, openExportPopup, openProjectsPopup } from './popups.js';
import { createSetCard } from './set-card.js';
import * as styles from './app.module.css';

const SAVE_DELAY = 500; // ms

/* colori base proposti per i nuovi set, a rotazione */
const BASE_COLORS = ['#2f6fde', '#c2417c', '#2d8a5f', '#b8651b', '#6b6f76'];

/**
 * Avvia l'applicazione.
 * @param {HTMLElement} root
 * @returns {void}
 */
export function initApp(root) {
  let project = normalizeProject();
  let isDirty = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let saveTimer;
  /** @type {{element: HTMLElement, update: () => void}[]} */
  let cards = [];
  let main, setsWrapper, compareList, backgroundList, status, projectsBtn, saveBtn, fileInput;

  const updateStatus = () => {
    projectsBtn.textContent = `Progetti salvati (${listProjects().length})`;
    saveBtn.disabled = !isDirty;
    status.textContent = isDirty
      ? 'Modifiche non salvate'
      : getProject(project.id) ? `Salvato nel browser: ${formatDate(project.updatedAt)}` : 'Progetto non ancora salvato';
  };

  const save = () => {
    clearTimeout(saveTimer);
    if (saveProject(project)) {
      isDirty = false;
    } else {
      notify('Salvataggio nel browser non riuscito: scaricare il file del progetto per non perdere le modifiche.', 'danger');
    }
    updateStatus();
  };

  const onChange = () => {
    isDirty = true;
    project.updatedAt = new Date().toISOString();
    clearTimeout(saveTimer);
    if (project.autosave) {
      saveTimer = setTimeout(save, SAVE_DELAY);
    }
    updateStatus();
  };

  /* da chiamare prima di abbandonare il progetto corrente: false se l'utente annulla */
  const canLeave = async () => {
    if (isDirty && project.autosave) {
      save();
    }
    return !isDirty || await confirmAction(
      'Modifiche non salvate', 'Le modifiche al progetto corrente andranno perse.', 'Continua senza salvare'
    );
  };

  const openProject = newProject => {
    clearTimeout(saveTimer);
    project = newProject;
    isDirty = false;
    renderProject();
    updateStatus();
  };

  // =>> set
  const renderSets = () => {
    cards = project.sets.map((set, index) => createSetCard({
      getBackgrounds: () => project.backgrounds,
      getCompare: () => project.compare,
      onChange,
      onDuplicate: () => addSet({ ...structuredClone(set), id: null, name: `${set.name}-copia` }, index + 1),
      onRemove: () => {
        project.sets.splice(index, 1);
        if (!project.sets.length) {
          project.sets.push(normalizeSet());
        }
        renderSets();
        onChange();
      },
      set
    }));
    setsWrapper.replaceChildren(...cards.map(({ element }) => element));
  };

  const addSet = (data, index = project.sets.length) => {
    project.sets.splice(index, 0, normalizeSet(data));
    renderSets();
    onChange();
    const { element } = cards[index];
    element.querySelector('input[type="text"]')?.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'start' });
  };

  const addNewSet = () => {
    const names = project.sets.map(({ name }) => name);
    addSet({
      base: BASE_COLORS[project.sets.length % BASE_COLORS.length],
      name: ['primary', 'secondary', 'accent', 'neutral'].find(name => !names.includes(name)) ?? `set-${names.length + 1}`
    });
  };

  // =>> colori di sfondo
  const updateBackgrounds = () => {
    cards.forEach(card => card.update());
    onChange();
  };

  function renderBackgrounds() {
    const { backgrounds } = project;
    domBuilder([
      ...backgrounds.map((hex, index) => colorField(
        backgrounds.length > 1 ? `Sfondo ${index + 1}` : 'Sfondo',
        hex,
        value => { backgrounds[index] = value; updateBackgrounds(); }
      )),
      button(
        backgrounds.length < MAX_BACKGROUNDS ? 'Aggiungi un secondo sfondo' : 'Rimuovi il secondo sfondo',
        () => {
          if (backgrounds.length < MAX_BACKGROUNDS) {
            backgrounds.push(backgrounds[0] === '#000000' ? '#ffffff' : '#000000');
          } else {
            backgrounds.pop();
          }
          renderBackgrounds();
          backgroundList.querySelector('button').focus();
          updateBackgrounds();
        }
      )
    ], backgroundList, { emptyParent: true });
  }

  const buildBackgrounds = () => ({
    tag: 'section',
    className: styles.card,
    attrs: { 'aria-labelledby': 'backgrounds-title' },
    children: [
      { tag: 'h2', id: 'backgrounds-title', content: 'Colori di sfondo' },
      { tag: 'p', className: styles.note, content: 'I colori dei set sono verificati come primo piano (testo, icone, riquadri) su questi sfondi.' },
      { callback: el => { backgroundList = el; } }
    ]
  });

  // =>> colori del testo
  const updateCompare = () => {
    renderCompare();
    cards.forEach(card => card.update());
    onChange();
  };

  function renderCompare() {
    domBuilder(project.compare.map(hex => ({
      tag: 'li',
      children: [
        { tag: 'span', className: styles.dot, attrs: { style: `background-color: ${hex}`, 'aria-hidden': 'true' } },
        { tag: 'span', content: hex },
        {
          tag: 'button',
          className: 'btn-close',
          attrs: { type: 'button', 'aria-label': `Rimuovi ${hex} dai colori del testo` },
          callback: el => el.addEventListener('click', () => {
            project.compare = project.compare.filter(item => item !== hex);
            updateCompare();
            main.querySelector('[data-add-compare]')?.focus();
          })
        }
      ]
    })), compareList, { emptyParent: true });
  }

  const buildCompare = () => {
    let newColor = '#808080';
    return {
      tag: 'section',
      className: styles.card,
      attrs: { 'aria-labelledby': 'compare-title' },
      children: [
        { tag: 'h2', id: 'compare-title', content: 'Colori del testo' },
        { tag: 'p', className: styles.note, content: 'I colori dei set sono verificati come sfondo di testi con questi colori.' },
        { tag: 'ul', className: styles.compareList, callback: el => { compareList = el; } },
        {
          className: styles.compareForm,
          children: [
            colorField('Nuovo colore', newColor, hex => { newColor = hex; }),
            button('Aggiungi', () => {
              if (project.compare.includes(newColor)) {
                notify('Il colore è già presente tra quelli del testo.', 'info');
                return;
              }
              project.compare.push(newColor);
              updateCompare();
            }, { attrs: { 'data-add-compare': '' } })
          ]
        }
      ]
    };
  };

  // =>> progetto
  function renderProject() {
    domBuilder([
      {
        className: styles.top,
        children: [
          {
            tag: 'section',
            className: styles.card,
            attrs: { 'aria-labelledby': 'project-title' },
            children: [
              { tag: 'h2', id: 'project-title', content: 'Progetto' },
              field({
                attrs: { maxlength: 100 },
                label: 'Nome del progetto',
                onInput: value => { project.name = value.trim() || 'Nuovo progetto'; onChange(); },
                value: project.name
              }),
              field({
                attrs: { maxlength: 1000 },
                label: 'Descrizione (facoltativa)',
                onInput: value => { project.description = value.trim(); onChange(); },
                value: project.description
              }),
              checkField('Salva automaticamente nel browser', project.autosave, checked => {
                project.autosave = checked;
                // la scelta va ricordata anche nella copia già salvata, senza salvare le altre modifiche
                const stored = getProject(project.id);
                if (stored) {
                  saveProject({ ...stored, autosave: project.autosave });
                }
                if (!checked) {
                  clearTimeout(saveTimer);
                } else if (isDirty) {
                  save();
                }
                updateStatus();
              }),
              { tag: 'p', className: styles.note, content: `Creato: ${formatDate(project.createdAt)}. Id: ${project.id}` }
            ]
          },
          buildBackgrounds(),
          buildCompare()
        ]
      },
      { className: styles.sets, callback: el => { setsWrapper = el; } },
      button('Aggiungi un set di colori', addNewSet, { className: 'btn-primary' })
    ], main, { emptyParent: true });

    renderBackgrounds();
    renderCompare();
    renderSets();
  }

  // =>> file di configurazione
  const loadFile = async file => {
    let loaded;
    try {
      loaded = parseProjectFile(await file.text());
    } catch (error) {
      notify(error.message, 'danger');
      return;
    }

    if (!await canLeave()) {
      return;
    }

    const stored = getProject(loaded.id);
    if (stored) {
      const choice = await askImportConflict(stored, loaded);
      if (!choice) {
        return;
      }
      if (choice.action === 'keep') {
        saveProject({ ...stored, name: choice.storedName });
        loaded.id = randomId();
        loaded.name = choice.loadedName;
      }
    }

    openProject(loaded);
    // con il salvataggio automatico disattivato si salva solo per sostituire una copia già presente
    if (loaded.autosave || stored) {
      save();
    }
  };

  // =>> layout
  domBuilder([
    {
      tag: 'header',
      className: styles.header,
      children: [
        { tag: 'h1', content: 'Color Set Builder' },
        {
          className: styles.actions,
          children: [
            button('Progetti salvati', () => openProjectsPopup({
              currentId: project.id,
              onOpen: async id => {
                const selected = await canLeave() ? getProject(id) : null;
                if (selected) {
                  openProject(selected);
                }
              },
              onRemove: id => {
                removeProject(id);
                if (id === project.id) {
                  // il progetto aperto resta sulla pagina, ma non è più salvato
                  clearTimeout(saveTimer);
                  isDirty = true;
                }
                updateStatus();
              },
              triggerElement: projectsBtn
            }), { callback: el => { projectsBtn = el; } }),
            button('Nuovo progetto', async () => {
              if (await canLeave()) {
                openProject(normalizeProject());
              }
            }),
            button('Salva nel browser', save, { callback: el => { saveBtn = el; } }),
            button('Scarica progetto', () => downloadFile(
              JSON.stringify(project, null, 2), `${toIdent(project.name, 'progetto')}.color-set.json`, 'application/json'
            )),
            button('Carica progetto', () => fileInput.click()),
            {
              tag: 'input',
              attrs: { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'File del progetto' },
              callback: el => {
                fileInput = el;
                el.addEventListener('change', async () => {
                  const [file] = el.files;
                  if (file) {
                    await loadFile(file);
                  }
                  el.value = ''; // permette di ricaricare lo stesso file
                });
              }
            },
            button('Esporta colori', event => openExportPopup(project, event.currentTarget), { className: 'btn-primary' })
          ]
        },
        { tag: 'p', className: styles.note, callback: el => { status = el; } }
      ]
    },
    { tag: 'main', className: styles.main, callback: el => { main = el; } }
  ], root, { emptyParent: true });

  openProject(project);

  // la modifica più recente potrebbe essere ancora in attesa del salvataggio automatico
  window.addEventListener('pagehide', () => {
    if (isDirty && project.autosave) {
      saveProject(project);
    }
  });
  window.addEventListener('beforeunload', event => {
    if (isDirty && !project.autosave) {
      event.preventDefault();
    }
  });
}

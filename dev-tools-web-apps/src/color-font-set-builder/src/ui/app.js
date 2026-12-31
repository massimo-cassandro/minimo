import { domBuilder, randomId } from '@minimoSrc/index.js';
import { DEFAULT_NAME, MAX_BACKGROUNDS, normalizeProject, normalizeSet, parseProjectFile } from '../core/project.js';
import {
  getDraft, getLastProject, getProject, listProjects, removeDraft, removeProject, saveDraft, saveProject, setCurrentId
} from '../core/storage.js';
import { getFormatter, NOTATIONS } from '../core/notation.js';
import { toIdent } from '../core/exporters.js';
import { colorField } from './color-field.js';
import { openCssImportPopup } from './css-import-popup.js';
import { button, checkField, confirmAction, downloadFile, field, formatDate, notify, selectField } from './helpers.js';
import { askImportConflict, askProjectName, openExportPopup, openProjectsPopup } from './popups.js';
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
  /* bozza: progetto non ancora salvato dall'utente, conservato comunque nel browser a ogni modifica */
  let isDraft = true;
  let isDirty = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let saveTimer;
  /** @type {{element: HTMLElement, update: () => void}[]} */
  let cards = [];
  let main, setsWrapper, compareList, backgroundList, status, projectsBtn, saveBtn, fileInput, nameInput, autosaveInput, projectInfo;

  const updateStatus = () => {
    projectsBtn.textContent = `Progetti salvati (${listProjects().length})`;
    saveBtn.disabled = !isDraft && !isDirty;
    autosaveInput.disabled = isDraft;
    projectInfo.textContent = `Creato: ${formatDate(project.createdAt)}.${isDraft ? '' : ` Id: ${project.id}`}`;
    if (isDraft) {
      status.textContent = 'Progetto non salvato: resta in questo browser finché non se ne crea o carica un altro';
    } else {
      status.textContent = isDirty ? 'Modifiche non salvate' : `Progetto salvato: ${formatDate(project.updatedAt)}`;
    }
  };

  const isAutosaved = () => isDraft || project.autosave;

  /* registra nello storage lo stato corrente, come bozza o come progetto salvato */
  const store = () => {
    clearTimeout(saveTimer);
    const isStored = isDraft ? saveDraft(project) : saveProject(project);
    if (isStored) {
      isDirty = false;
    } else {
      notify('Salvataggio nel browser non riuscito: scaricare il file del progetto per non perdere le modifiche.', 'danger');
    }
    updateStatus();
    return isStored;
  };

  /* salvataggio richiesto dall'utente: la bozza diventa un progetto, con nome e id propri */
  const save = async () => {
    if (!isDraft) {
      store();
      return;
    }
    const name = await askProjectName(project.name === DEFAULT_NAME ? '' : project.name, saveBtn);
    if (!name) {
      return;
    }
    const previous = { id: project.id, name: project.name };
    Object.assign(project, { id: randomId(), name, updatedAt: new Date().toISOString() });
    isDraft = false;
    if (store()) {
      removeDraft();
      setCurrentId(project.id);
      nameInput.value = name;
    } else {
      Object.assign(project, previous);
      isDraft = true;
      updateStatus();
    }
  };

  const onChange = () => {
    isDirty = true;
    project.updatedAt = new Date().toISOString();
    clearTimeout(saveTimer);
    if (isAutosaved()) {
      saveTimer = setTimeout(store, SAVE_DELAY);
    }
    updateStatus();
  };

  /*
    da chiamare prima di aprire un progetto dall'elenco: false se l'utente annulla. La bozza non richiede
    conferme, perché resta nello storage e si può riaprire dall'elenco dei progetti
  */
  const canLeave = async () => {
    if (isDirty && isAutosaved()) {
      store();
    }
    return !isDirty || await confirmAction(
      'Modifiche non salvate', 'Le modifiche al progetto corrente andranno perdute.', 'Continua senza salvare'
    );
  };

  const openProject = (newProject, isNewDraft = false) => {
    clearTimeout(saveTimer);
    project = newProject;
    isDraft = isNewDraft;
    isDirty = false;
    setCurrentId(isDraft ? null : project.id);
    renderProject();
    updateStatus();
  };

  /* il nuovo progetto sostituisce subito l'eventuale bozza presente nello storage */
  const startNewProject = () => {
    openProject(normalizeProject(), true);
    store();
  };

  /*
    conferma richiesta prima di sostituire il progetto corrente con uno nuovo o caricato da file:
    false se l'utente annulla
  */
  const canReplace = async (title, okBtnText, isNew) => {
    let message = null;
    if (isDraft) {
      message = 'Il progetto corrente non è stato salvato: sarà sostituito e i suoi dati andranno perduti.';
    } else if (!project.autosave) {
      message = 'Il salvataggio automatico è disattivato: le eventuali modifiche non salvate del progetto corrente andranno perdute.';
    } else if (isNew && getDraft()) {
      // un nuovo progetto occupa il posto della bozza, anche se non è quella aperta
      message = 'Nel browser è presente un altro progetto non salvato: sarà sostituito da quello nuovo e i suoi dati andranno perduti.';
    }

    if (message && !await confirmAction(title, message, okBtnText)) {
      return false;
    }
    if (isDirty && !isDraft && project.autosave) {
      store();
    }
    return true;
  };

  const requestNewProject = async () => {
    if (await canReplace('Creare un nuovo progetto?', 'Nuovo progetto', true)) {
      startNewProject();
    }
  };

  /* le serie importate da un css formano un nuovo progetto non salvato: false se l'utente annulla */
  const importSets = async sets => {
    if (!await canReplace('Creare un nuovo progetto?', 'Nuovo progetto', true)) {
      return false;
    }
    openProject(normalizeProject({ sets }), true);
    store();
    return true;
  };

  // =>> set
  const renderSets = () => {
    cards = project.sets.map((set, index) => createSetCard({
      format: getFormatter(project.notation),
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
        value => { backgrounds[index] = value; updateBackgrounds(); },
        getFormatter(project.notation)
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
    const format = getFormatter(project.notation);
    domBuilder(project.compare.map(hex => ({
      tag: 'li',
      children: [
        { tag: 'span', className: styles.dot, attrs: { style: `background-color: ${hex}`, 'aria-hidden': 'true' } },
        { tag: 'span', content: format(hex) },
        {
          tag: 'button',
          className: 'btn-close',
          attrs: { type: 'button', 'aria-label': `Rimuovi ${format(hex)} dai colori del testo` },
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
            colorField('Nuovo colore', newColor, hex => { newColor = hex; }, getFormatter(project.notation)),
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
                onInput: value => { project.name = value.trim() || DEFAULT_NAME; onChange(); },
                value: project.name
              }),
              field({
                attrs: { maxlength: 1000 },
                label: 'Descrizione (facoltativa)',
                onInput: value => { project.description = value.trim(); onChange(); },
                value: project.description
              }),
              selectField({
                attrs: { 'data-notation': '' },
                label: 'Notazione dei colori',
                onChange: value => {
                  project.notation = value;
                  renderProject();
                  main.querySelector('[data-notation]').focus();
                  onChange();
                },
                options: NOTATIONS.map(({ key, label }) => ({ label, value: key })),
                value: project.notation
              }),
              checkField('Salva automaticamente modifiche', project.autosave, checked => {
                project.autosave = checked;
                // la scelta va ricordata anche nella copia già salvata, senza salvare le altre modifiche
                const stored = getProject(project.id);
                if (stored) {
                  saveProject({ ...stored, autosave: project.autosave });
                }
                if (!checked) {
                  clearTimeout(saveTimer);
                } else if (isDirty) {
                  store();
                }
                updateStatus();
              }, el => { autosaveInput = el; }),
              { tag: 'p', className: styles.note, callback: el => { projectInfo = el; } }
            ]
          },
          buildBackgrounds(),
          buildCompare()
        ]
      },
      { className: styles.sets, callback: el => { setsWrapper = el; } },
      button('Aggiungi un set di colori', addNewSet, { className: 'btn-primary' })
    ], main, { emptyParent: true });

    nameInput = main.querySelector('input[type="text"]');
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

    if (!await canReplace('Caricare il progetto?', 'Carica progetto', false)) {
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

    // un progetto caricato da file ha già nome e id: diventa subito un progetto salvato
    const isReplacingDraft = isDraft;
    openProject(loaded);
    if (store() && isReplacingDraft) {
      removeDraft();
    }
  };

  // =>> layout
  domBuilder([
    {
      tag: 'header',
      className: styles.header,
      children: [
        { tag: 'h1', content: 'Color & Font Set Builder' },
        {
          className: styles.actions,
          children: [
            button('Progetti salvati', () => openProjectsPopup({
              getEntries: () => {
                const draft = getDraft();
                return [
                  ...(draft ? [{ isCurrent: isDraft, isDraft: true, project: draft }] : []),
                  ...listProjects().map(item => ({
                    isCurrent: !isDraft && item.id === project.id, isDraft: false, project: item
                  }))
                ];
              },
              onOpen: async entry => {
                const selected = await canLeave() ? (entry.isDraft ? getDraft() : getProject(entry.project.id)) : null;
                if (selected) {
                  openProject(selected, entry.isDraft);
                }
              },
              onRemove: entry => {
                if (entry.isDraft) {
                  removeDraft();
                } else {
                  removeProject(entry.project.id);
                }
                if (entry.isCurrent) {
                  // eliminato il progetto aperto: si passa alla bozza, se c'è, o a un nuovo progetto
                  const draft = getDraft();
                  if (draft) {
                    openProject(draft, true);
                  } else {
                    startNewProject();
                  }
                }
                updateStatus();
              },
              triggerElement: projectsBtn
            }), { callback: el => { projectsBtn = el; } }),
            button('Nuovo progetto', requestNewProject),
            button('Salva progetto', save, { callback: el => { saveBtn = el; } }),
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
            button('Importa CSS', event => openCssImportPopup(importSets, event.currentTarget)),
            button('Esporta colori', event => openExportPopup(project, event.currentTarget), { className: 'btn-primary' })
          ]
        },
        { tag: 'p', className: styles.note, callback: el => { status = el; } }
      ]
    },
    { tag: 'main', className: styles.main, callback: el => { main = el; } }
  ], root, { emptyParent: true });

  const last = getLastProject();
  if (last) {
    openProject(last.project, last.isDraft);
  } else {
    startNewProject();
  }

  // la modifica più recente potrebbe essere ancora in attesa del salvataggio automatico
  window.addEventListener('pagehide', () => {
    if (isDirty && isAutosaved()) {
      store();
    }
  });
  window.addEventListener('beforeunload', event => {
    if (isDirty && !isAutosaved()) {
      event.preventDefault();
    }
  });
}

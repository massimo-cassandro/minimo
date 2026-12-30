import { APP_ID, normalizeProject } from './project.js';

/* una chiave per progetto: due schede aperte su progetti diversi non si sovrascrivono a vicenda */
const PREFIX = `${APP_ID}:project:`;
/* bozza: l'unico progetto non ancora salvato dall'utente, sostituito da ogni nuovo progetto */
const DRAFT_KEY = `${APP_ID}:draft`;
/* id dell'ultimo progetto salvato aperto; assente se si lavorava sulla bozza */
const CURRENT_KEY = `${APP_ID}:current`;

const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // spazio esaurito o storage disattivato
  }
};

const remove = key => {
  try {
    localStorage.removeItem(key);
  } catch {
    // storage non disponibile: non c'è nulla da rimuovere
  }
};

const read = key => {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    return data ? normalizeProject(data) : null;
  } catch {
    return null; // storage non disponibile o dati non leggibili
  }
};

/**
 * @param {string} id
 * @returns {Object | null}
 */
export const getProject = id => read(PREFIX + id);

/**
 * Progetti salvati, dal più recente.
 * @returns {Object[]}
 */
export function listProjects() {
  try {
    return Object.keys(localStorage)
      .filter(key => key.startsWith(PREFIX))
      .map(read)
      .filter(Boolean)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

/**
 * @param {Object} project
 * @returns {boolean} false se il salvataggio non è riuscito
 */
export const saveProject = project => write(PREFIX + project.id, JSON.stringify(project));

/**
 * @param {string} id
 * @returns {void}
 */
export const removeProject = id => remove(PREFIX + id);

/** @returns {Object | null} */
export const getDraft = () => read(DRAFT_KEY);

/**
 * @param {Object} project
 * @returns {boolean} false se il salvataggio non è riuscito
 */
export const saveDraft = project => write(DRAFT_KEY, JSON.stringify(project));

/** @returns {void} */
export const removeDraft = () => remove(DRAFT_KEY);

/**
 * Registra il progetto da riaprire al prossimo accesso.
 * @param {string | null} id - id di un progetto salvato, `null` per la bozza
 * @returns {void}
 */
export const setCurrentId = id => {
  if (id === null) {
    remove(CURRENT_KEY);
  } else {
    write(CURRENT_KEY, id);
  }
};

/**
 * Progetto da riaprire all'accesso alla pagina: l'ultimo progetto salvato aperto, altrimenti la
 * bozza, altrimenti il progetto salvato più recente.
 * @returns {{project: Object, isDraft: boolean} | null}
 */
export function getLastProject() {
  let currentId = null;
  try {
    currentId = localStorage.getItem(CURRENT_KEY);
  } catch {
    // storage non disponibile
  }
  const current = currentId ? getProject(currentId) : null;
  const draft = current ? null : getDraft();
  const project = current ?? draft ?? listProjects()[0];
  return project ? { project, isDraft: Boolean(draft) } : null;
}

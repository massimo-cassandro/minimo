import { APP_ID, normalizeProject } from './project.js';

/* una chiave per progetto: due schede aperte su progetti diversi non si sovrascrivono a vicenda */
const PREFIX = `${APP_ID}:project:`;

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
 * @returns {boolean} false se il salvataggio non è riuscito (spazio esaurito, storage disattivato)
 */
export function saveProject(project) {
  try {
    localStorage.setItem(PREFIX + project.id, JSON.stringify(project));
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} id
 * @returns {void}
 */
export function removeProject(id) {
  try {
    localStorage.removeItem(PREFIX + id);
  } catch {
    // storage non disponibile: non c'è nulla da rimuovere
  }
}

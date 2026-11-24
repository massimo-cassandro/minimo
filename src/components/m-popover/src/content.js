import '../../../css/spinner-circle-basic.css';
import * as styles from '../m-popover.module.css';
import { classnames } from '../../../utilities/classnames.js';
import { consoleOnce } from '../../../components-utilities/check-params.js';
import { PREFIX } from './resolve-params.js';

/** @typedef {import('./defaults.js').PopoverParams} PopoverParams */

/**
 * Restituisce il contenuto da un `<template>` o da un elemento (anche indicato con il suo id): il contenuto del
 * `<template>` viene clonato, di un altro elemento vengono clonati i nodi figli.
 *
 * NB: la clonazione duplica anche gli eventuali `id` presenti nel contenuto.
 *
 * @param {string|HTMLElement} template - Id o elemento
 * @param {HTMLElement} trigger - Trigger, mostrato in console in caso di errore
 * @returns {DocumentFragment|null} Il contenuto clonato, o null se l'elemento non esiste
 *
 * @example
 * // <template id="info-12"><strong>Info</strong></template>
 * templateContent('info-12', btn); // → DocumentFragment con <strong>Info</strong>
 */
export function templateContent(template, trigger) {

  const el = typeof template === 'string' ? document.getElementById(template) : template;

  if (!el) {
    consoleOnce('error', `[${PREFIX}] \`template\`: elemento con id "${template}" non trovato`, trigger);
    return null;
  }

  if (el instanceof HTMLTemplateElement) {
    return /** @type {DocumentFragment} */ (el.content.cloneNode(true));
  }

  const fragment = document.createDocumentFragment();
  el.childNodes.forEach(node => fragment.append(node.cloneNode(true)));
  return fragment;
}


/**
 * Inserisce un contenuto già risolto (stringa o nodo) nel contenitore, sostituendo quello presente.
 * I `DocumentFragment` vengono clonati, gli altri nodi vengono spostati (conservando gli eventuali listener).
 *
 * @param {HTMLElement} contentEl - Contenitore del contenuto
 * @param {string|Node} value - Contenuto
 * @param {boolean} html - Se false, la stringa viene inserita come testo
 * @returns {void}
 */
export function renderValue(contentEl, value, html) {
  if (value instanceof DocumentFragment) {
    // un frammento si svuota quando viene inserito: viene inserita una copia, così resta riutilizzabile (es. in cache)
    contentEl.replaceChildren(value.cloneNode(true));
  } else if (value instanceof Node) {
    contentEl.replaceChildren(value);
  } else if (html) {
    contentEl.innerHTML = value;
  } else {
    contentEl.textContent = value;
  }
}


/**
 * Mostra lo spinner di caricamento nel contenitore.
 *
 * @param {HTMLElement} contentEl - Contenitore del contenuto
 * @param {PopoverParams} params - Parametri risolti
 * @returns {void}
 */
export function renderLoading(contentEl, params) {
  const wrapper = document.createElement('div');
  wrapper.className = classnames(styles.loading, params.classes.loading);
  wrapper.setAttribute('role', 'status');

  const spinner = document.createElement('span');
  spinner.className = 'spinner';
  spinner.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.className = styles.visuallyHidden;
  label.textContent = params.labels.loading ?? '';

  wrapper.append(spinner, label);
  contentEl.replaceChildren(wrapper);
}


/**
 * Mostra il messaggio di errore nel contenitore.
 *
 * @param {HTMLElement} contentEl - Contenitore del contenuto
 * @param {PopoverParams} params - Parametri risolti
 * @returns {void}
 */
export function renderError(contentEl, params) {
  const el = document.createElement('div');
  el.className = classnames(styles.error, params.classes.error);
  el.textContent = params.labels.error ?? '';
  contentEl.replaceChildren(el);
}


/**
 * Indica se un valore è un contenuto utilizzabile (stringa non vuota o nodo).
 * @param {*} value
 * @returns {value is string|Node}
 */
export function isValidContent(value) {
  return value instanceof Node || (typeof value === 'string' && value.trim() !== '');
}

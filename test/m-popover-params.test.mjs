/* eslint-disable no-console */
/*
  Test della risoluzione dei parametri di mPopover (src/components/m-popover/src/resolve-params.js) e del valore di
  `position-try-fallbacks` (src/components/m-popover/src/positioning.js).
  Esecuzione: node --test test/

  Il DOM non è disponibile: il trigger è un oggetto fittizio con i soli metodi sugli attributi.
*/

import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Node = class {};
globalThis.HTMLElement = class extends globalThis.Node {};

const { resolveParams, readAttrs } = await import('../src/components/m-popover/src/resolve-params.js');
const { tryFallbacks } = await import('../src/components/m-popover/src/positioning.js');

/**
 * Trigger fittizio con gli attributi indicati.
 * @param {Object<string, string>} attrs
 */
const fakeTrigger = (attrs = {}) => ({
  getAttributeNames: () => Object.keys(attrs),
  getAttribute: name => attrs[name] ?? null,
  hasAttribute: name => name in attrs,
});

/**
 * Esegue `fn` catturando i messaggi di console.error e console.warn.
 * @param {() => *} fn
 */
function captureConsole(fn) {
  const messages = [];
  const { error, warn } = console;
  console.error = msg => messages.push(msg);
  console.warn = msg => messages.push(msg);
  try {
    return { result: fn(), messages };
  } finally {
    console.error = error;
    console.warn = warn;
  }
}


test('type mancante: null ed errore in console', () => {
  const { result, messages } = captureConsole(() => resolveParams(fakeTrigger({ 'data-minimo-popover': 'x' }), {}, {}));
  assert.equal(result, null);
  assert.match(messages[0], /`type` mancante/);
});

test('type non valido: null ed errore in console', () => {
  const { result, messages } = captureConsole(() => resolveParams(fakeTrigger(), { type: 'dropdown' }, {}));
  assert.equal(result, null);
  assert.match(messages[0], /`type` non valido/);
});

test('preset del tipo e contenuto dall\'attributo data-minimo-popover', () => {
  const params = resolveParams(fakeTrigger({ 'data-minimo-popover': 'Testo', 'data-minimo-popover-type': 'tooltip' }), {}, {});
  assert.equal(params.type, 'tooltip');
  assert.equal(params.content, 'Testo');
  assert.equal(params.trigger, 'hover');
  assert.equal(params.placement, 'top');
  assert.deepEqual(params.delay, [200, 100]);
  assert.equal(params.interactive, false);

  const popup = resolveParams(fakeTrigger(), { type: 'popup' }, {});
  assert.equal(popup.trigger, 'click');
  assert.equal(popup.placement, 'bottom');
  assert.equal(popup.interactive, true);
});

test('data-minimo-popover-content ha la precedenza su data-minimo-popover', () => {
  const { params } = readAttrs(fakeTrigger({ 'data-minimo-popover': 'A', 'data-minimo-popover-content': 'B' }));
  assert.equal(params.content, 'B');
});

test('conversione dei valori degli attributi', () => {
  const { params } = readAttrs(fakeTrigger({
    'data-minimo-popover-delay': '0, 100',
    'data-minimo-popover-html': 'false',
    'data-minimo-popover-interactive': '',
    'data-minimo-popover-offset': '20',
    'data-minimo-popover-max-width': '30ch',
    'data-minimo-popover-fallbacks': 'left, bottom',
    'data-minimo-popover-focus-content': 'true',
    'data-minimo-popover-extra-class': 'a b',
  }));
  assert.deepEqual(params.delay, [0, 100]);
  assert.equal(params.html, false);
  assert.equal(params.interactive, true);
  assert.equal(params.offset, 20);
  assert.equal(params.maxWidth, '30ch');
  assert.deepEqual(params.fallbacks, ['left', 'bottom']);
  assert.equal(params.focusContent, true);
  assert.equal(params.extraClass, 'a b');
});

test('attributi non riconosciuti', () => {
  const { unknown } = readAttrs(fakeTrigger({ 'data-minimo-popover-placment': 'left', 'data-other': 'x' }));
  assert.deepEqual(unknown, ['data-minimo-popover-placment']);
});

test('precedenza: opzioni > attributi > setDefaults (tipo) > setDefaults (generici) > preset', () => {
  const projectDefaults = { placement: 'left', delay: 50, offset: 4, tooltip: { delay: 10, offset: 6 } };

  const p1 = resolveParams(fakeTrigger({ 'data-minimo-popover-type': 'tooltip' }), {}, projectDefaults);
  assert.equal(p1.placement, 'left'); // generico
  assert.equal(p1.delay, 10); // del tipo
  assert.equal(p1.offset, 6); // del tipo

  const p2 = resolveParams(fakeTrigger({ 'data-minimo-popover-type': 'tooltip', 'data-minimo-popover-offset': '12' }),
    { offset: 16 }, projectDefaults);
  assert.equal(p2.offset, 16); // opzioni

  const p3 = resolveParams(fakeTrigger({ 'data-minimo-popover-type': 'popup', 'data-minimo-popover-offset': '12' }),
    {}, projectDefaults);
  assert.equal(p3.offset, 12); // attributo
  assert.equal(p3.delay, 50); // generico (le chiavi `tooltip` non valgono per i popup)

  // type dalle opzioni ha la precedenza sull'attributo
  assert.equal(resolveParams(fakeTrigger({ 'data-minimo-popover-type': 'tooltip' }), { type: 'popup' }, {}).type, 'popup');
});

test('classes e labels vengono uniti tra le sorgenti', () => {
  const params = resolveParams(fakeTrigger(), { type: 'popup', labels: { error: 'Errore' } },
    { labels: { loading: 'Attendere' }, classes: { content: 'c' } });
  assert.deepEqual(params.labels, { loading: 'Attendere', error: 'Errore' });
  assert.deepEqual(params.classes, { content: 'c', loading: null, error: null });
});

test('valori non validi: errore in console e default', () => {
  const { result, messages } = captureConsole(() => resolveParams(fakeTrigger(), {
    type: 'tooltip', placement: 'middle', trigger: 'dblclick', delay: -1, fallbacks: ['left', 'centro'], onShow: 'x'
  }, {}));
  assert.equal(result.placement, 'top');
  assert.equal(result.trigger, 'hover');
  assert.deepEqual(result.delay, [200, 100]);
  assert.deepEqual(result.fallbacks, ['left']);
  assert.equal(result.onShow, null);
  assert.equal(messages.length, 5);
});

test('position-try-fallbacks', () => {
  assert.equal(tryFallbacks('flip'), 'flip-block, flip-inline, flip-block flip-inline');
  assert.equal(tryFallbacks('none'), 'none');
  assert.equal(tryFallbacks([]), 'none');
  assert.equal(tryFallbacks(['left', 'bottom-start']), '--ppo-left, --ppo-bottom-start');
});

/*
  Conferme a tasto singolo: Invio / y / Y = sì, n / N = no, ESC = annulla tutto, CTRL-C = interrompe.
*/

import process from 'node:process';
import * as readline from 'node:readline';

import { color } from './utils.mjs';


/**
 * Mostra una domanda e attende un tasto.
 * Richiede un terminale interattivo (`process.stdin.isTTY`).
 *
 * @param {string} question - Testo della domanda
 * @returns {Promise<'yes'|'no'|'abort'>}
 */
export function askKey(question) {
  return new Promise(resolve => {
    const stdin = process.stdin;
    readline.emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();

    process.stdout.write(`${question} ${color.dim('[Invio/y = sì, n = no, ESC = annulla tutto]')} `);

    const onKey = (str, key = {}) => {
      let answer = null;

      if (key.ctrl && key.name === 'c') {
        stdin.setRawMode(false);
        process.stdout.write('\n');
        process.exit(130);
      } else if (key.name === 'return' || key.name === 'enter' || key.name === 'y') {
        answer = 'yes';
      } else if (key.name === 'n') {
        answer = 'no';
      } else if (key.name === 'escape') {
        answer = 'abort';
      }

      if (!answer) {
        return;
      }

      stdin.off('keypress', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write({ yes: color.green('sì'), no: color.yellow('no'), abort: color.red('annullato') }[answer] + '\n');
      resolve(answer);
    };

    stdin.on('keypress', onKey);
  });
}

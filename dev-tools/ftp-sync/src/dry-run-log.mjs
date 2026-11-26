/*
  File di log della simulazione (dry run), in formato markdown: dettaglio delle operazioni che verrebbero
  eseguite, con i percorsi dei file locali come link relativi al file di log (cliccabili nell'editor).
  Viene sovrascritto a ogni simulazione.
*/

import * as fs from 'node:fs';
import * as path from 'node:path';

import { shortenHome } from './utils.mjs';


/** Nome del file di log, creato all'interno di `ftpSyncDir` */
export const DRY_RUN_LOG_FILENAME = 'ftp-sync-dry-run.md';


/**
 * Link markdown a un file o dir locale, relativo alla dir del file di log.
 * @param {string} logDir - Dir del file di log
 * @param {string} abs - Percorso locale assoluto
 * @param {string} text - Testo del link
 * @returns {string}
 */
function localLink(logDir, abs, text) {
  const rel = path.relative(logDir, abs).split(path.sep).map(encodeURIComponent).join('/');
  return `[${text.replace(/([[\]])/g, '\\$1')}](${rel})`;
}


/**
 * Scrive il file di log della simulazione.
 *
 * @param {string} file - Percorso del file di log
 * @param {import('./load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @param {import('./sync.mjs').Job[]} jobs - Dir analizzate
 * @param {{full: boolean}} opts - Opzioni
 * @returns {void}
 */
export function writeDryRunLog(file, config, jobs, { full }) {
  const logDir = path.dirname(file);

  const lines = [
    '# ftp-sync — simulazione',
    '',
    `- data: ${new Date().toLocaleString('it-IT')}`,
    `- remoto: \`${config.protocol}://${config.user}@${config.host}:${config.port}\``,
    `- progetto: ${localLink(logDir, config.projectRoot, shortenHome(config.projectRoot))}`,
    full ? '- opzione `--full`: tutti i file vengono ricaricati' : null,
    '',
    'Ordine di esecuzione (comune a tutte le dir):',
    '',
    '1. creazione delle dir remote mancanti',
    '2. caricamento dei file nuovi o modificati',
    '3. caricamento dei file `alwaysLoad`',
    '4. cancellazione dei file remoti obsoleti e delle dir rimaste vuote',
    '',
    'I percorsi dei file locali sono link cliccabili; quelli dei file remoti da cancellare sono relativi alla dir remota.',
  ].filter(l => l !== null);

  for (const job of jobs) {
    const { diff, path: p, local } = job;
    const base = job.remoteAbs;
    const localAbs = rel => path.join(p.localAbs, ...rel.split('/'));

    if (job.status === 'skipped') {
      lines.push(
        '',
        '---',
        '',
        `## ${p.name} (saltata)`,
        '',
        `- locale: ${localLink(logDir, p.localAbs, shortenHome(p.localAbs))}`,
        '',
        'Dir esclusa alla richiesta iniziale: non analizzata, nessuna operazione verrebbe eseguita.',
      );
      continue;
    }

    lines.push(
      '',
      '---',
      '',
      `## ${p.name}`,
      '',
      `- locale: ${localLink(logDir, p.localAbs, shortenHome(p.localAbs))}`,
      `- remoto: \`${base}\`${job.remoteMissing ? ' (da creare)' : ''}`,
      `- uniqueName: ${p.uniqueName}, deleteRemote: ${p.deleteRemote}, createRemote: ${p.createRemote}`,
      !job.stateFile
        ? '- file di stato: non usato (uniqueName)'
        : `- file di stato: ${fs.existsSync(job.stateFile)
          ? localLink(logDir, job.stateFile, path.basename(job.stateFile))
          : `\`${path.basename(job.stateFile)}\` (non ancora creato: primo sync)`}`,
    );

    const section = (title, items, format) => {
      lines.push('', `### ${title} (${items.length})`, '');
      if (!items.length) {
        lines.push('_nessuno_');
      }
      items.forEach(item => lines.push(`- ${format(item)}`));
    };

    section('Dir da creare', diff.createDirs, rel => localLink(logDir, localAbs(rel), `${rel}/`));
    section(
      'File da caricare',
      [...diff.upload, ...diff.uploadLast],
      rel => `${localLink(logDir, localAbs(rel), rel)} — ${diff.uploadLast.includes(rel)
        ? '**alwaysLoad**, caricato dopo tutti gli altri'
        : diff.reasons[rel]}`,
    );
    section('File da cancellare', diff.remove, rel => `\`${rel}\``);
    section('Dir da cancellare', diff.removeDirs, rel => `\`${rel}/\``);
    section('Ignorati (locali)', local.ignoredPaths, rel => localLink(logDir, localAbs(rel), rel));
    section('Invariati', diff.unchanged, rel => localLink(logDir, localAbs(rel), rel));
  }

  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(file, lines.join('\n') + '\n');
}

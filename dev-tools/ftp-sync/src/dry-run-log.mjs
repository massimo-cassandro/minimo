/*
  File di log della simulazione (dry run): dettaglio delle operazioni che verrebbero eseguite.
  Viene sovrascritto a ogni simulazione.
*/

import * as fs from 'node:fs';
import * as path from 'node:path';


/** Nome del file di log, creato accanto al file di configurazione */
export const DRY_RUN_LOG_FILENAME = 'ftp-sync-dry-run.log';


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
  const lines = [
    `ftp-sync — simulazione del ${new Date().toLocaleString('it-IT')}`,
    `remoto:   ${config.protocol}://${config.user}@${config.host}:${config.port}`,
    `progetto: ${config.projectRoot}`,
    full ? 'opzione --full: tutti i file vengono ricaricati' : null,
    '',
    'Ordine di esecuzione (comune a tutte le dir):',
    '  1. creazione delle dir remote mancanti',
    '  2. caricamento dei file nuovi o modificati',
    '  3. caricamento dei file alwaysLoad',
    '  4. cancellazione dei file remoti obsoleti e delle dir rimaste vuote',
    '',
  ].filter(l => l !== null);

  for (const job of jobs) {
    const { diff, path: p, local } = job;
    const base = job.remoteAbs;

    lines.push(
      '='.repeat(80),
      `${p.name}: ${p.localAbs} → ${base}`,
      `uniqueName: ${p.uniqueName}, deleteRemote: ${p.deleteRemote}, createRemote: ${p.createRemote}`,
      job.stateFile ? `file di stato: ${job.stateFile}` : 'file di stato: non usato (uniqueName)',
      '='.repeat(80),
    );

    const section = (title, items, format) => {
      lines.push('', `${title} (${items.length})`);
      items.forEach(item => lines.push(`  ${format(item)}`));
    };

    if (job.remoteMissing) {
      lines.push('', `CREAZIONE DIR REMOTA: ${base}`);
    }
    section('1. DIR DA CREARE', diff.createDirs, rel => `${base}/${rel}/`);
    section('2. FILE DA CARICARE', diff.upload, rel => `${base}/${rel}  [${diff.reasons[rel]}]`);
    section('3. FILE DA CARICARE SEMPRE (alwaysLoad)', diff.uploadLast, rel => `${base}/${rel}`);
    section('4. FILE DA CANCELLARE', diff.remove, rel => `${base}/${rel}`);
    section('4. DIR DA RIMUOVERE', diff.removeDirs, rel => `${base}/${rel}/`);
    section('INVARIATI', diff.unchanged, rel => rel);
    section('IGNORATI (locali)', local.ignoredPaths, rel => rel);
    lines.push('');
  }

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.join('\n'));
}

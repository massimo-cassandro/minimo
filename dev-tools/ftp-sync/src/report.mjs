/*
  Report finale per dir.
*/

import { color } from './utils.mjs';


/**
 * Stampa il report finale.
 * @param {import('./sync.mjs').Job[]} jobs
 * @param {{dryRun: boolean, logger: typeof import('./utils.mjs').consoleLogger}} opts
 */
export function printReport(jobs, { dryRun, logger }) {
  logger.info(color.bold(`\n${dryRun ? 'Riepilogo (simulazione)' : 'Report'}`));

  for (const job of jobs) {
    const { diff, done, errors, local } = job;
    const name = color.bold(job.path.name);

    if (job.status === 'skipped') {
      logger.info(`- ${name}: ${color.yellow('saltata')}`);
      continue;
    }

    const ignored = local.ignored ? `, ${local.ignored} ignorati` : '';

    if (!diff.upload.length && !diff.uploadLast.length && !diff.remove.length && !diff.removeDirs.length && !job.remoteMissing) {
      logger.info(`- ${name}: nessuna modifica`);
      continue;
    }

    if (dryRun) {
      logger.info(`- ${name}: ${diff.upload.length + diff.uploadLast.length} da caricare, ${diff.remove.length} da cancellare${ignored}, ${diff.unchanged.length} invariati`);
      continue;
    }

    const line = `${done.uploaded.length} caricati, ${done.removed.length} cancellati${ignored}, ${diff.unchanged.length} invariati`;
    if (!errors.length) {
      logger.info(`- ${name}: ${color.green(line)}`);
      continue;
    }

    logger.info(`- ${name}: ${line}, ${color.red(`${errors.length} ${errors.length === 1 ? 'errore' : 'errori'}`)}`);
    errors.forEach(e => logger.info(color.red(`    ✗ ${e.rel} — ${e.message}`)));
    if (diff.remove.length || diff.removeDirs.length) {
      logger.info(color.yellow('    cancellazioni non eseguite a causa degli errori'));
    }
  }
  logger.info('');
}

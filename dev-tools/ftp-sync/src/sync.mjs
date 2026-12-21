/*
  Motore di sincronizzazione: verifiche preliminari, calcolo delle differenze, conferme, esecuzione e report.

  Le dir da sincronizzare vengono scelte prima di qualsiasi lettura (locale o remota), così da non
  perdere tempo con il listing delle dir escluse; dopo il riepilogo delle differenze viene chiesta
  un'ultima conferma complessiva.

  Ordine delle operazioni, comune a tutte le dir confermate:
  1. creazione delle dir remote mancanti
  2. caricamento dei file nuovi o modificati
  3. caricamento dei file `alwaysLoad` (fanno riferimento ai file caricati al punto 2)
  4. cancellazione dei file remoti obsoleti e delle dir rimaste vuote (saltata per le dir con errori)
  5. aggiornamento dei file di stato
  6. scrittura del log e spostamento nel cestino dei log più vecchi (oltre `maxLogFiles`)
*/

import process from 'node:process';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { scanLocal, hashAll } from './local-files.mjs';
import { scanRemote, emptyRemoteScan } from './remote-files.mjs';
import { computeDiff } from './diff.mjs';
import { stateFilePath, readState, writeState } from './state-file.mjs';
import { printReport, printDoneFiles } from './report.mjs';
import { writeDryRunLog, writeSyncLog, pruneSyncLogs, DRY_RUN_LOG_FILENAME, SYNC_LOG_DIRNAME, syncLogFilename } from './sync-log.mjs';
import { color, consoleLogger, moveToTrash, shortenHome, suggest } from './utils.mjs';


/**
 * @typedef {Object} SyncOptions
 * @property {boolean} [dryRun] - Mostra le operazioni senza eseguirle (default: false)
 * @property {boolean} [full] - Ricarica tutti i file (default: false)
 * @property {boolean} [verbose] - Elenca ogni file (default: false)
 * @property {boolean} [yes] - Salta le conferme (default: false)
 * @property {string[]|null} [only] - Nomi delle dir da sincronizzare (default: null, tutte)
 */

/**
 * @typedef {Object} Job
 * @property {import('./load-config.mjs').ResolvedPath} path
 * @property {import('./local-files.mjs').LocalScan|null} local - `null` per le dir saltate
 * @property {string} remoteAbs
 * @property {boolean} remoteMissing
 * @property {import('./diff.mjs').Diff|null} diff - `null` per le dir saltate
 * @property {string|null} stateFile
 * @property {Object<string, {hash: string, size: number}>} nextState
 * @property {'pending'|'skipped'|'done'} status
 * @property {{uploaded: string[], removed: string[], createdDirs: string[], removedDirs: string[]}} done - Operazioni
 *   riuscite (percorsi relativi alla dir; `''` in `createdDirs` indica la dir remota stessa)
 * @property {Array<{rel: string, message: string}>} errors
 */


/**
 * Operazioni riuscite, inizialmente vuote.
 * @returns {Job['done']}
 */
const emptyDone = () => ({ uploaded: [], removed: [], createdDirs: [], removedDirs: [] });


/**
 * Numero di operazioni previste per una dir.
 * @param {import('./diff.mjs').Diff} diff
 * @returns {number}
 */
const opsCount = diff => diff.upload.length + diff.uploadLast.length + diff.remove.length + diff.removeDirs.length;


/**
 * Esegue la sincronizzazione.
 *
 * @param {Object} params
 * @param {(question: string) => Promise<'yes'|'no'|'abort'>} params.ask - Funzione di conferma
 * @param {import('./load-config.mjs').FtpSyncResolvedConfig} params.config - Configurazione risolta
 * @param {string} params.logDir - Dir dei file di log: vi viene scritto il log della simulazione, quelli delle esecuzioni reali nella sottodir `log/`
 * @param {typeof consoleLogger} params.logger - Output (default: console)
 * @param {SyncOptions} params.options - Opzioni da riga di comando (default: {})
 * @param {string} params.stateDir - Dir dei file di stato
 * @param {import('./transports/index.mjs').Transport} params.transport - Trasporto (non ancora connesso)
 * @param {(files: string[]) => Promise<void>} params.trash - Funzione che sposta i log più vecchi nel cestino (default: moveToTrash)
 * @returns {Promise<number>} Codice di uscita
 *
 * @example
 * // Tutti i parametri (valori di default dove previsti):
 * await runSync({
 *   ask: askKey, // funzione di conferma, OBBL salvo options.yes
 *   config: resolvedConfig, // configurazione risolta, OBBL
 *   logDir: '/path/to/_private/ftp-sync', // dir dei file di log, OBBL
 *   logger: consoleLogger, // output, FAC
 *   options: {}, // opzioni da riga di comando, FAC
 *   stateDir: '/path/to/_private/ftp-sync/ftp-sync-state', // dir dei file di stato, OBBL
 *   transport: await createTransport(resolvedConfig), // trasporto, OBBL
 *   trash: moveToTrash, // spostamento dei log più vecchi nel cestino, FAC
 * });
 */
export async function runSync({ config, transport, stateDir, logDir, options = {}, ask, logger = consoleLogger, trash = moveToTrash }) {
  const { dryRun = false, full = false, verbose = false, yes = false, only = null } = options;

  /**
   * Esegue un'operazione lunga mostrando un messaggio di attesa (se il logger lo supporta).
   * @template T
   * @param {string} msg
   * @param {() => Promise<T>} fn
   * @returns {Promise<T>}
   */
  const waitFor = async (msg, fn) => {
    const stop = logger.wait ? logger.wait(msg) : () => {};
    try {
      return await fn();
    } finally {
      stop();
    }
  };

  // selezione delle dir
  let selected = config.paths;
  if (only) {
    const names = config.paths.map(p => p.name);
    const unknown = only.filter(n => !names.includes(n));
    if (unknown.length) {
      unknown.forEach(n => {
        const hint = suggest(n, names);
        logger.error(`--only: dir '${n}' non presente in paths${hint ? ` (forse '${hint}'?)` : ''}`);
      });
      logger.error(`Dir disponibili: ${names.join(', ')}`);
      return 1;
    }
    selected = config.paths.filter(p => only.includes(p.name));
  }

  logger.info(color.bold(`\nftp-sync${dryRun ? color.yellow(' (simulazione: nessuna modifica sul remoto)') : ''}`));
  logger.info(`${color.dim('remoto: ')} ${config.protocol}://${config.user}@${config.host}:${config.port}`);
  logger.info(`${color.dim('progetto:')} ${shortenHome(config.projectRoot)}\n`);

  // 1. scelta delle dir, prima di qualsiasi lettura: le dir saltate non vengono analizzate.
  // Non richiesta con --yes, con --only (dir già scelte) o con una sola dir (basta la conferma finale)
  const skippedNames = new Set();
  if (!yes && !only && selected.length > 1) {
    for (const p of selected) {
      const answer = await ask(`Sincronizzare ${color.bold(p.name)}?${dryRun ? color.yellow(' (simulazione)') : ''}`);
      if (answer === 'abort') {
        logger.warn(dryRun ? 'Simulazione annullata.' : 'Operazione annullata, nessuna modifica effettuata.');
        return 0;
      }
      if (answer === 'no') {
        skippedNames.add(p.name);
      }
    }
    if (skippedNames.size === selected.length) {
      logger.warn('Nessuna dir selezionata.');
      return 0;
    }
    logger.info('');
  }

  // 2. verifiche locali
  const errors = [];
  const jobs = /** @type {Job[]} */ ([]);

  for (const p of selected) {
    if (skippedNames.has(p.name)) {
      jobs.push({
        path: p, local: null, remoteAbs: '', remoteMissing: false, diff: null, stateFile: null, nextState: {},
        status: 'skipped', done: emptyDone(), errors: [],
      });
      continue;
    }
    if (!fs.existsSync(p.localAbs) || !fs.statSync(p.localAbs).isDirectory()) {
      errors.push(`${p.name}: dir locale non trovata (${shortenHome(p.localAbs)})`);
      continue;
    }
    const local = await waitFor(`lista file locali di ${p.label}`, () => scanLocal(p.localAbs, p.ignore));
    if (!local.files.size && p.deleteRemote) {
      errors.push(`${p.name}: la dir locale non contiene file (build non eseguita?): il sync cancellerebbe tutto il contenuto remoto`);
      continue;
    }
    jobs.push({
      path: p, local, remoteAbs: '', remoteMissing: false, diff: null, stateFile: null, nextState: {},
      status: 'pending', done: emptyDone(), errors: [],
    });
  }

  if (errors.length) {
    errors.forEach(e => logger.error(e));
    return 1;
  }

  const active = jobs.filter(j => j.status === 'pending');

  /**
   * Esegue un hook `preSync`/`postSync` del file di configurazione, se presente.
   * @param {'preSync'|'postSync'} name
   * @param {Object} [extra] - Proprietà aggiunte al contesto passato all'hook
   * @returns {Promise<boolean>} false se l'hook ha generato un errore
   */
  const runHook = async (name, extra = {}) => {
    if (!config[name]) {
      return true;
    }
    logger.info(color.dim(`${name}...`));
    try {
      await config[name]({ config, dryRun, logger, ...extra });
      return true;
    } catch (err) {
      logger.error(`${name}: ${err.message}`);
      return false;
    }
  };

  /**
   * Connessione, verifiche remote ed esecuzione delle operazioni.
   * @returns {Promise<number>} Codice di uscita
   */
  const syncRemote = async () => {
    // 3. connessione e verifiche remote
    try {
      await waitFor(`Connessione a ${config.host}`, () => transport.connect());
    } catch (err) {
      logger.error(`Connessione a ${config.host} non riuscita: ${err.message}`);
      return 1;
    }

    let interrupted = false;
    const saveStates = () => {
      if (dryRun) {
        return;
      }
      for (const job of jobs) {
        if (job.stateFile && job.status !== 'skipped') {
          writeState(job.stateFile, { host: config.host, remote: job.remoteAbs }, job.nextState);
        }
      }
    };
    const onSigint = () => {
      if (interrupted) {
        process.exit(130);
      }
      interrupted = true;
      logger.progress(null);
      logger.warn('\nInterruzione richiesta: salvataggio dei file di stato e chiusura della connessione...');
    };

    try {
      const home = (await transport.home()).replace(/\/+$/, '') || '/';

      for (const job of active) {
        const joined = job.path.remoteJoined;
        job.remoteAbs = joined.startsWith('/') ? joined : path.posix.join(home, joined);

        if (job.remoteAbs === '/') {
          errors.push(`${job.path.name}: la dir remota risultante è la root ('/'), non ammessa`);
        } else if (!(await transport.isDir(job.remoteAbs))) {
          if (job.path.createRemote) {
            job.remoteMissing = true;
          } else {
            errors.push(`${job.path.name}: dir remota non trovata (${job.remoteAbs}); togli createRemote: false per crearla`);
          }
        }
      }

      if (errors.length) {
        errors.forEach(e => logger.error(e));
        return 1;
      }

      // 4. differenze e riepilogo
      for (const job of active) {
        const p = job.path;
        const remote = job.remoteMissing
          ? emptyRemoteScan()
          : await waitFor(`lista file di ${p.label}`, () => scanRemote(transport, job.remoteAbs, p.ignore));

        let state = null;
        if (!p.uniqueName) {
          await waitFor(`calcolo hash dei file di ${p.label}`, () => hashAll(job.local.files));
          job.stateFile = stateFilePath(stateDir, config.host, job.remoteAbs);
          state = full ? null : readState(job.stateFile);
        }

        job.diff = computeDiff({
          local: job.local,
          remote,
          state,
          uniqueName: p.uniqueName,
          alwaysLoad: p.alwaysLoad,
          deleteRemote: p.deleteRemote,
          full,
        });

        // i file invariati entrano subito nel nuovo stato, quelli caricati solo a caricamento riuscito
        if (!p.uniqueName) {
          for (const rel of job.diff.unchanged) {
            const { hash, size } = job.local.files.get(rel);
            job.nextState[rel] = { hash, size };
          }
        }

        printSummary(job, { verbose: verbose || dryRun, logger });
      }

      // le dir senza modifiche sono già a posto
      for (const job of active) {
        if (!opsCount(job.diff) && !job.remoteMissing) {
          job.status = 'done';
        }
      }
      const toSync = active.filter(j => j.status === 'pending');

      // 5. conferma finale sul riepilogo (anche in simulazione, per verificare l'intero flusso)
      if (toSync.length && !yes) {
        const answer = await ask(`Procedere?${dryRun ? color.yellow(' (simulazione)') : ''}`);
        if (answer !== 'yes') {
          logger.warn(dryRun ? 'Simulazione annullata.' : 'Operazione annullata, nessuna modifica effettuata.');
          return 0;
        }
      }

      if (dryRun) {
        printReport(jobs, { dryRun, logger });
        const dryRunLogFile = path.join(logDir, DRY_RUN_LOG_FILENAME);
        writeDryRunLog(dryRunLogFile, config, jobs, { full });
        logger.info(`Dettaglio delle operazioni in ${shortenHome(dryRunLogFile)}\n`);
        return 0;
      }

      // 6. esecuzione
      const total = toSync.reduce((sum, j) => sum + opsCount(j.diff), 0);
      let count = 0;

      process.on('SIGINT', onSigint);

      const step = async (job, label, rel, fn) => {
        count++;
        if (verbose) {
          logger.info(`  [${count}/${total}] ${label} ${job.path.name}/${rel}`);
        } else {
          logger.progress(`[${count}/${total}] ${label}`, `${job.path.name}/${rel}`);
        }
        try {
          await fn();
          return true;
        } catch (err) {
          job.errors.push({ rel, message: err.message });
          return false;
        }
      };

      // dir remote mancanti
      for (const job of toSync) {
        try {
          if (job.remoteMissing) {
            await transport.ensureDir(job.remoteAbs);
            job.done.createdDirs.push('');
          }
          for (const dir of job.diff.createDirs) {
            if (interrupted) {
              break;
            }
            await transport.ensureDir(`${job.remoteAbs}/${dir}`);
            job.done.createdDirs.push(dir);
          }
        } catch (err) {
          job.errors.push({ rel: '(creazione dir)', message: err.message });
        }
      }

      // caricamenti: prima i file nuovi o modificati di tutte le dir, poi gli alwaysLoad
      for (const listName of ['upload', 'uploadLast']) {
        for (const job of toSync) {
          for (const rel of job.diff[listName]) {
            if (interrupted) {
              break;
            }
            const file = job.local.files.get(rel);
            const ok = await step(job, color.green('+'), rel, () => transport.upload(file.abs, `${job.remoteAbs}/${rel}`));
            if (ok) {
              job.done.uploaded.push(rel);
              if (job.stateFile) {
                job.nextState[rel] = { hash: file.hash, size: file.size };
              }
            }
          }
        }
      }

      // cancellazioni, solo per le dir senza errori
      for (const job of toSync) {
        if (job.errors.length || interrupted) {
          continue;
        }
        for (const rel of job.diff.remove) {
          if (interrupted) {
            break;
          }
          if (await step(job, color.red('-'), rel, () => transport.remove(`${job.remoteAbs}/${rel}`))) {
            job.done.removed.push(rel);
          }
        }
        for (const dir of job.diff.removeDirs) {
          if (interrupted) {
            break;
          }
          if (await step(job, color.red('-'), `${dir}/`, () => transport.removeEmptyDir(`${job.remoteAbs}/${dir}`))) {
            job.done.removedDirs.push(dir);
          }
        }
      }

      logger.progress(null);
      for (const job of toSync) {
        job.status = 'done';
      }
      saveStates();

      const syncLogFile = path.join(logDir, SYNC_LOG_DIRNAME, syncLogFilename());
      writeSyncLog(syncLogFile, config, jobs, { full, interrupted });
      const pruned = await pruneSyncLogs(path.dirname(syncLogFile), config.maxLogFiles, trash);

      /** Notifica dello spostamento nel cestino dei log più vecchi, alla fine dell'output */
      const reportPruned = () => {
        if (pruned.removed.length) {
          const n = pruned.removed.length;
          logger.info(color.dim(`${n === 1 ? 'Spostato nel cestino 1 log' : `Spostati nel cestino ${n} log`} più vecchi (maxLogFiles: ${config.maxLogFiles})`));
        }
        if (pruned.error) {
          logger.warn(`Log più vecchi non spostati nel cestino (maxLogFiles: ${config.maxLogFiles}): ${pruned.error.message}`);
        }
      };

      printDoneFiles(toSync, { logger });

      if (interrupted) {
        logger.info(`Log delle operazioni eseguite in ${shortenHome(syncLogFile)}`);
        reportPruned();
        logger.warn('Sincronizzazione interrotta.');
        return 130;
      }

      printReport(jobs, { dryRun, logger });
      logger.info(`Log delle operazioni in ${shortenHome(syncLogFile)}`);
      reportPruned();
      logger.info('');
      return jobs.some(j => j.errors.length) ? 1 : 0;

    } finally {
      process.off('SIGINT', onSigint);
      await transport.close().catch(() => {});
    }
  };

  // preSync (es. attivazione della VPN), subito prima della connessione: non viene eseguito se l'utente
  // annulla o se le verifiche locali falliscono. Da qui in poi postSync viene eseguito sempre, anche in
  // caso di errore (compreso quello di preSync), di interruzione o di simulazione
  let exitCode = 1;
  try {
    if (await runHook('preSync')) {
      exitCode = await syncRemote();
    }
  } finally {
    if (!await runHook('postSync', { exitCode }) && exitCode === 0) {
      exitCode = 1;
    }
  }
  return exitCode;
}


/**
 * Riepilogo delle operazioni previste per una dir.
 * @param {Job} job
 * @param {{verbose: boolean, logger: typeof consoleLogger}} opts
 */
function printSummary(job, { verbose, logger }) {
  const { diff, path: p } = job;

  logger.info(`${color.bold(color.cyan(p.name))} ${color.dim(`${p.local} → ${job.remoteAbs}${job.remoteMissing ? ' (da creare)' : ''}${p.uniqueName ? ' · uniqueName' : ''}`)}`);

  const parts = [
    diff.createDirs.length ? `${diff.createDirs.length} dir da creare` : null,
    `${diff.upload.length + diff.uploadLast.length} da caricare${diff.uploadLast.length ? ` (di cui ${diff.uploadLast.length} alwaysLoad)` : ''}`,
    `${diff.remove.length} da cancellare`,
    diff.removeDirs.length ? `${diff.removeDirs.length} dir da cancellare` : null,
    job.local.ignored ? `${job.local.ignored} ignorati` : null,
    `${diff.unchanged.length} invariati`,
  ].filter(Boolean);
  logger.info(`  ${parts.join(', ')}`);

  if (verbose) {
    diff.createDirs.forEach(rel => logger.info(`    ${color.green('+')} ${rel}/`));
    diff.upload.forEach(rel => logger.info(`    ${color.green('+')} ${rel}`));
    diff.uploadLast.forEach(rel => logger.info(`    ${color.green('+')} ${rel} ${color.dim('(alwaysLoad)')}`));
    diff.remove.forEach(rel => logger.info(`    ${color.red('-')} ${rel}`));
    diff.removeDirs.forEach(rel => logger.info(`    ${color.red('-')} ${rel}/`));
  }
  logger.info('');
}

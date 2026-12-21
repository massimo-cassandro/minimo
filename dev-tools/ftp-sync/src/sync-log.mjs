/*
  File di log in formato markdown:
  - simulazione (`ftp-sync-dry-run.log.md`, nella dir `ftpSyncDir`): dettaglio delle operazioni che verrebbero
    eseguite
  - esecuzione reale (`ftp-sync.AAAA-MM-GG-HH-mm-ss.log.md`, nella sottodir `log/` di `ftpSyncDir`): file
    effettivamente caricati e cancellati, dir create e cancellate, errori; un nuovo file per ogni esecuzione;
    vengono conservati solo gli ultimi `maxLogFiles` (default: 5), i più vecchi vengono spostati nel cestino

  In entrambi i casi le operazioni sono raggruppate prima per tipo e poi per dir; i percorsi dei file
  locali sono link relativi al file di log (cliccabili nell'editor), quelli remoti sono relativi alla dir remota.
  Il log della simulazione viene sovrascritto a ogni esecuzione.
*/

import * as fs from 'node:fs';
import * as path from 'node:path';

import { moveToTrash, shortenHome } from './utils.mjs';


/** Nome del file di log della simulazione, creato all'interno di `ftpSyncDir` */
export const DRY_RUN_LOG_FILENAME = 'ftp-sync-dry-run.log.md';

/** Nome della sottodir di `ftpSyncDir` in cui vengono scritti i log delle esecuzioni reali */
export const SYNC_LOG_DIRNAME = 'log';

/**
 * Nome del file di log dell'esecuzione reale, creato nella sottodir `log/` di `ftpSyncDir`, con data e ora nel nome
 * (es. `ftp-sync.2026-11-26-14-22-22.log.md`).
 * @param {Date} [date] - Data dell'esecuzione (default: new Date())
 * @returns {string}
 */
export function syncLogFilename(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const stamp = [
    date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate()),
    pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds()),
  ].join('-');
  return `ftp-sync.${stamp}.log.md`;
}

/** Nomi dei file di log delle esecuzioni reali (vedi `syncLogFilename`) */
const SYNC_LOG_RE = /^ftp-sync\.\d{4}(-\d{2}){5}\.log\.md$/;


/**
 * Conserva solo gli ultimi `max` log delle esecuzioni reali, spostando i più vecchi nel cestino.
 * L'ordine è quello del nome (data e ora dell'esecuzione); gli altri file della dir non vengono toccati.
 *
 * @param {string} dir - Dir dei log (sottodir `log/` di `ftpSyncDir`)
 * @param {number} max - Numero di log da conservare; 0 = nessuna eliminazione
 * @param {(files: string[]) => Promise<void>} [trash] - Funzione che sposta i file nel cestino (default: moveToTrash)
 * @returns {Promise<{removed: string[], error: Error|null}>} Nomi dei file spostati nel cestino ed eventuale errore
 */
export async function pruneSyncLogs(dir, max, trash = moveToTrash) {
  if (!max || !fs.existsSync(dir)) {
    return { removed: [], error: null };
  }
  const logs = fs.readdirSync(dir).filter(f => SYNC_LOG_RE.test(f)).sort();
  const old = logs.slice(0, Math.max(0, logs.length - max));
  if (!old.length) {
    return { removed: [], error: null };
  }
  try {
    await trash(old.map(f => path.join(dir, f)));
    return { removed: old, error: null };
  } catch (err) {
    return { removed: [], error: err };
  }
}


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
 * Intestazione comune ai due log.
 * @param {string} title - Titolo
 * @param {string} logDir - Dir del file di log
 * @param {import('./load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @param {boolean} full - Opzione `--full`
 * @returns {string[]}
 */
function header(title, logDir, config, full) {
  return [
    `# ${title}`,
    '',
    `- data: ${new Date().toLocaleString('it-IT')}`,
    `- remoto: \`${config.protocol}://${config.user}@${config.host}:${config.port}\``,
    `- progetto: ${localLink(logDir, config.projectRoot, shortenHome(config.projectRoot))}`,
    full ? '- opzione `--full`: tutti i file vengono ricaricati' : null,
  ].filter(l => l !== null);
}


/**
 * Sezione numerata con le voci raggruppate per dir (le dir senza voci vengono omesse).
 * @param {string[]} lines - Righe del log (modificate)
 * @param {string} title - Titolo della sezione
 * @param {import('./sync.mjs').Job[]} jobs - Dir analizzate (non saltate)
 * @param {(job: import('./sync.mjs').Job) => string[]} items - Voci già formattate di una dir
 */
function section(lines, title, jobs, items) {
  const groups = jobs.map(job => ({ job, list: items(job) })).filter(g => g.list.length);
  const total = groups.reduce((sum, g) => sum + g.list.length, 0);

  lines.push('', `## ${title} (${total})`, '');
  if (!groups.length) {
    lines.push('_nessuno_');
  }
  for (const { job, list } of groups) {
    lines.push(`- **${job.path.name}** (${list.length})`);
    list.forEach(item => lines.push(`  - ${item}`));
  }
}


/**
 * Scrive il file di log.
 * @param {string} file - Percorso del file di log
 * @param {string[]} lines - Righe
 */
function write(file, lines) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.join('\n') + '\n');
}


/**
 * Helper per i percorsi di una dir.
 * @param {string} logDir - Dir del file di log
 * @param {import('./sync.mjs').Job} job
 * @returns {{local: (rel: string, text?: string) => string, remote: (rel: string) => string}}
 */
function linkers(logDir, job) {
  const localAbs = rel => path.join(job.path.localAbs, ...rel.split('/'));
  return {
    local: (rel, text = rel) => localLink(logDir, localAbs(rel), text),
    remote: rel => `\`${rel}\``,
  };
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
  const analyzed = jobs.filter(j => j.status !== 'skipped');

  const lines = [
    ...header('ftp-sync — simulazione', logDir, config, full),
    '',
    'Ordine di esecuzione (comune a tutte le dir):',
    '',
    '1. creazione delle dir remote mancanti',
    '2. caricamento dei file nuovi o modificati',
    '3. caricamento dei file `alwaysLoad`',
    '4. cancellazione dei file remoti obsoleti e delle dir rimaste vuote',
    '',
    'I percorsi dei file locali sono link cliccabili; quelli dei file remoti da cancellare sono relativi alla dir remota.',
    '',
    '## Dir',
    '',
  ];

  for (const job of jobs) {
    const p = job.path;
    if (job.status === 'skipped') {
      lines.push(`- **${p.name}** (saltata): ${localLink(logDir, p.localAbs, shortenHome(p.localAbs))} — esclusa alla richiesta iniziale, non analizzata`);
      continue;
    }
    const stateInfo = !job.stateFile
      ? 'non usato (uniqueName)'
      : fs.existsSync(job.stateFile)
        ? localLink(logDir, job.stateFile, path.basename(job.stateFile))
        : `\`${path.basename(job.stateFile)}\` (non ancora creato: primo sync)`;
    lines.push(
      `- **${p.name}**: ${localLink(logDir, p.localAbs, shortenHome(p.localAbs))} → \`${job.remoteAbs}\`${job.remoteMissing ? ' (da creare)' : ''}`,
      `  - uniqueName: ${p.uniqueName}, deleteRemote: ${p.deleteRemote}, createRemote: ${p.createRemote}`,
      `  - file di stato: ${stateInfo}`,
    );
  }

  section(lines, '1. File da caricare', analyzed, job => {
    const { diff } = job;
    const l = linkers(logDir, job);
    return [
      ...diff.upload.map(rel => `${l.local(rel)} — ${diff.reasons[rel]}`),
      ...diff.uploadLast.map(rel => `${l.local(rel)} — **alwaysLoad**, caricato dopo tutti gli altri`),
    ];
  });

  section(lines, '2. File da cancellare', analyzed, job => job.diff.remove.map(linkers(logDir, job).remote));

  section(lines, '3. Dir da creare e da cancellare', analyzed, job => {
    const { diff } = job;
    const l = linkers(logDir, job);
    return [
      ...(job.remoteMissing ? [`\`${job.remoteAbs}/\` — dir remota, da creare`] : []),
      ...diff.createDirs.map(rel => `${l.local(rel, `${rel}/`)} — da creare`),
      ...diff.removeDirs.map(rel => `${l.remote(`${rel}/`)} — da cancellare`),
    ];
  });

  section(lines, '4. File ignorati (locali)', analyzed, job => job.local.ignoredPaths.map(rel => linkers(logDir, job).local(rel)));

  section(lines, '5. File invariati', analyzed, job => job.diff.unchanged.map(rel => linkers(logDir, job).local(rel)));

  write(file, lines);
}


/**
 * Scrive il file di log dell'esecuzione reale: file caricati e cancellati, dir create e cancellate, errori.
 *
 * @param {string} file - Percorso del file di log
 * @param {import('./load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @param {import('./sync.mjs').Job[]} jobs - Dir analizzate
 * @param {{full: boolean, interrupted: boolean}} opts - Opzioni
 * @returns {void}
 */
export function writeSyncLog(file, config, jobs, { full, interrupted }) {
  const logDir = path.dirname(file);
  const analyzed = jobs.filter(j => j.status !== 'skipped');
  const skipped = jobs.filter(j => j.status === 'skipped');

  const lines = header('ftp-sync — log', logDir, config, full);
  if (interrupted) {
    lines.push('- **sincronizzazione interrotta**: le operazioni successive all\'interruzione non sono state eseguite');
  }
  if (skipped.length) {
    lines.push(`- dir saltate: ${skipped.map(j => j.path.name).join(', ')}`);
  }

  section(lines, '1. File caricati', analyzed, job => {
    const l = linkers(logDir, job);
    return job.done.uploaded.map(rel => `${l.local(rel)} — ${job.diff.reasons[rel]}`);
  });

  section(lines, '2. File cancellati', analyzed, job => job.done.removed.map(linkers(logDir, job).remote));

  section(lines, '3. Dir create e cancellate', analyzed, job => {
    const l = linkers(logDir, job);
    return [
      ...job.done.createdDirs.map(rel => rel === ''
        ? `\`${job.remoteAbs}/\` — dir remota, creata`
        : `${l.local(rel, `${rel}/`)} — creata`),
      ...job.done.removedDirs.map(rel => `${l.remote(`${rel}/`)} — cancellata`),
    ];
  });

  const withErrors = analyzed.filter(j => j.errors.length);
  if (withErrors.length) {
    section(lines, 'Errori', withErrors, job => job.errors.map(e => `\`${e.rel}\` — ${e.message}`));
    if (withErrors.some(j => j.diff.remove.length || j.diff.removeDirs.length)) {
      lines.push('', '_Nelle dir con errori le cancellazioni non sono state eseguite._');
    }
  }

  write(file, lines);
}

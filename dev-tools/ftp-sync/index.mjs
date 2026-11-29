#!/usr/bin/env node

/*
  ftp-sync: sincronizza una o più dir del progetto con un server remoto via FTP, FTPS o SFTP.
  Documentazione nel README.md della dir.
*/

/* eslint-disable no-console */

import process from 'node:process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';

import { loadConfig, DEFAULT_FTP_SYNC_DIR } from './src/load-config.mjs';
import { configTemplate } from './src/config-template.mjs';
import { createTransport } from './src/transports/index.mjs';
import { stateDirFor } from './src/state-file.mjs';
import { DRY_RUN_LOG_FILENAME } from './src/sync-log.mjs';
import { runSync } from './src/sync.mjs';
import { askKey } from './src/prompt.mjs';
import { color, shortenHome } from './src/utils.mjs';


const CONFIG_FILENAME = 'ftp-config.mjs';
const DEFAULT_CONFIG = `./${DEFAULT_FTP_SYNC_DIR}/${CONFIG_FILENAME}`;

const HELP = `
Uso: npx ftp-sync [init] [opzioni]

  init                 crea il file di configurazione di esempio (senza --config: in
                       ${DEFAULT_CONFIG} se esiste ${path.dirname(DEFAULT_FTP_SYNC_DIR)}/,
                       altrimenti in ./${CONFIG_FILENAME})

Opzioni:
  --config <path>      file di configurazione (default: ${DEFAULT_CONFIG})
  --dry-run            simulazione: mostra le operazioni senza eseguirle e ne scrive il
                       dettaglio in ${DRY_RUN_LOG_FILENAME} (nella dir ftpSyncDir)
  --no-dry-run         esecuzione reale anche con dryRun: true nel file di configurazione
  --only <nomi>        sincronizza solo le dir indicate (nomi separati da virgola)
  --full               ignora il file di stato e ricarica tutti i file
  -y, --yes            nessuna conferma, anche in simulazione (necessario senza terminale
                       interattivo)
  -v, --verbose        elenca ogni file
  -h, --help           mostra questo aiuto
`;


/**
 * Crea il file di configurazione di esempio.
 * @param {string} configPath - Percorso assoluto
 */
function createTemplate(configPath) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, configTemplate);
  console.log(color.green(`Creato ${shortenHome(configPath)}: completalo con i dati del server e le dir da sincronizzare.`));
  checkGitIgnored(configPath);
}


/**
 * Percorso in cui creare il file di configurazione di esempio.
 * Con `--config` si usa il percorso indicato; altrimenti, se esiste la dir padre della dir di default
 * (`_private`), il file viene creato nella dir di default (`_private/ftp-sync`, creata se manca),
 * se non esiste viene creato nella dir corrente (root del progetto), con un avviso.
 * @param {string|undefined} configOption - Valore dell'opzione `--config`
 * @returns {string} Percorso assoluto
 */
function templatePath(configOption) {
  const cwd = process.cwd();
  if (configOption) {
    return path.resolve(cwd, configOption);
  }
  const parentDir = path.dirname(DEFAULT_FTP_SYNC_DIR);
  if (fs.existsSync(path.join(cwd, parentDir))) {
    return path.resolve(cwd, DEFAULT_CONFIG);
  }
  const rootPath = path.join(cwd, CONFIG_FILENAME);
  console.warn(color.yellow(
    `ATTENZIONE: dir ${parentDir}/ non trovata, il file di configurazione viene creato nella root del progetto `
    + `(${shortenHome(rootPath)}): andrà indicato con --config ./${CONFIG_FILENAME}`,
  ));
  return rootPath;
}


/**
 * Avvisa se il file di configurazione (che contiene credenziali) non è escluso da git.
 * @param {string} configPath - Percorso assoluto
 */
function checkGitIgnored(configPath) {
  const res = spawnSync('git', ['check-ignore', '-q', configPath], { cwd: path.dirname(configPath) });
  if (res.status === 1) {
    console.warn(color.yellow(`ATTENZIONE: ${shortenHome(configPath)} contiene credenziali ma non è escluso da git: aggiungi la sua dir a .gitignore`));
  }
}


async function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      allowNegative: true,
      options: {
        config: { type: 'string' },
        'dry-run': { type: 'boolean' },
        only: { type: 'string' },
        full: { type: 'boolean', default: false },
        yes: { type: 'boolean', short: 'y', default: false },
        verbose: { type: 'boolean', short: 'v', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (err) {
    console.error(color.red(err.message));
    console.log(HELP);
    return 1;
  }

  const { values, positionals } = args;

  if (values.help) {
    console.log(HELP);
    return 0;
  }

  const configPath = path.resolve(process.cwd(), values.config ?? DEFAULT_CONFIG);
  const interactive = Boolean(process.stdin.isTTY);

  // init
  if (positionals[0] === 'init') {
    const initPath = templatePath(values.config);
    if (fs.existsSync(initPath)) {
      console.error(color.red(`${shortenHome(initPath)} esiste già`));
      return 1;
    }
    createTemplate(initPath);
    return 0;
  }
  if (positionals.length) {
    console.error(color.red(`Argomento non riconosciuto: ${positionals.join(' ')}`));
    console.log(HELP);
    return 1;
  }

  // config assente
  if (!fs.existsSync(configPath)) {
    console.error(color.red(`File di configurazione non trovato: ${shortenHome(configPath)}`));
    if (!interactive) {
      return 1;
    }
    if ((await askKey('Creare un file di configurazione di esempio?')) === 'yes') {
      const initPath = templatePath(values.config);
      if (fs.existsSync(initPath)) {
        console.error(color.red(`${shortenHome(initPath)} esiste già`));
      } else {
        createTemplate(initPath);
      }
    }
    return 1;
  }

  const { config, errors } = await loadConfig(configPath);
  if (!config) {
    console.error(color.red(`Errori in ${shortenHome(configPath)}:`));
    errors.forEach(e => console.error(color.red(`  - ${e}`)));
    return 1;
  }

  checkGitIgnored(configPath);

  // l'opzione da riga di comando ha la precedenza su quella del file di configurazione
  const dryRun = values['dry-run'] ?? config.dryRun;

  // con confirm: false nel file di configurazione nessuna conferma, come con --yes
  const yes = values.yes || !config.confirm;

  if (!interactive && !yes && !dryRun) {
    console.error(color.red('Terminale non interattivo: usa --yes (o confirm: false nel file di configurazione) per procedere senza conferme (o --dry-run per una simulazione)'));
    return 1;
  }

  let transport;
  try {
    transport = await createTransport(config);
  } catch (err) {
    console.error(color.red(err.message));
    return 1;
  }

  return runSync({
    config,
    transport,
    stateDir: stateDirFor(config.ftpSyncDir),
    logDir: config.ftpSyncDir,
    options: {
      dryRun,
      full: values.full,
      verbose: values.verbose,
      // senza terminale interattivo si arriva qui solo con --yes, confirm: false o in simulazione: nessuna conferma
      yes: yes || !interactive,
      only: values.only ? values.only.split(',').map(s => s.trim()).filter(Boolean) : null,
    },
    ask: askKey,
  });
}


main()
  .then(code => process.exit(code))
  .catch(err => {
    console.error(color.red(err.stack ?? err.message));
    process.exit(1);
  });

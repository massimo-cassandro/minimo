/*
  Test di ftp-sync (dev-tools/ftp-sync/): pattern, calcolo delle differenze, validazione della configurazione e
  sincronizzazione completa con un trasporto finto in memoria.
  Esecuzione: node --test test/
*/

import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { matchesIgnore, matchesAlwaysLoad } from '../dev-tools/ftp-sync/src/utils.mjs';
import { computeDiff } from '../dev-tools/ftp-sync/src/diff.mjs';
import { resolveConfig } from '../dev-tools/ftp-sync/src/load-config.mjs';
import { runSync } from '../dev-tools/ftp-sync/src/sync.mjs';
import { stateDirFor } from '../dev-tools/ftp-sync/src/state-file.mjs';
import { pruneSyncLogs } from '../dev-tools/ftp-sync/src/sync-log.mjs';


/* ---------- supporto ---------- */

/** Trasporto finto: file system remoto in memoria */
function fakeTransport({ home = '/home/user', dirs = [] } = {}) {
  const files = new Map(); // percorso assoluto → contenuto
  const dirSet = new Set(['/', home, ...dirs]);
  const ops = [];

  const parent = p => path.posix.dirname(p);

  return {
    files, dirs: dirSet, ops,
    async connect() {},
    async home() { return home; },
    async isDir(dir) { return dirSet.has(dir); },
    async list(dir) {
      if (!dirSet.has(dir)) {
        throw new Error(`no such dir ${dir}`);
      }
      const out = [];
      for (const d of dirSet) {
        if (d !== dir && parent(d) === dir) {
          out.push({ name: path.posix.basename(d), type: 'dir', size: 0 });
        }
      }
      for (const [f, content] of files) {
        if (parent(f) === dir) {
          out.push({ name: path.posix.basename(f), type: 'file', size: content.length });
        }
      }
      return out;
    },
    async ensureDir(dir) {
      ops.push(['mkdir', dir]);
      let d = dir;
      while (d !== '/') {
        dirSet.add(d);
        d = parent(d);
      }
    },
    async upload(local, remote) {
      if (!dirSet.has(parent(remote))) {
        throw new Error(`dir mancante ${parent(remote)}`);
      }
      ops.push(['upload', remote]);
      files.set(remote, fs.readFileSync(local));
    },
    async remove(remote) {
      ops.push(['remove', remote]);
      files.delete(remote);
    },
    async removeEmptyDir(dir) {
      ops.push(['rmdir', dir]);
      dirSet.delete(dir);
    },
    async close() {},
  };
}

const silentLogger = { info() {}, warn() {}, error() {}, progress() {} };

/** Logger che raccoglie gli errori */
function collectingLogger() {
  const errors = [];
  return { errors, logger: { ...silentLogger, error: msg => errors.push(msg) } };
}

/** Crea una dir temporanea con i file indicati (percorso relativo → contenuto) */
function makeProject(fileMap) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ftp-sync-test-'));
  fs.writeFileSync(path.join(root, 'package.json'), '{}');
  writeFiles(root, fileMap);
  return root;
}

function writeFiles(root, fileMap) {
  for (const [rel, content] of Object.entries(fileMap)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  }
}

/** Configurazione risolta per i test */
function makeConfig(root, rawOverrides = {}, pathOverrides = {}) {
  const raw = {
    protocol: 'ftp', host: 'example.com', user: 'u', password: 'p',
    remotePath: 'www', projectRoot: root,
    paths: [{ name: 'build', local: 'build', ...pathOverrides }],
    ...rawOverrides,
  };
  const { config, errors } = resolveConfig(raw, path.join(root, '_private', 'ftp-sync', 'ftp-config.mjs'));
  assert.deepEqual(errors, []);
  return config;
}

/** Cestino finto: i test non devono mai spostare file nel cestino di sistema */
function fakeTrash() {
  const trashed = [];
  const trash = async files => {
    files.forEach(f => {
      trashed.push(path.basename(f));
      fs.rmSync(f);
    });
  };
  return { trash, trashed };
}

async function sync(root, config, transport, options = {}, { logger = silentLogger, trash = fakeTrash().trash } = {}) {
  return runSync({
    config, transport, options: { yes: true, ...options }, logger, trash,
    stateDir: path.join(config.ftpSyncDir, 'ftp-sync-state'),
    logDir: config.ftpSyncDir,
    ask: async () => 'yes',
  });
}

const scan = (files, dirs = []) => ({
  files: new Map(Object.entries(files)), dirs: new Set(dirs), ignored: 0, ignoredPaths: [],
});
const rscan = (files, dirs = [], ignoredPaths = []) => ({
  files: new Map(Object.entries(files)), dirs: new Set(dirs), ignoredPaths,
});


/* ---------- pattern ---------- */

test('matchesIgnore: stringhe su qualsiasi segmento, RegExp sul percorso', () => {
  assert.ok(matchesIgnore('a/.DS_Store', ['.DS_Store']));
  assert.ok(matchesIgnore('node_modules', ['node_modules']));
  assert.ok(matchesIgnore('js/app.js.map', [/\.map$/]));
  assert.ok(!matchesIgnore('js/app.js', [/\.map$/, '.DS_Store']));
  const g = /\.map$/g; // il flag g non deve alterare i test successivi
  assert.ok(matchesIgnore('a.map', [g]) && matchesIgnore('b.map', [g]));
});

test('matchesAlwaysLoad: nome del file, percorso completo o RegExp', () => {
  assert.ok(matchesAlwaysLoad('sub/manifest.json', ['manifest.json']));
  assert.ok(matchesAlwaysLoad('sub/index.html', [/\.html$/]));
  assert.ok(matchesAlwaysLoad('sub/x.json', ['sub/x.json']));
  assert.ok(!matchesAlwaysLoad('manifest.json.bak', ['manifest.json']));
});


/* ---------- diff ---------- */

test('computeDiff con uniqueName: solo nomi, alwaysLoad per ultimi', () => {
  const diff = computeDiff({
    local: scan({ 'a.123.js': { size: 1 }, 'b.456.js': { size: 99 }, 'manifest.json': { size: 3 } }),
    remote: rscan({ 'b.456.js': { size: 1 }, 'old.000.js': { size: 1 }, 'manifest.json': { size: 3 } }),
    uniqueName: true,
    alwaysLoad: ['manifest.json'],
  });
  assert.deepEqual(diff.upload, ['a.123.js']);
  assert.deepEqual(diff.uploadLast, ['manifest.json']);
  assert.deepEqual(diff.unchanged, ['b.456.js']); // dimensione diversa ma nome uguale: invariato
  assert.deepEqual(diff.remove, ['old.000.js']);
});

test('computeDiff senza uniqueName: hash dal file di stato e dimensione', () => {
  const diff = computeDiff({
    local: scan({
      'same.js': { size: 5, hash: 'h1' },
      'changed.js': { size: 5, hash: 'h2-new' },
      'resized.js': { size: 6, hash: 'h3' },
      'nostate.js': { size: 5, hash: 'h4' },
    }),
    remote: rscan({ 'same.js': { size: 5 }, 'changed.js': { size: 5 }, 'resized.js': { size: 5 }, 'nostate.js': { size: 5 } }),
    state: { 'same.js': { hash: 'h1', size: 5 }, 'changed.js': { hash: 'h2', size: 5 }, 'resized.js': { hash: 'h3', size: 5 } },
  });
  assert.deepEqual(diff.upload.sort(), ['changed.js', 'resized.js']);
  assert.deepEqual(diff.unchanged.sort(), ['nostate.js', 'same.js']);
  assert.equal(diff.reasons['changed.js'], 'contenuto modificato');
  assert.match(diff.reasons['resized.js'], /^dimensione diversa/);
});

test('computeDiff: dir da creare e da rimuovere, rispettando i file remoti ignorati', () => {
  const diff = computeDiff({
    local: scan({ 'x/y/new.js': { size: 1, hash: 'a' } }, ['x', 'x/y']),
    remote: rscan(
      { 'old/a.js': { size: 1 }, 'old/deep/b.js': { size: 1 }, 'keep/c.js': { size: 1 } },
      ['old', 'old/deep', 'keep'],
      ['keep/.htaccess'],
    ),
  });
  assert.deepEqual(diff.createDirs, ['x', 'x/y']);
  assert.deepEqual(diff.removeDirs, ['old/deep', 'old']); // keep contiene un file ignorato: resta
  assert.deepEqual(diff.remove.sort(), ['keep/c.js', 'old/a.js', 'old/deep/b.js']);
});

test('computeDiff con deleteRemote: false non cancella nulla', () => {
  const diff = computeDiff({
    local: scan({}), remote: rscan({ 'a.js': { size: 1 } }, ['d']), deleteRemote: false,
  });
  assert.deepEqual(diff.remove, []);
  assert.deepEqual(diff.removeDirs, []);
});


/* ---------- configurazione ---------- */

test('stateDirFor: rinomina la vecchia dir nascosta .ftp-sync-state', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ftp-sync-test-'));
  try {
    fs.mkdirSync(path.join(dir, '.ftp-sync-state'));
    fs.writeFileSync(path.join(dir, '.ftp-sync-state', 'a.json'), '{}');
    const stateDir = stateDirFor(dir);
    assert.equal(stateDir, path.join(dir, 'ftp-sync-state'));
    assert.ok(fs.existsSync(path.join(stateDir, 'a.json')));
    assert.ok(!fs.existsSync(path.join(dir, '.ftp-sync-state')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test('resolveConfig: errori raccolti, chiavi sconosciute con suggerimento', () => {
  const root = makeProject({});
  const { config, errors } = resolveConfig({
    protocol: 'ftp', host: 'h', user: 'u', remotePath: '/',
    paths: [{ local: 'build', uniquename: true }, { local: 'img', remote: '' }],
    dryrun: true,
  }, path.join(root, 'cfg.mjs'));
  assert.equal(config, null);
  assert.ok(errors.some(e => e.includes('\'password\' obbligatoria')));
  assert.ok(errors.some(e => e.includes('\'uniquename\'') && e.includes('forse \'uniqueName\'')));
  assert.ok(errors.some(e => e.includes('\'dryrun\'') && e.includes('forse \'dryRun\'')));
  assert.ok(errors.some(e => e.startsWith('paths[1]') && e.includes('root')));
});

test('resolveConfig: default e override per dir', () => {
  const root = makeProject({});
  const config = makeConfig(root, { ignore: ['tmp'], deleteRemote: false, dryRun: true }, { remote: 'assets', deleteRemote: true });
  const [p] = config.paths;
  assert.equal(config.port, 21);
  assert.equal(config.dryRun, true);
  assert.equal(p.remoteJoined, 'www/assets');
  assert.equal(p.deleteRemote, true);
  assert.deepEqual(p.ignore, ['.DS_Store', 'Thumbs.db', 'tmp']);
  assert.equal(p.localAbs, path.join(root, 'build'));
});


test('resolveConfig: maxLogFiles', () => {
  const root = makeProject({});
  assert.equal(makeConfig(root).maxLogFiles, 5);
  assert.equal(makeConfig(root, { maxLogFiles: 0 }).maxLogFiles, 0);
  for (const maxLogFiles of [-1, 2.5, '3']) {
    const { errors } = resolveConfig({
      protocol: 'ftp', host: 'h', user: 'u', password: 'p', remotePath: 'www', projectRoot: root,
      maxLogFiles, paths: [{ local: 'build' }],
    }, path.join(root, 'ftp-config.mjs'));
    assert.ok(errors.some(e => e.includes('maxLogFiles')), String(maxLogFiles));
  }
});


test('pruneSyncLogs: conserva gli ultimi log, ignora gli altri file, segnala gli errori', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ftp-sync-log-'));
  const names = [3, 1, 4, 2].map(d => `ftp-sync.2026-01-0${d}-10-00-00.log.md`);
  [...names, 'altro.md'].forEach(f => fs.writeFileSync(path.join(dir, f), ''));

  const { trash, trashed } = fakeTrash();
  assert.deepEqual(await pruneSyncLogs(dir, 0, trash), { removed: [], error: null });
  assert.deepEqual(await pruneSyncLogs(dir, 5, trash), { removed: [], error: null });

  const res = await pruneSyncLogs(dir, 2, trash);
  assert.deepEqual(res.removed, ['ftp-sync.2026-01-01-10-00-00.log.md', 'ftp-sync.2026-01-02-10-00-00.log.md']);
  assert.deepEqual(trashed, res.removed);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['altro.md', 'ftp-sync.2026-01-03-10-00-00.log.md', 'ftp-sync.2026-01-04-10-00-00.log.md']);

  const failed = await pruneSyncLogs(dir, 1, async () => { throw new Error('nessun cestino'); });
  assert.deepEqual(failed.removed, []);
  assert.equal(failed.error.message, 'nessun cestino');
  assert.equal(fs.readdirSync(dir).length, 3);
});


test('resolveConfig: ftpSyncDir', () => {
  const root = makeProject({});
  assert.equal(makeConfig(root).ftpSyncDir, path.join(root, '_private', 'ftp-sync'));
  assert.equal(makeConfig(root, { ftpSyncDir: 'deploy/sync' }).ftpSyncDir, path.join(root, 'deploy', 'sync'));
  const { errors } = resolveConfig({
    protocol: 'ftp', host: 'h', user: 'u', password: 'p', remotePath: 'www', projectRoot: root,
    ftpSyncDir: 42, paths: [{ local: 'build' }],
  }, path.join(root, 'ftp-config.mjs'));
  assert.ok(errors.some(e => e.includes('ftpSyncDir')));
});


/* ---------- sincronizzazione ---------- */

test('runSync: primo caricamento, sync senza modifiche, modifica e cancellazione', async () => {
  const root = makeProject({ 'build/app.js': 'aaa', 'build/css/style.css': 'bbb', 'build/index.html': 'ccc' });
  const config = makeConfig(root, { alwaysLoad: [/\.html$/] });
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build'] });

  assert.equal(await sync(root, config, t), 0);
  assert.equal(t.files.size, 3);
  // index.html (alwaysLoad) caricato per ultimo
  assert.deepEqual(t.ops.filter(o => o[0] === 'upload').at(-1), ['upload', '/home/user/www/build/index.html']);

  // secondo sync: solo l'alwaysLoad
  t.ops.length = 0;
  assert.equal(await sync(root, config, t), 0);
  assert.deepEqual(t.ops, [['upload', '/home/user/www/build/index.html']]);

  // stessa dimensione, contenuto diverso: rilevato tramite file di stato
  writeFiles(root, { 'build/app.js': 'zzz' });
  fs.rmSync(path.join(root, 'build/css'), { recursive: true });
  t.ops.length = 0;
  assert.equal(await sync(root, config, t), 0);
  assert.deepEqual(t.ops, [
    ['upload', '/home/user/www/build/app.js'],
    ['upload', '/home/user/www/build/index.html'],
    ['remove', '/home/user/www/build/css/style.css'],
    ['rmdir', '/home/user/www/build/css'],
  ]);
  assert.equal(t.files.get('/home/user/www/build/app.js').toString(), 'zzz');
});

test('runSync con uniqueName: nessun file di stato', async () => {
  const root = makeProject({ 'build/app.1a.js': 'a' });
  const config = makeConfig(root, {}, { uniqueName: true });
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build'] });
  t.files.set('/home/user/www/build/app.0f.js', Buffer.from('old'));

  assert.equal(await sync(root, config, t), 0);
  assert.deepEqual([...t.files.keys()], ['/home/user/www/build/app.1a.js']);
  assert.ok(!fs.existsSync(path.join(root, '_private', 'ftp-sync', 'ftp-sync-state')));
});

test('runSync: blocco con dir locale vuota o dir remota mancante', async () => {
  const root = makeProject({ 'build/.DS_Store': 'x' });
  const { errors, logger } = collectingLogger();
  const config = makeConfig(root, { createRemote: false });
  const code = await runSync({
    config, transport: fakeTransport(), options: { yes: true }, logger, stateDir: root, logDir: root,
  });
  assert.equal(code, 1);
  assert.match(errors[0], /non contiene file/);

  writeFiles(root, { 'build/a.js': 'a' });
  const t = fakeTransport();
  const res = collectingLogger();
  assert.equal(await runSync({ config, transport: t, options: { yes: true }, logger: res.logger, stateDir: root, logDir: root }), 1);
  assert.match(res.errors[0], /dir remota non trovata/);
  assert.equal(t.ops.length, 0);
});

test('runSync con createRemote (default): la dir remota viene creata', async () => {
  const root = makeProject({ 'build/sub/a.js': 'a' });
  const config = makeConfig(root);
  const t = fakeTransport();
  assert.equal(await sync(root, config, t), 0);
  assert.ok(t.files.has('/home/user/www/build/sub/a.js'));
});

test('runSync in simulazione: nessuna modifica, log scritto', async () => {
  const root = makeProject({ 'build/a.js': 'a', 'build/b.js.map': 'm' });
  const config = makeConfig(root, { dryRun: true, ignore: [/\.map$/] });
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build'] });
  t.files.set('/home/user/www/build/old.js', Buffer.from('o'));

  assert.equal(await sync(root, config, t, { dryRun: true }), 0);
  assert.deepEqual(t.ops, []);
  assert.ok(!fs.existsSync(path.join(root, '_private', 'ftp-sync', 'ftp-sync-state')));

  const log = fs.readFileSync(path.join(root, '_private', 'ftp-sync', 'ftp-sync-dry-run.log.md'), 'utf8');
  assert.match(log, /## 1\. File da caricare \(1\)\n\n- \*\*build\*\* \(1\)\n {2}- \[a\.js\]\(\.\.\/\.\.\/build\/a\.js\) — nuovo/);
  assert.match(log, /## 2\. File da cancellare \(1\)\n\n- \*\*build\*\* \(1\)\n {2}- `old\.js`/);
  assert.match(log, /## 4\. File ignorati \(locali\) \(1\)\n\n- \*\*build\*\* \(1\)\n {2}- \[b\.js\.map\]\(\.\.\/\.\.\/build\/b\.js\.map\)/);

  // ordine delle sezioni: prima per tipo di operazione, poi per dir
  const titles = [...log.matchAll(/^## (.+?) \(/gm)].map(m => m[1]);
  assert.deepEqual(titles, [
    '1. File da caricare', '2. File da cancellare', '3. Dir da creare e da cancellare', '4. File ignorati', '5. File invariati',
  ]);
});

test('runSync in simulazione: conferme richieste, dir saltata segnalata nel log', async () => {
  const root = makeProject({ 'build/a.js': 'a', 'assets/b.css': 'b' });
  const config = makeConfig(root, { paths: [{ name: 'build', local: 'build' }, { local: 'assets' }] });
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build', '/home/user/www/assets'] });
  const questions = [];
  const code = await runSync({
    config, transport: t, options: { dryRun: true }, logger: silentLogger,
    stateDir: path.join(config.ftpSyncDir, 'ftp-sync-state'),
    logDir: config.ftpSyncDir,
    ask: async q => {
      questions.push(q);
      return q.includes('build') ? 'no' : 'yes';
    },
  });
  assert.equal(code, 0);
  assert.equal(questions.length, 3); // scelta delle due dir + conferma finale
  assert.deepEqual(t.ops, []);
  const log = fs.readFileSync(path.join(root, '_private', 'ftp-sync', 'ftp-sync-dry-run.log.md'), 'utf8');
  assert.match(log, /- \*\*build\*\* \(saltata\)/);
});

test('runSync: --only con nome sconosciuto', async () => {
  const root = makeProject({ 'build/a.js': 'a' });
  const { errors, logger } = collectingLogger();
  const code = await runSync({
    config: makeConfig(root), transport: fakeTransport(), options: { only: ['buidl'] }, logger,
    stateDir: root, logDir: root,
  });
  assert.equal(code, 1);
  assert.match(errors[0], /forse 'build'/);
});

test('runSync: log dell\'esecuzione reale con data nel nome, file precedenti mantenuti', async () => {
  const root = makeProject({ 'build/a.js': 'a', 'build/sub/b.js': 'b' });
  const config = makeConfig(root);
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build'] });
  t.files.set('/home/user/www/build/old.js', Buffer.from('o'));
  const logDir = path.join(root, '_private', 'ftp-sync', 'log');
  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(path.join(logDir, 'ftp-sync.2000-01-01-00-00-00.log.md'), 'vecchio');

  assert.equal(await sync(root, config, t), 0);

  const logs = fs.readdirSync(logDir).filter(f => /^ftp-sync\.\d{4}(-\d{2}){5}\.log\.md$/.test(f));
  assert.equal(logs.length, 2);
  const log = fs.readFileSync(path.join(logDir, logs.find(f => !f.startsWith('ftp-sync.2000'))), 'utf8');
  assert.match(log, /## 1\. File caricati \(2\)\n\n- \*\*build\*\* \(2\)\n {2}- \[a\.js\]\(\.\.\/\.\.\/\.\.\/build\/a\.js\) — nuovo/);
  assert.match(log, /## 2\. File cancellati \(1\)\n\n- \*\*build\*\* \(1\)\n {2}- `old\.js`/);
  assert.match(log, /## 3\. Dir create e cancellate \(1\)\n\n- \*\*build\*\* \(1\)\n {2}- \[sub\/\]\(\.\.\/\.\.\/\.\.\/build\/sub\) — creata/);
  assert.doesNotMatch(log, /invariati/i);
});


test('runSync: log più vecchi oltre maxLogFiles spostati nel cestino, con notifica finale', async () => {
  const root = makeProject({ 'build/a.js': 'a' });
  const config = makeConfig(root, { maxLogFiles: 2 });
  const t = fakeTransport({ dirs: ['/home/user/www', '/home/user/www/build'] });
  const logDir = path.join(root, '_private', 'ftp-sync', 'log');
  fs.mkdirSync(logDir, { recursive: true });
  ['2000-01-01', '2000-01-02', '2000-01-03'].forEach(d => fs.writeFileSync(path.join(logDir, `ftp-sync.${d}-00-00-00.log.md`), ''));

  const infos = [];
  const { trash, trashed } = fakeTrash();
  assert.equal(await sync(root, config, t, {}, { logger: { ...silentLogger, info: msg => infos.push(msg) }, trash }), 0);

  assert.deepEqual(trashed, ['ftp-sync.2000-01-01-00-00-00.log.md', 'ftp-sync.2000-01-02-00-00-00.log.md']);
  assert.equal(fs.readdirSync(logDir).length, 2);
  assert.ok(fs.existsSync(path.join(logDir, 'ftp-sync.2000-01-03-00-00-00.log.md')));
  const notice = infos.findIndex(m => /Spostati nel cestino 2 log più vecchi \(maxLogFiles: 2\)/.test(m));
  assert.ok(notice > infos.findIndex(m => /Log delle operazioni in/.test(m)));
});

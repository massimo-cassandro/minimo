import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { insertLogRow, normalizeLogOrder, updateLogFile } from '../dev-tools/update-version/src/update-log-file.mjs';
import { params } from '../dev-tools/update-version/src/params.mjs';

const row = '* 1.2 (17 dic 2026) - nuova $& voce';

test('la nuova riga va in cima, dopo il titolo', () => {
  assert.equal(
    insertLogRow('# Changelog\n\n* 1.1 (a) - x\n* 1.0 (b)\n', row),
    `# Changelog\n\n${row}\n* 1.1 (a) - x\n* 1.0 (b)\n`
  );
});

test('il testo introduttivo resta prima delle voci', () => {
  assert.equal(
    insertLogRow('# Log\n\nIntro\n\n* 1.1 (a)', row),
    `# Log\n\nIntro\n\n${row}\n* 1.1 (a)`
  );
});

test('file senza voci o vuoto', () => {
  assert.equal(insertLogRow('# Changelog\n', row), `# Changelog\n\n${row}\n`);
  assert.equal(insertLogRow('', row), `${row}\n`);
});

test('formato txt, senza titolo', () => {
  const old = '2026-01-01T00:00:00.000Z |              1.1 | x\n',
    txtRow = '2026-12-17T00:00:00.000Z |              1.2 | y';
  assert.equal(insertLogRow(old, txtRow), `${txtRow}\n${old}`);
});

test('updateLogFile crea il file con il titolo e poi aggiunge in cima', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'update-version-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));

  params.logFile = path.join(dir, 'changelog.md');
  params.logRow.fullText = '* 1.1 (a)';
  updateLogFile();
  params.logRow.fullText = row;
  updateLogFile();

  assert.equal(fs.readFileSync(params.logFile, 'utf8'), `# Changelog\n\n${row}\n* 1.1 (a)\n`);
});

test('log dalla voce più vecchia alla più recente: ordine invertito, una sola volta', () => {
  const asc = '# Changelog\n\n* 1.2 (a)\n* 1.9 (b)\n  dettagli\n* 1.10 (c)\n',
    desc = '# Changelog\n\n* 1.10 (c)\n* 1.9 (b)\n  dettagli\n* 1.2 (a)\n';
  assert.equal(normalizeLogOrder(asc), desc);
  assert.equal(normalizeLogOrder(desc), desc);
});

test('inversione nel formato txt', () => {
  const a = '2026-01-01T00:00:00.000Z |            1.9.0 | x',
    b = '2026-02-01T00:00:00.000Z |           1.10.0 | ';
  assert.equal(normalizeLogOrder(`${a}\n${b}\n`), `${b.trimEnd()}\n${a}\n`);
});

test('nessuna inversione senza voci', () => {
  for(const content of ['# Log\n', '']) {
    assert.equal(normalizeLogOrder(content), content);
  }
});

const block = '---\n**Richieste**\n* [x] uno\n  * due\n* 3 giorni\n---';

test('i blocchi tra `---` restano tra le stesse due voci', () => {
  const desc = `# Changelog\n\n* 1.3 (c)\n* 1.2 (b)\n\n${block}\n\n* 1.1 (a)\n`;
  assert.equal(
    normalizeLogOrder(`# Changelog\n\n* 1.1 (a)\n\n${block}\n\n* 1.2 (b)\n* 1.3 (c)\n`),
    desc
  );
  assert.equal(normalizeLogOrder(desc), desc);
});

test('blocco in fondo (log crescente) o in cima: la nuova voce va sopra il blocco', () => {
  const expected = `# Changelog\n\n${row}\n\n${block}\n\n* 1.1 (a)\n* 1.0 (b)\n`;
  assert.equal(
    insertLogRow(normalizeLogOrder(`# Changelog\n\n* 1.0 (b)\n* 1.1 (a)\n\n${block}\n`), row),
    expected
  );
  assert.equal(insertLogRow(`# Changelog\n\n${block}\n\n* 1.1 (a)\n* 1.0 (b)\n`, row), expected);
});

test('un `---` singolo è un separatore, non un blocco', () => {
  assert.equal(
    insertLogRow('# Log\n\nIntro\n\n---\n\n* 1.1 (a)\n', row),
    `# Log\n\nIntro\n\n---\n\n${row}\n* 1.1 (a)\n`
  );
  assert.equal(
    normalizeLogOrder('# Log\n\n* 1.1 (a)\n\n---\n\n* 1.2 (b)\n'),
    '# Log\n\n* 1.2 (b)\n\n---\n\n* 1.1 (a)\n'
  );
});

test('il testo tra due voci è un blocco anche senza `---`', () => {
  const text = '**Richieste**\n\n* [x] uno\n* [x] due\n\nAltro paragrafo';
  assert.equal(
    normalizeLogOrder(`# Log\n\n* 1.1 (a)\n\n${text}\n\n* 1.2 (b)\n* 1.3 (c)\n`),
    `# Log\n\n* 1.3 (c)\n* 1.2 (b)\n\n${text}\n\n* 1.1 (a)\n`
  );
});

test('le righe attaccate a una voce la seguono', () => {
  assert.equal(
    normalizeLogOrder('* 1.1 (a)\n* [x] uno\ntesto\n* 1.2 (b)\n'),
    '* 1.2 (b)\n* 1.1 (a)\n* [x] uno\ntesto\n'
  );
});

test('blocco scritto in cima a un log ancora crescente: resta in cima', () => {
  assert.equal(
    insertLogRow(normalizeLogOrder(`# Log\n\n${block}\n\n* 1.0 (b)\n* 1.1 (a)\n`), row),
    `# Log\n\n${row}\n\n${block}\n\n* 1.1 (a)\n* 1.0 (b)\n`
  );
});

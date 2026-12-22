import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { constitution } from '../lib/constitution.mjs';
import { parseConstitution } from '../lib/parse.mjs';

const empty = '# Constitution\n\n## Rules\n';
const legacy = '\ufeff# Constitution\r\n\r\n## Rules\r\n\r\n1. **Stock.** Never oversell.\r\n<!--\r\n2. A draft.\r\n-->\r\n4. **Prices.** Show tax.\r\n\r\n## Details\r\n\r\n1. More about rule 4.';

async function edit(t, original, answers, tty = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-rules-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
  fs.mkdirSync(path.dirname(file));
  if (original !== null) fs.writeFileSync(file, original);
  const input = new PassThrough();
  const output = new PassThrough();
  input.isTTY = output.isTTY = tty;
  const log = [];
  const done = constitution(root, { input, output, log: s => log.push(s), error: s => log.push(s) });
  for (const answer of answers) {
    await setImmediate();
    for (const key of typeof answer === 'function' ? answer(file) : answer) input.write(key);
    input.write('\r');
  }
  await setImmediate();
  input.end();
  const code = await done;
  assert.deepEqual(fs.readdirSync(path.dirname(file)), original === null ? [] : ['CONSTITUTION.md']);
  return { code, log: log.join('\n'), text: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null };
}

test('a starter can be selected by number and saved only after the preview', async t => {
  const result = await edit(t, empty, ['1', 'yes']);
  const line = '1. **Privacy.** Ask me before sharing user data with a new service.';
  assert.equal(result.code, 0);
  assert.ok(result.log.includes('+ ' + line));
  assert.equal(result.text, empty + '\n' + line + '\n');
  assert.equal(parseConstitution(result.text).length, 1);
});

test('custom rules need no Markdown and get a new number above Details', async t => {
  const { text } = await edit(t, legacy, ['A', 'Siuntimas.', 'Siųsti tik gavus sutikimą.', 'yes']);
  assert.equal(text, legacy.replace('Show tax.', 'Show tax.\r\n5. **Siuntimas.** Siųsti tik gavus sutikimą.'));
});

test('a project rule takes precedence over a starter with the same title', async t => {
  const original = empty + '1. **Privacy.** Never share client names.\n';
  const result = await edit(t, original, ['']);
  assert.doesNotMatch(result.log, /sharing user data/);
  assert.match(result.log, /Never share client names/);
  assert.equal(result.text, original);
});

test('editing keeps the old title with Enter and shows both lines before saving', async t => {
  const clear = process.env.TERM === 'dumb' ? '' : '\x15';
  const result = await edit(t, legacy, ['e', '4', '', clear + 'Show total price.', 'yes']);
  assert.ok(result.log.includes('- 4. **Prices.** Show tax.\n+ 4. **Prices.** Show total price.'), result.log);
  assert.equal(result.text, legacy.replace('Show tax.', 'Show total price.'));
});

test('removing a rule preserves other numbers, comments, Details and line endings', async t => {
  const result = await edit(t, legacy, ['r', '1', 'yes']);
  assert.ok(result.log.includes('- 1. **Stock.** Never oversell.'));
  assert.equal(result.text, legacy.replace('1. **Stock.** Never oversell.\r\n', ''));
});

test('cancel, EOF, Ctrl+C, invalid numbers and hidden text cannot save', async t => {
  for (const answers of [[''], ['1'], ['1', 'y'], ['r', '1', '\x03'], ['r', '2', 'yes'], ['a', 'Privacy', '<!-- hide this', 'yes']]) {
    const result = await edit(t, legacy, answers);
    assert.equal(result.text, legacy);
    assert.match(result.log, /Nothing was changed/);
  }
});

test('piped answers only list the rules and give the AI shortcut', async t => {
  const result = await edit(t, legacy, ['r', '1', 'yes'], false);
  assert.equal(result.text, legacy);
  assert.match(result.log, /4\. Prices\. Show tax\./);
  assert.match(result.log, /simplesdd-constitution/);
});

test('missing files and ambiguous formats are left alone', async t => {
  for (const original of [null, 'A plain document.', '## Rules <!--\nhidden\n-->', empty + '1. Line one\n   continuation', empty + '1. One\n1. Two', empty + '1. Text <!-- comment -->']) {
    const result = await edit(t, original, ['1', 'yes']);
    assert.equal(result.code, 1);
    assert.equal(result.text, original);
  }
});

test('a newer file cannot be overwritten by a stale preview', async t => {
  const result = await edit(t, empty, ['1', file => {
    fs.writeFileSync(file, legacy);
    return 'yes';
  }]);
  assert.equal(result.text, legacy);
  assert.equal(result.code, 1);
  assert.match(result.log, /changed while you were editing/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { changeRule } from '../lib/rules.mjs';
import { parseConstitution } from '../lib/parse.mjs';

const empty = '# Constitution\n\n## Rules\n';
const legacy = '\ufeff# Constitution\r\n\r\n## Rules\r\n\r\n1. **Stock.** Never oversell.\r\n<!--\r\n2. A draft.\r\n-->\r\n4. **Prices.** Show tax.\r\n\r\n## Details\r\n\r\n1. More about rule 4.';

// Makes one change after the other. Returns the last answer and the bytes of the file.
function edit(t, original, ...changes) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-rules-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
  fs.mkdirSync(path.dirname(file));
  if (original !== null) fs.writeFileSync(file, original);
  let error;
  for (const change of changes) error = changeRule(root, change);
  // No temporary file stays behind.
  assert.deepEqual(fs.readdirSync(path.dirname(file)), original === null ? [] : ['CONSTITUTION.md']);
  return { error, text: original === null ? null : fs.readFileSync(file).toString('utf8') };
}

test('the first rules go under the heading, one numbered line each', (t) => {
  const { error, text } = edit(t, empty, { text: 'Never ask people for personal data\nthat the app does not need.' }, { text: '**Money.** Ask me first.' });
  assert.equal(error, null);
  assert.equal(text, `${empty}\n1. Never ask people for personal data that the app does not need.\n2. **Money.** Ask me first.\n`);
  assert.equal(parseConstitution(text).length, 2);
});

test('a new rule gets a new number above Details, and every other byte stays', (t) => {
  const { text } = edit(t, legacy, { text: 'Siųsti tik gavus sutikimą.' });
  assert.equal(text, legacy.replace('Show tax.', 'Show tax.\r\n5. Siųsti tik gavus sutikimą.'));
});

test('a changed rule keeps its number, its bold title and the other lines', (t) => {
  const { error, text } = edit(t, legacy, { n: 4, was: 'Prices. Show tax.', text: 'Prices. Show the total price.' });
  assert.equal(error, null);
  assert.equal(text, legacy.replace('Show tax.', 'Show the total price.'));
});

test('a rule with no text goes away, and the other numbers stay', (t) => {
  const { text } = edit(t, legacy, { n: 1, was: 'Stock. Never oversell.', text: ' ' });
  assert.equal(text, legacy.replace('1. **Stock.** Never oversell.\r\n', ''));
});

test('a rule that changed since the page showed it stays as it is', (t) => {
  for (const change of [{ n: 4, was: 'Prices. Hide tax.', text: 'X' }, { n: 4, was: 'Prices. Hide tax.', text: '' }, { n: 2, was: 'A draft.', text: 'X' }, { n: 9, was: '', text: 'X' }]) {
    const { error, text } = edit(t, legacy, change);
    assert.match(error, /changed a moment ago/);
    assert.equal(text, legacy);
  }
});

test('hidden text, an empty rule and a very long one are not written', (t) => {
  for (const text of ['<!-- hide this', 'one --> two', 'a\u202Eb', '   ', 'x'.repeat(2001)]) {
    const result = edit(t, legacy, { text });
    assert.ok(result.error, JSON.stringify(text.slice(0, 20)));
    assert.equal(result.text, legacy);
  }
});

test('missing files and ambiguous formats are left alone', (t) => {
  for (const original of [null, 'A plain document.', '## Rules <!--\nhidden\n-->', `${empty}1. Line one\n   continuation`, `${empty}1. One\n1. Two`, `${empty}1. Text <!-- comment -->`]) {
    const { error, text } = edit(t, original, { text: 'A rule.' });
    assert.match(error, original === null ? /is missing/ : /cannot change this file safely/);
    assert.equal(text, original);
  }
});

test('a file in another encoding is not touched', (t) => {
  const bytes = Buffer.from([...Buffer.from(empty), 0x31, 0x2e, 0x20, 0xe0, 0x0a]);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-rules-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, bytes);
  assert.throws(() => changeRule(root, { text: 'A rule.' }), /not saved as UTF-8/);
  assert.deepEqual(fs.readFileSync(file), bytes);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readExact, saveAll } from '../lib/files.mjs';

function folder(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-files-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (name) => path.join(root, name);
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(at(name), text);
  // Every file in the folder: a temporary one that stays behind shows up here.
  const all = () => Object.fromEntries(fs.readdirSync(root).sort().map((name) => [name, fs.readFileSync(at(name), 'utf8')]));
  return { root, at, all };
}

test('several files are saved together: new, changed and removed', (t) => {
  const { root, at, all } = folder(t, { a: '1', b: '2', c: '3' });
  saveAll(root, [{ file: at('a'), was: '1', text: 'one' }, { file: at('b'), was: '2', text: null }, { file: at('c'), was: '3', text: '3' }, { file: at('d'), was: null, text: 'new' }]);
  assert.deepEqual(all(), { a: 'one', c: '3', d: 'new' });
});

test('an edit that somebody made a moment ago stays, and the files saved before it get their old text back', (t) => {
  const { root, at, all } = folder(t, { a: '1', b: '2', c: 'their edit' });
  const save = () => saveAll(root, [{ file: at('a'), was: '1', text: 'one' }, { file: at('b'), was: '2', text: null }, { file: at('d'), was: null, text: 'new' }, { file: at('c'), was: '3', text: 'three' }]);
  assert.throws(save, { code: 'CHANGED', message: 'c changed a moment ago. Nothing was changed.' });
  assert.deepEqual(all(), { a: '1', b: '2', c: 'their edit' });
  // The same for a file that is new or gone by now.
  assert.throws(() => saveAll(root, [{ file: at('a'), was: null, text: 'x' }]), { code: 'CHANGED' });
  assert.throws(() => saveAll(root, [{ file: at('e'), was: 'old', text: 'x' }]), /Nothing was changed/);
  assert.deepEqual(all(), { a: '1', b: '2', c: 'their edit' });
});

test('an edit in the very moment of the swap stays, and no second file stays behind', (t) => {
  const { root, at, all } = folder(t, { a: '1' });
  const { renameSync } = fs;
  t.mock.method(fs, 'renameSync', (from, to) => {
    fs.renameSync = renameSync;
    // The other program opened the file before the swap and writes into it now.
    fs.writeFileSync(at('a'), 'their edit');
    renameSync(from, to);
  });
  assert.throws(() => saveAll(root, [{ file: at('a'), was: '1', text: 'one' }]), { code: 'CHANGED' });
  assert.deepEqual(all(), { a: 'their edit' });
});

test('a second file that another program holds for a moment does not make a save fail', (t) => {
  const { root, at, all } = folder(t, { a: '1' });
  const { rmSync } = fs;
  let held = 2;
  t.mock.method(fs, 'rmSync', (file, options) => {
    if (String(file).endsWith('.old') && held-- > 0) throw Object.assign(new Error('held'), { code: 'EPERM' });
    return rmSync(file, options);
  });
  saveAll(root, [{ file: at('a'), was: '1', text: 'one' }]);
  assert.deepEqual(all(), { a: 'one' });
});

test('a read-only file is not written, and no other file either', (t) => {
  const { root, at, all } = folder(t, { a: '1', b: '2' });
  fs.chmodSync(at('b'), 0o444);
  assert.throws(() => saveAll(root, [{ file: at('a'), was: '1', text: 'one' }, { file: at('b'), was: '2', text: 'two' }]), { message: 'b is read-only. Nothing was changed.' });
  fs.chmodSync(at('b'), 0o644);
  assert.deepEqual(all(), { a: '1', b: '2' });
});

test('a file outside the project is neither written nor removed', (t) => {
  const { root, at, all } = folder(t, { a: '1' });
  const outside = folder(t, { b: '2' });
  // A folder can be a link on every system.
  fs.symlinkSync(outside.root, at('link'), 'junction');
  for (const text of ['two', null]) {
    assert.throws(() => saveAll(root, [{ file: at('a'), was: '1', text: 'one' }, { file: path.join(at('link'), 'b'), was: '2', text }]), /b is a link to a place outside this project\. Nothing was changed\./);
  }
  assert.deepEqual(outside.all(), { b: '2' });
  fs.unlinkSync(at('link'));
  assert.deepEqual(all(), { a: '1' });
});

test('a missing file is null, and a file in another encoding is an error', (t) => {
  const { at } = folder(t, { utf8: 'ą\r\n', latin: Buffer.from([0x63, 0x61, 0x66, 0xe9]), utf16: Buffer.from('ab', 'utf16le') });
  assert.equal(readExact(at('nothing')), null);
  assert.equal(readExact(at('utf8')), 'ą\r\n');
  for (const name of ['latin', 'utf16']) assert.throws(() => readExact(at(name)), /is not saved as UTF-8/);
});

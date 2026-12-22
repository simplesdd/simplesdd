import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { load, parseSpecFile, SPEC_COLUMNS } from '../lib/parse.mjs';

function project(t, specs, index) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(new URL('../simplesdd/', import.meta.url), path.join(root, 'simplesdd'), { recursive: true });
  const dir = path.join(root, 'simplesdd', 'specs');
  const rows = ['| Feature | Spec | Code | Built by | E2E |', '| --- | --- | --- | --- | --- |'];
  const mainIdeas = new Set(specs.map(([, parent]) => parent));
  for (const [title, parent, file = 'shop.md'] of specs) {
    rows.push(`| ${title} | ${file} | - | - | - |`);
    const target = path.join(dir, file);
    if (!fs.existsSync(target)) fs.writeFileSync(target, '# Shop\n');
    const line = parent == null ? '' : `Parent: ${parent}\n\n`;
    const details = mainIdeas.has(title) ? '' : '\n### Details\n- Allow pickup.\n';
    fs.appendFileSync(target, `\n## ${title}\n\n${line}> Shoppers can order.\n${details}`);
  }
  fs.writeFileSync(path.join(dir, 'INDEX.md'), index ?? rows.join('\n'));
  return load(root);
}

test('a spec can be both a child and a main idea, independent of file or index order', (t) => {
  assert.deepEqual(SPEC_COLUMNS, ['Feature', 'Spec', 'Code', 'Built by', 'E2E']);
  const { features, problems } = project(t, [
    ['Pickup deadline', 'Store pickup'],
    ['Shopping for pet food', null, 'catalog.md'],
    ['Store pickup', 'Shopping for pet food'],
    ['Pet food filters', 'Shopping for pet food', 'catalog.md'],
  ]);
  assert.deepEqual(problems, []);
  assert.deepEqual(features.map(f => f.parentIndex), [2, null, 1, 1]);
  assert.deepEqual(features.map(f => f.parent), ['Store pickup', null, 'Shopping for pet food', 'Shopping for pet food']);
  assert.ok(features.every(f => f.flags.length === 0 && f.box === null));
});

test('Parent inside the summary, a code fence or the details is ordinary spec text', () => {
  const spec = '## Shop\n~~~\nParent: Example\n~~~\n> Parent: Example.\n### Details\nParent: Example';
  const [block] = parseSpecFile(spec).blocks;
  assert.equal(block.parent, null);
  assert.deepEqual(block.summary, ['Parent: Example.']);
  assert.deepEqual(block.details, ['Parent: Example']);
});

test('a missing, misspelled, empty or repeated parent leaves the spec at the top level', (t) => {
  const { features, problems: all } = project(t, [
    ['Pickup', 'Shop'],
    ['Food', 'food'],
    ['Cat food', ''],
    ['Dog food', 'Food\nParent: Pickup'],
    ['Prices', 'Prices'],
  ]);
  assert.deepEqual(features.map(f => f.parentIndex), [null, null, null, null, null]);
  const problems = all.filter(p => p.level === 'error');
  assert.equal(problems.length, 5);
  assert.ok(problems.every(p => p.level === 'error' && /^specs\/shop.md:\d+$/.test(p.where)));
  assert.ok(problems.some(p => p.where === 'specs/shop.md:5' && p.text.includes('no parent named "Shop"')));
  for (const reason of ['no parent named "food"', 'empty Parent', 'more than one Parent', 'own parent']) {
    assert.ok(problems.some(p => p.text.includes(reason)), reason);
  }
});

test('ambiguous parent titles never attach a spec to an arbitrary row', (t) => {
  const { features, problems } = project(t, [['Food'], ['Food', null, 'catalog.md'], ['Filters', 'Food']]);
  assert.deepEqual(features.map(f => f.parentIndex), [null, null, null]);
  assert.ok(problems.some(p => p.text.includes('Two rows')));
  assert.ok(problems.some(p => p.text.includes('ambiguous parent')));
});

test('a cycle leaves all specs visible and preserves valid children', (t) => {
  const { features, problems: all } = project(t, [['Child', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'A'], ['Other', 'Child']]);
  assert.deepEqual(features.map(f => f.parentIndex), [1, null, null, null, 0]);
  const problems = all.filter(p => p.level === 'error');
  assert.equal(problems.length, 3);
  assert.ok(problems.every(p => p.level === 'error' && p.text.includes('parent cycle')));
});

test('new specs fit older indexes with optional columns and no checkboxes', (t) => {
  const index = [
    '| Status | Feature | Spec | Code | Built by | E2E |',
    '| --- | --- | --- | --- | --- | --- |',
    '| [x] | Shop | shop.md | src/ | - | - |',
    '| - | Pickup | shop.md | - | - | - |',
  ].join('\n');
  const { features, problems } = project(t, [['Shop'], ['Pickup', 'Shop']], index);
  assert.deepEqual(problems, []);
  assert.deepEqual(features.map(f => f.parentIndex), [null, 0]);
  assert.deepEqual(features.map(f => f.status), ['done', null]);
});

test('a main idea needs only a summary, and check says so when it holds Details', (t) => {
  const { features, problems } = project(t, [['Shop'], ['Pickup', 'Shop'], ['Deadline', 'Pickup']]);
  assert.deepEqual(problems, []);
  assert.deepEqual(features.map(f => f.details.length), [0, 0, 1]);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(new URL('../simplesdd/', import.meta.url), path.join(root, 'simplesdd'), { recursive: true });
  const dir = path.join(root, 'simplesdd', 'specs');
  fs.writeFileSync(path.join(dir, 'INDEX.md'), '| Feature | Spec | Code | Built by | E2E |\n| --- | --- | --- | --- | --- |\n| Shop | shop.md | - | - | - |\n| Pickup | shop.md | - | - | - |\n');
  fs.writeFileSync(path.join(dir, 'shop.md'), '# Shop\n\n## Shop\n\n> Shoppers can order.\n\n### Details\n- A list in the main idea.\n\n## Pickup\n\nParent: Shop\n\n> Shoppers can collect.\n');
  const flagged = load(root).problems;
  assert.equal(flagged.length, 2);
  assert.ok(flagged.every(p => p.level === 'warning'));
  assert.ok(flagged.some(p => p.where === 'specs/shop.md:3' && p.text.includes('"Shop" is a main idea')));
  assert.ok(flagged.some(p => p.where === 'specs/shop.md:10' && p.text.includes('"Pickup" has no `### Details`')));
});

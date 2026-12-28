import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { load, parseSpecFile } from '../lib/parse.mjs';

function project(t, specs) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(new URL('../simplesdd/', import.meta.url), path.join(root, 'simplesdd'), { recursive: true });
  const dir = path.join(root, 'simplesdd', 'specs');
  const groups = new Set(specs.map(([, parent]) => parent));
  for (const [title, parent, file = 'shop.md'] of specs) {
    const target = path.join(dir, file);
    if (!fs.existsSync(target)) fs.writeFileSync(target, '# Shop\n');
    const line = parent == null ? '' : `Parent: ${parent}\n\n`;
    const details = groups.has(title) ? '' : '\n### Details\n- Allow pickup.\n';
    fs.appendFileSync(target, `\n## ${title}\n\n${line}> Shoppers can order.\n${details}`);
  }
  // The order of the files is the one of the list.
  fs.appendFileSync(path.join(dir, 'INDEX.md'), `\n${[...new Set(specs.map(([, , file = 'shop.md']) => `- ${file}\n`))].join('')}`);
  return load(root);
}

test('a spec can be both a spec item and a spec group, independent of the file and its place there', (t) => {
  const { features, problems } = project(t, [
    ['Pickup deadline', 'Store pickup'],
    ['Shopping for pet food', null, 'catalog.md'],
    ['Store pickup', 'Shopping for pet food'],
    ['Pet food filters', 'Shopping for pet food', 'catalog.md'],
  ]);
  assert.deepEqual(problems, []);
  assert.deepEqual(features.map(f => f.parentIndex), [1, 2, null, 2]);
  assert.deepEqual(features.map(f => f.parent), ['Store pickup', 'Shopping for pet food', null, 'Shopping for pet food']);
});

test('Parent inside the summary, a code fence or the details is ordinary spec text', () => {
  const spec = '## Shop\n~~~\nParent: Example\n~~~\n> Parent: Example.\n### Details\nParent: Example';
  const [block] = parseSpecFile(spec).blocks;
  assert.deepEqual(block.facts, []);
  assert.deepEqual(block.summary, ['Parent: Example.']);
  assert.deepEqual(block.details, ['Parent: Example']);
});

test('a missing, misspelled or empty parent leaves the spec at the top level, and of two parents the first one counts', (t) => {
  const { features, problems: all } = project(t, [
    ['Pickup', 'Shop'],
    ['Food', 'food'],
    ['Cat food', ''],
    ['Dog food', 'Food\nParent: Pickup'],
    ['Prices', 'Prices'],
  ]);
  assert.deepEqual(features.map(f => f.parentIndex), [null, null, null, 1, null]);
  const problems = all.filter(p => p.level === 'error');
  assert.equal(problems.length, 5);
  assert.ok(problems.every(p => p.level === 'error' && /^specs\/shop.md:\d+$/.test(p.where)));
  assert.ok(problems.some(p => p.where === 'specs/shop.md:5' && p.text.includes('no parent named "Shop"')));
  for (const reason of ['no parent named "food"', 'empty Parent', 'more than one Parent', 'own parent']) {
    assert.ok(problems.some(p => p.text.includes(reason)), reason);
  }
});

test('ambiguous parent titles never attach a spec to an arbitrary spec', (t) => {
  const { features, problems } = project(t, [['Food'], ['Food', null, 'catalog.md'], ['Filters', 'Food']]);
  assert.deepEqual(features.map(f => f.parentIndex), [null, null, null]);
  assert.ok(problems.some(p => p.text.includes('Two specs are named')));
  assert.ok(problems.some(p => p.text.includes('ambiguous parent')));
});

test('a cycle leaves all specs visible and preserves valid children', (t) => {
  const { features, problems: all } = project(t, [['Child', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'A'], ['Other', 'Child']]);
  assert.deepEqual(features.map(f => f.parentIndex), [1, null, null, null, 0]);
  const problems = all.filter(p => p.level === 'error');
  assert.equal(problems.length, 3);
  assert.ok(problems.every(p => p.level === 'error' && p.text.includes('parent cycle')));
});


test('a spec group needs only a summary, and check says so when it holds more', (t) => {
  const { features, problems } = project(t, [['Shop'], ['Pickup', 'Shop'], ['Deadline', 'Pickup']]);
  assert.deepEqual(problems, []);
  assert.deepEqual(features.map(f => f.details.length), [0, 0, 1]);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(new URL('../simplesdd/', import.meta.url), path.join(root, 'simplesdd'), { recursive: true });
  const dir = path.join(root, 'simplesdd', 'specs');
  fs.writeFileSync(path.join(dir, 'shop.md'), '# Shop\n\n## Shop\n\n> Shoppers can order.\n\n### Details\n- A list in the spec group.\n\n## Pickup\n\nParent: Shop\n\n> Shoppers can collect.\n');
  const flagged = load(root).problems;
  // The summary of Pickup says it all: a spec item needs no Details.
  assert.equal(flagged.length, 1);
  assert.equal(flagged[0].level, 'warning');
  assert.ok(flagged.some(p => p.where === 'specs/shop.md:3' && p.text.includes('"Shop" is a spec group')));
});

// Three specs, the last one with a line `Related:`.
function related(t, line, titles = ['Stock', 'Pay, once', 'Refund']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(new URL('../simplesdd/', import.meta.url), path.join(root, 'simplesdd'), { recursive: true });
  const dir = path.join(root, 'simplesdd', 'specs');
  fs.writeFileSync(path.join(dir, 'shop.md'), `# Shop\n\n## Shop\n\n> People buy.\n${titles.map((title, i) => `\n## ${title}\n\nParent: Shop\n${i === titles.length - 1 ? line : ''}\n> People use it.\n`).join('')}`);
  fs.appendFileSync(path.join(dir, 'INDEX.md'), '\n- shop.md\n');
  const { features, problems } = load(root);
  return { names: features.at(-1).related.map((other) => [other.title, other.index]), problems: problems.map((p) => `${p.level} ${p.where} ${p.text}`) };
}

test('Related names other specs, also a title with a comma in it', (t) => {
  assert.deepEqual(related(t, 'Related: Pay, once, Stock\n'), { names: [['Pay, once', 2], ['Stock', 1]], problems: [] });
  assert.deepEqual(related(t, ''), { names: [], problems: [] });
  assert.deepEqual(related(t, 'Related: Stock, Stock\n').names, [['Stock', 1]]);
});

test('check says when Related names no spec, the spec itself, its group or too many', (t) => {
  for (const [line, text] of [
    ['Related: Stocks\n', /^warning specs\/shop\.md:22 "Refund": `Related:` names "Stocks", but no spec has this title\. Use the exact title/],
    ['Related: stock\n', /names "stock", but no spec has this title/],
    ['Related: Refund\n', /names the spec itself\./],
    ['Related: Shop\n', /names its own group\./],
  ]) {
    const { names, problems } = related(t, line);
    assert.deepEqual([names, problems.length], [[], 1], line);
    assert.match(problems[0], text);
  }
  const many = related(t, 'Related: A, B, C, D\n', ['A', 'B', 'C', 'D', 'E']);
  assert.equal(many.names.length, 4);
  assert.match(many.problems.join(), /"E" has 4 related specs\. The limit is 3\./);
});

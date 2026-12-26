import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load, parseVisual, parseStamp, parseE2E, parseSpecFile, readTable, splitRow, countSentences } from '../lib/parse.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const example = path.join(repo, 'examples', 'invoice-app');

// A copy of the empty template, of the small project in test/fixtures/, or of an example.
function project(t, name = '') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-parse-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = name === 'pet-store' ? path.join(repo, 'test', 'fixtures', name) : name ? path.join(repo, 'examples', name) : repo;
  fs.cpSync(path.join(source, 'simplesdd'), path.join(root, 'simplesdd'), { recursive: true });
  return root;
}

test('splitRow keeps an escaped pipe inside a cell', () => {
  assert.deepEqual(splitRow('| a | b \\| c | - |'), ['a', 'b | c', '-']);
});

test('parseStamp reads date, model and effort', () => {
  assert.equal(parseStamp('-'), null);
  assert.deepEqual(parseStamp('2026-12-20 Fable 5.2 (high)'), { raw: '2026-12-20 Fable 5.2 (high)', date: '2026-12-20', model: 'Fable 5.2', effort: 'high', loose: false });
  assert.equal(parseStamp('2026-12-20 Fable 5.2 (?)').effort, '?');
  assert.equal(parseStamp('? Fable 5.2 (high)').date, null);
  assert.equal(parseStamp('2026-12-20 user').model, 'user');
  assert.equal(parseStamp('unknown').model, 'unknown');
  assert.equal(parseStamp('user').loose, false);
  assert.equal(parseStamp('Fable 5.2 (high)').loose, true);
  assert.equal(parseStamp('2026-12-20 Fable 5.2').loose, true);
  assert.equal(parseStamp('`2026-12-20 Fable 5.2 (high)`').model, 'Fable 5.2');
});

test('parseStamp reads every way to write "nobody" as nobody', () => {
  for (const cell of ['', '-', '`-`', '—', '--', 'no', 'None', 'n/a']) assert.equal(parseStamp(cell), null, cell);
  for (const cell of ['', '-', '`-`', '—', 'no', 'N/A']) assert.equal(parseE2E(cell), null, cell);
});

test('parseE2E reads the count, who wrote them and the user check', () => {
  assert.equal(parseE2E('-'), null);
  const full = parseE2E('3 scenarios, 2026-12-20 Fable 5.2 (high), checked by user');
  assert.equal(full.scenarios, 3);
  assert.equal(full.by.model, 'Fable 5.2');
  assert.equal(full.checked, true);
  assert.equal(full.loose, false);
  assert.equal(parseE2E('1 scenario, 2026-12-20 Haiku 5.5 (low)').checked, false);
  assert.equal(parseE2E('yes').loose, true);
  assert.equal(parseE2E('3 scenarios, -').loose, true);
  assert.equal(parseE2E('-, checked by user').loose, true);
});

test('readTable accepts a short line under the header and counts the cells of a row', () => {
  const table = readTable('| Feature | Spec |\n|-|-|\n| Login | auth.md | extra |\n\ntext', 'Feature');
  assert.deepEqual(table.header, ['Feature', 'Spec']);
  assert.equal(table.rows[0].feature, 'Login');
  assert.equal(table.rows[0].cells, 3);
  assert.equal(table.end, 3);
});

test('readTable skips an example in a code block, unless it is the only table', () => {
  const table = (cell) => `| Feature |\n| --- |\n| ${cell} |\n`;
  const code = (text) => `\`\`\`markdown\n${text}\`\`\`\n`;
  assert.equal(readTable(`${code(table('example'))}\n${table('real')}`, 'Feature').rows[0].feature, 'real');
  assert.equal(readTable(code(table('only')), 'Feature').rows[0].feature, 'only');
});

test('parseSpecFile reads title, summary, box, question and details', () => {
  const { area, blocks } = parseSpecFile(
    ['# Export', '', '## PDF export', '', '> One. Two.', '> Three.', '', '- [ ] Details match the summary — keep the limit?', '', '### Details', '- A4.', '- No drafts.', '', '## Second', '> S.', '- [x] Details match the summary', '### Details', '- x'].join('\n'),
  );
  assert.equal(area, 'Export');
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0].summary, ['One. Two.', 'Three.']);
  assert.equal(blocks[0].box, false);
  assert.equal(blocks[0].question, 'keep the limit?');
  assert.deepEqual(blocks[0].details, ['- A4.', '- No drafts.']);
  assert.equal(blocks[1].box, true);
  assert.equal(blocks[1].question, null);
  const ask = (line) => parseSpecFile(`## A\n> S.\n${line}\n### Details\n- x`).blocks[0].question;
  assert.equal(ask('- [ ] Details match the summary. Keep the 30 days?'), 'Keep the 30 days?');
  assert.equal(ask('- [ ] Details match the summary: keep?'), 'keep?');
  assert.equal(ask('- [ ] Details match the summary — .env or config?'), '.env or config?');
});

test('parseSpecFile reads what the agent chose apart from the details, in either order', () => {
  const { blocks } = parseSpecFile([
    '# Shop', '', '## Pickup', '> S.', '', '### Chosen by the agent', '', '- One bag.', '```', '## Not a title', '```', '', '### Details', '- D.', '',
    '## Filters', '> S.', '### Details', '- All.', '### Chosen by the agent ###', '- Sold out stays.', '', '## Alerts', '> S.', '### Details', '- One.',
  ].join('\n'));
  assert.deepEqual(blocks.map((b) => b.chosen), [['- One bag.', '```', '## Not a title', '```'], ['- Sold out stays.'], []]);
  assert.deepEqual(blocks.map((b) => b.details), [['- D.'], ['- All.'], ['- One.']]);
  assert.ok(blocks.every((b) => b.stray.length === 0));
});

test('check reads the list of choices: empty, repeated, too long, twice the same or in the wrong place', (t) => {
  const root = project(t, 'pet-store');
  const file = path.join(root, 'simplesdd/specs/stock.md');
  const check = (body) => {
    fs.writeFileSync(file, `# Stock\n\n## Low stock alerts\n> Staff get an email.\n${body}`);
    return load(root).problems.map((p) => `${p.level} ${p.where} ${p.text}`);
  };
  const heading = '### Chosen by the agent\n';
  // A list of choices is enough: a spec item with nothing more to say needs no Details.
  assert.deepEqual(check(`${heading}- One email.\n`), []);
  assert.deepEqual(check(`${heading}- a\n- b\n- c\n- d\n- e\n### Details\n- f\n`), []);
  const only = (body, words) => {
    const problems = check(body);
    assert.equal(problems.length, 1, problems.join('\n'));
    assert.ok(problems[0].startsWith('warning specs/stock.md:3 "Low stock alerts"') && problems[0].includes(words), problems[0]);
  };
  only(`${heading}### Details\n- One email.\n`, '`### Chosen by the agent` is empty. Remove the heading.');
  only(`${heading}- a\n${heading}- b\n`, 'repeats `### Chosen by the agent` on line 7');
  only(`${heading}- a\n- b\n- c\n- d\n- e\n- f\n`, 'has 6 lines under `### Chosen by the agent`. The limit is 5.');
  only(`${heading}- a\n- a\n`, 'two Chosen by the agent lines say the same: "- a"');
  only(`${heading}- a\n### Details\n- a\n`, 'the same line stands under Chosen by the agent and under Details: "- a"');
  only(`${heading}- b\n### Details\n- a\n- a\n`, 'two Details lines say the same: "- a"');
  only(`A plain line.\n${heading}- a\n`, 'move it under `### Chosen by the agent` or `### Details`');
  only(`\n\`\`\`\nshopper → shop\n\`\`\`\n${heading}- a\n`, 'line 6 is not a summary line');
  assert.deepEqual(check(''), []);
  // The dashboard shows only the summary of a spec group. An architecture topic can have such a list.
  check('### Details\n- One email.\n');
  const group = path.join(root, 'simplesdd/specs/shopping.md');
  fs.writeFileSync(group, fs.readFileSync(group, 'utf8').replace(/(> Shoppers can get the right food for their pet\.\r?\n)/, `$1\n${heading}- a\n`));
  fs.appendFileSync(path.join(root, 'simplesdd/ARCHITECTURE.md'), `\n${heading}- a\n`);
  const texts = load(root).problems.map((p) => p.text);
  assert.equal(texts.length, 1, texts.join('\n'));
  assert.ok(texts.some((text) => text.startsWith('"Shopping for pet food" is a spec group')));
});

test('check names a table and a diagram: the dashboard shows neither', (t) => {
  const root = project(t, 'pet-store');
  const check = (body) => {
    fs.writeFileSync(path.join(root, 'simplesdd/ARCHITECTURE.md'), `# Architecture\n\n## Hosting\n> One server.\n\n${body}`);
    return load(root).problems.map((p) => p.text);
  };
  const table = '| Part | Price |\n| :--- | :--- |\n| Server | 12 € |\n';
  assert.match(check(`### Details\n${table}`).join(), /^"Hosting" holds a table\. The dashboard shows it here as plain characters\. Move it to a visual in `visuals\/`/);
  assert.match(check(`### Chosen by the agent\n${table}`).join(), /holds a table/);
  assert.match(check('### Details\n```mermaid\ngraph LR\n```\n').join(), /holds a diagram/);
  assert.deepEqual(check(`### Details\n- Either a | b.\n\n\`\`\`text\nshopper → shop\n${table}\`\`\`\n`), []);
});

test('a colon after a heading hides nothing, and check names a code block with no end', (t) => {
  const [block] = parseSpecFile('# A\n\n## One\n\n> S.\n\n### Chosen by the agent:\n- Money comes back in 14 days.\n\n### Details:\n- x\n').blocks;
  assert.deepEqual([block.chosen, block.details].map((lines) => lines.filter(Boolean)), [['- Money comes back in 14 days.'], ['- x']]);
  const root = project(t, 'pet-store');
  const file = path.join(root, 'simplesdd', 'specs', 'stock.md');
  const text = fs.readFileSync(file, 'utf8');
  const about = () => load(root).problems.filter((p) => /code block/.test(p.text)).map((p) => p.text);
  fs.writeFileSync(file, text.replace('### Details', '```text\na → b\n```\n\n### Details'));
  assert.deepEqual(about(), []);
  fs.writeFileSync(file, text.replace('### Details', '```text\na → b\n\n### Details'));
  assert.match(about().join(), /the code block that starts on line \d+ has no end/);
});

test('the address of a page may stand in a summary', (t) => {
  const root = project(t, 'pet-store');
  const file = path.join(root, 'simplesdd', 'specs', 'stock.md');
  const text = fs.readFileSync(file, 'utf8');
  for (const [name, count] of [['`/menu`', 0], ['`/staff/orders`', 0], ['`src/orders.js`', 1]]) {
    fs.writeFileSync(file, text.replace(/^> .*$/m, `> Staff see the orders at ${name}.`));
    assert.equal(load(root).problems.filter((p) => /holds a file name/.test(p.text)).length, count, name);
  }
});

test('countSentences counts full stops, not dots inside a word', () => {
  assert.equal(countSentences('One. Two! Three?'), 3);
  assert.equal(countSentences('The file is index.html. Done.'), 2);
  assert.equal(countSentences('Pick a format, e.g. PDF. Done.'), 2);
  assert.equal(countSentences('Lunches are open until ordering closes (žr. Closing time). Done.'), 2);
});

test('the example loads with no problem', () => {
  const data = load(example);
  assert.deepEqual(data.problems, []);
  assert.equal(data.features.length, 8);
  assert.equal(data.decisions.length, 6);
  assert.equal(data.rules.length, 7);
  assert.match(data.constitutionDetails, /^### Tests prove it\n/);
  assert.match(data.constitutionDetails, /### Money is exact/);
  assert.equal(data.architecture.length, 1);
  const login = data.features.find((f) => f.title === 'Google login');
  assert.equal(login.id, null);
  assert.equal(login.status, 'done');
  assert.equal(login.e2e.scenarios, 4);
  assert.equal(login.e2e.checked, true);
  assert.deepEqual(login.flags, []);
  const pdf = data.features.find((f) => f.title === 'PDF export');
  assert.equal(pdf.box, false);
  assert.ok(pdf.question.startsWith('the PDF leaves out'));
  assert.deepEqual(pdf.flags, ['no-simplify', 'no-review', 'no-e2e', 'e2e-not-read', 'no-security', 'question', 'low-effort']);
  const mail = data.features.find((f) => f.title === 'Send an invoice by email');
  assert.ok(mail.flags.includes('self-review'));
  assert.equal(data.decisions.filter((d) => d.active && !d.byUser).length, 1);
});

test('the empty template loads with no problem', () => {
  const data = load(repo);
  assert.deepEqual(data.problems, []);
  assert.equal(data.features.length, 0);
  assert.deepEqual(data.rules, []);
  assert.equal(data.constitutionDetails, '');
  assert.deepEqual(data.architecture, []);
});

test('a project can have no architecture file and any number of rules', (t) => {
  const root = project(t);
  fs.unlinkSync(path.join(root, 'simplesdd/ARCHITECTURE.md'));
  const file = path.join(root, 'simplesdd/CONSTITUTION.md');
  const rules = Array.from({ length: 14 }, (_, i) => `${i + 1}. **Rule ${i + 1}.** Keep it.`);
  fs.writeFileSync(file, ['# Constitution', '## Rules', '<!-- 1. Hidden -->', ...rules, '## Details', '1. A note.'].join('\n'));
  const data = load(root);
  assert.deepEqual(data.problems, []);
  assert.deepEqual(data.architecture, []);
  assert.equal(data.rules.length, 14);
  assert.deepEqual(data.rules[13], { n: 14, title: 'Rule 14', text: 'Keep it.', words: 'Rule 14. Keep it.' });
  assert.equal(data.constitutionDetails, '1. A note.');
  // The message for the chat holds the whole rule as it stands in the file, also when it goes on in a second line.
  fs.writeFileSync(file, '# Constitution\n## Rules\n1. **Never** delete data\n   without asking me.\n2. **Tax.** Show it.');
  assert.deepEqual(load(root).rules.map((r) => r.words), ['Never delete data without asking me.', 'Tax. Show it.']);
  fs.writeFileSync(file, '# Constitution\n## Rules\n- An unnumbered rule.');
  assert.ok(load(root).problems.some(p => p.level === 'warning' && p.where === 'CONSTITUTION.md:3'));
});

test('architecture topics stand alone and can use IDs also used by specs', (t) => {
  const root = project(t, 'pet-store');
  const file = path.join(root, 'simplesdd/ARCHITECTURE.md');
  fs.writeFileSync(file, [
    '# Architecture', '', '## Stock', '<!-- id: store-pickup -->', '> One stock count.', '### Details', '- A single database.',
    '', '## Messages', '> The store sends email.', '### Details', '- The sender lives in `src/mail/`.',
  ].join('\n'));
  const data = load(root);
  assert.deepEqual(data.problems, []);
  assert.equal(data.features.find(f => f.title === 'Store pickup').id, 'store-pickup');
  assert.equal(data.architecture.length, 2);
  const [stock, messages] = data.architecture;
  assert.equal(stock.id, 'store-pickup');
  assert.equal(stock.title, 'Stock');
  assert.deepEqual(stock.summary, ['One stock count.']);
  assert.deepEqual(stock.details, ['- A single database.']);
  assert.equal(messages.id, null);
  assert.deepEqual(messages.details, ['- The sender lives in `src/mail/`.']);
});

test('a malformed architecture file reports hidden text, missing fields, parent lines and duplicate topics', (t) => {
  const root = project(t);
  fs.writeFileSync(path.join(root, 'simplesdd/ARCHITECTURE.md'), [
    '# Architecture', 'Loose text.', '## Storage', 'Parent: Web', '### Details',
    '## storage', '> One database.', '##', '> A missing title.', '### Details', '- A note.', '### Details',
  ].join('\n'));
  const { problems } = load(root);
  assert.ok(problems.every(p => p.where.startsWith('ARCHITECTURE.md:')));
  for (const reason of ['before the first topic', 'Parent', 'no summary', 'is empty', 'Two architecture topics', 'a title', 'repeats `### Details`']) {
    assert.ok(problems.some(p => p.text.includes(reason)), reason);
  }
});

test('only an ID in a block header counts, and fenced text stays literal', () => {
  const { blocks } = parseSpecFile([
    '# Catalog', '<!--', '## Hidden', '<!-- id: hidden -->',
    '## Stock', '<!-- id: atsargų-kiekis-01 -->', '> Show stock.', '### Details',
    '````md', '```', '## Example', '<!-- id: example -->', '````',
    '## Pickup', '~~~', '<!-- id: example -->', '~~~', '> Pick up.', '### Details', '- Sample.',
  ].join('\n'));
  assert.deepEqual(blocks.map(b => b.id), ['atsargų-kiekis-01', null]);
  assert.deepEqual(blocks[0].details, ['````md', '```', '## Example', '<!-- id: example -->', '````']);
});

test('malformed, repeated and duplicate IDs cannot share a confirmation', (t) => {
  const root = project(t, 'pet-store');
  const order = path.join(root, 'simplesdd/specs/stock.md');
  fs.writeFileSync(order, fs.readFileSync(order, 'utf8').replace('id: low-stock-alerts', 'id: shopping'));
  const topic = (title, id) => `## ${title}\n${id}\n> The store has a website.\n### Details\n- Web service.\n`;
  fs.writeFileSync(path.join(root, 'simplesdd/ARCHITECTURE.md'), '# Architecture\n' +
    topic('One', '<!-- id: same -->') + topic('Two', '<!-- id: same -->') +
    topic('Three', '<!-- id: wrong value -->') + topic('Four', '<!-- id: good -->\n<!-- id: another -->'));
  const data = load(root);
  assert.ok(data.problems.every(p => p.level === 'error'));
  assert.equal(data.problems.filter(p => p.text.includes('Duplicate ID')).length, 2);
  assert.equal(data.problems.filter(p => p.text.includes('Write one ID')).length, 2);
  assert.ok(data.architecture.every(b => b.id === null));
  assert.equal(data.features.filter(f => f.id === null).length, 2);
});

test('a visual names what it explains and holds its pictures as data', (t) => {
  const { visuals, problems } = load(path.join(repo, 'examples', 'sample'));
  assert.deepEqual(problems, []);
  assert.deepEqual(visuals.map((v) => [v.file, v.title, v.id]), [['animation.md', 'Visual with an animation', 'visual-with-an-animation'], ['table.md', 'Visual with a table', 'visual-with-a-table']]);
  assert.deepEqual(visuals[0].explains, [{ title: 'Spec item C', kind: 'specs', index: 3 }, { title: 'Architecture topic', kind: 'architecture', index: 0 }]);
  assert.deepEqual(Object.keys(visuals[0].pictures), ['step-1.svg', 'step-2.svg', 'step-3.svg']);
  assert.match(Buffer.from(visuals[0].pictures['step-1.svg'].data, 'base64').toString(), /^<svg xmlns=/);
  // An example in a code block is no title, no ID and no link.
  const guide = parseVisual('# Real\n\nExplains: One\n\n```markdown\n# Not a title\nExplains: Two\n```\n');
  assert.deepEqual([guide.title, guide.explains.map((e) => e.title), guide.body.length], ['Real', ['One'], 4]);
  // Git may change the line ends of an SVG. The picture stays the same.
  const root = project(t, 'sample');
  const file = path.join(root, 'simplesdd', 'visuals', 'step-1.svg');
  const lf = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const data = () => load(root).visuals[0].pictures['step-1.svg'].data;
  fs.writeFileSync(file, lf);
  const before = data();
  fs.writeFileSync(file, lf.replace(/\n/g, '\r\n'));
  assert.equal(data(), before);
});

test('check names what is wrong with a visual', (t) => {
  const root = project(t, 'pet-store');
  const folder = path.join(root, 'simplesdd', 'visuals');
  const check = (text) => {
    fs.writeFileSync(path.join(folder, 'one-bag.md'), text);
    return load(root).problems.map((p) => `${p.level} ${p.where} ${p.text}`).join('\n');
  };
  const good = '# Bag\n<!-- id: bag -->\n\nExplains: Store pickup\n\n';
  assert.equal(check(`${good}- One bag.\n`), '');
  assert.match(check('Explains: Store pickup\n\n- One bag.\n'), /^error visuals\/one-bag\.md The visual has no title/);
  assert.match(check('# Bag\n\n- One bag.\n'), /"Bag" explains no spec/);
  assert.match(check(good), /"Bag" shows nothing/);
  assert.match(check(`${good}Explains: Store Pickup\n\n- a\n`), /error visuals\/one-bag\.md:6 "Bag" explains "Store Pickup", but no spec/);
  assert.match(check(`${good}Explains: Store pickup\n\n- a\n`), /names "Store pickup" twice/);
  assert.match(check(`${good}\`\`\`mermaid\ngraph LR\n\`\`\`\n`), /a language that the dashboard does not draw/);
  assert.match(check(`${good}\`\`\`\na → b\n`), /the code block has no end/);
  // Only a picture that stands in the folder itself is read.
  assert.match(check(`${good}![A](missing.svg)\n`), /the picture visuals\/missing\.svg does not exist/);
  for (const file of ['../CONSTITUTION.md', 'https://example.com/a.png', 'C:\\a.png']) assert.match(check(`${good}![A](${file})\n`), /must stand in `visuals\/`/, file);
  fs.writeFileSync(path.join(folder, 'a.html'), '<p>');
  assert.match(check(`${good}![A](a.html)\n`), /is no picture that a browser shows/);
  fs.writeFileSync(path.join(folder, 'a.svg'), '<svg viewBox="0 0 1 1"></svg>');
  assert.match(check(`${good}![](a.svg)\n`), /say in a few words what the picture shows[\s\S]*does not show in a browser without `xmlns/);
  assert.match(check(`${good}- One bag.\n`), /warning visuals\/a\.svg No visual shows this picture/);
  // A name in other letters opens on Windows only.
  assert.match(check(`${good}![A](A.svg)\n`), /the picture visuals\/A\.svg does not exist\. Write its name with the same capital and small letters/);
  assert.match(check(`${good}![A](constructor)\n`), /is no picture that a browser shows/);
  assert.deepEqual(Object.keys(load(root).visuals[0].pictures), []);
  // A table that the dashboard cannot draw.
  for (const rows of ['| Who | Can |\n| Owner | all |', 'Who | Can\n--- | ---\nOwner | all']) assert.match(check(`${good}${rows}\n`), /a table shows as plain characters/, rows);
  for (const rows of ['| Who | Can |\n| --- | --- |\n| Owner | all |\n| Seller | – |', '```\n| a\n```', '- One | two']) assert.doesNotMatch(check(`${good}${rows}\n`), /plain characters/, rows);
});

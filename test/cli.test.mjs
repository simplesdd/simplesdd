import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { run, VERSION } from '../lib/cli.mjs';
import { cards as cardsOf } from '../lib/confirm.mjs';
import { load } from '../lib/parse.mjs';
import { render } from '../lib/dashboard.mjs';
import { createDashboard, listen, portOf, projectId } from '../lib/server.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sandbox(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

async function cli(cwd, ...argv) {
  const out = [];
  const err = [];
  const code = await run(argv, { cwd, log: (s) => out.push(s), error: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

// The check of a card changes when its words change: then its confirmation is out of date.
const checks = (data) => cardsOf(data).map((card) => card.check);

const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

test('init copies the template and adds the two lines to AGENTS.md', async (t) => {
  const dir = sandbox(t);
  const r = await cli(dir, 'init');
  assert.equal(r.code, 0);
  for (const f of ['CONSTITUTION.md', 'ARCHITECTURE.md', 'WORKFLOW.md', 'specs/INDEX.md', 'decisions/INDEX.md']) {
    assert.equal(fs.readFileSync(path.join(dir, 'simplesdd', f), 'utf8'), fs.readFileSync(path.join(repo, 'simplesdd', f), 'utf8'));
  }
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), '## SimpleSDD\nBefore answering a project request, read `simplesdd/WORKFLOW.md` and follow it.\n');
  assert.match(r.out, /\+ simplesdd\/WORKFLOW\.md/);
  assert.match(r.out, /\+ AGENTS\.md/);
  assert.deepEqual(load(dir).problems, []);
});

test('init stops when simplesdd/ is already there', async (t) => {
  const dir = sandbox(t);
  write(path.join(dir, 'simplesdd', 'mine.md'), 'keep');
  const r = await cli(dir, 'init');
  assert.equal(r.code, 1);
  assert.match(r.err, /already exists/);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'simplesdd')), ['mine.md']);
  assert.equal(fs.existsSync(path.join(dir, 'AGENTS.md')), false);
});

test('the user needs two commands', async (t) => {
  const dir = sandbox(t);
  const { out } = await cli(dir, 'help');
  assert.match(out, /cli init .*\n.*cli dashboard .*\n\nYou need no other command\. Your agent keeps the specs up to date by itself\.\n/);
});

test('update restores a missing architecture and keeps the rules and the technical choices', async t => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const file = name => path.join(dir, 'simplesdd', name + '.md');
  const rules = '# Constitution\n## Rules\n1. Never oversell <stock>.';
  write(file('CONSTITUTION'), rules);
  fs.unlinkSync(file('ARCHITECTURE'));
  const update = await cli(dir, 'update');
  assert.equal(update.code, 0);
  assert.match(update.out, /\+ simplesdd\/ARCHITECTURE\.md/);
  const topic = '# Architecture\n## Storage\n> One inventory database.\n### Details\n- <img src=x onerror=alert(1)>';
  write(file('ARCHITECTURE'), topic);
  assert.equal((await cli(dir, 'update')).code, 0);
  assert.equal(fs.readFileSync(file('CONSTITUTION'), 'utf8'), rules);
  assert.equal(fs.readFileSync(file('ARCHITECTURE'), 'utf8'), topic);
  const html = render(load(dir));
  assert.match(html, /Never oversell &lt;stock&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img|<stock>/);
});

test('update writes only its own two files: every other file keeps each byte', async (t) => {
  const dir = sandbox(t);
  fs.cpSync(path.join(repo, 'examples', 'pet-store', 'simplesdd'), path.join(dir, 'simplesdd'), { recursive: true });
  const at = (name) => path.join(dir, 'simplesdd', name);
  write(at('WORKFLOW.md'), '# SimpleSDD workflow\n\nVersion 0.0.1 · https://simplesdd.dev\n');
  write(at('visuals/README.md'), 'An old guide.\n');
  // Windows line ends, a letter in another encoding and a table of the user are none of its business.
  fs.writeFileSync(at('CONSTITUTION.md'), Buffer.from('# Constitution\r\n\r\n## Rules\r\n1. Atsi\xebmimas.\r\n', 'latin1'));
  write(at('specs/INDEX.md'), '# Specs\n\n| Feature | Spec |\n| :--- | :--- |\n| Pay | shopping.md |\n');
  write(at('specs/mine.md'), '# Mine\n\n## Mine\n\n> People pay (see Pay).\n');
  const bytes = () => Object.fromEntries(fs.readdirSync(at('.'), { recursive: true }).filter((name) => fs.statSync(at(name)).isFile()).map((name) => [name.split(path.sep).join('/'), fs.readFileSync(at(name), 'latin1')]));
  const before = bytes();
  assert.equal((await cli(dir, 'update')).code, 0);
  const after = bytes();
  assert.deepEqual(Object.keys(after), Object.keys(before));
  assert.deepEqual(Object.keys(after).filter((name) => after[name] !== before[name]).sort(), ['WORKFLOW.md', 'visuals/README.md']);
  for (const name of ['WORKFLOW.md', 'visuals/README.md']) assert.equal(fs.readFileSync(at(name), 'utf8'), fs.readFileSync(path.join(repo, 'simplesdd', name), 'utf8'));
});

test('init keeps the text and the line endings of agent files', async (t) => {
  const dir = sandbox(t);
  write(path.join(dir, 'AGENTS.md'), '# Agents\r\n\r\nUse pnpm.\r\n');
  write(path.join(dir, 'CLAUDE.md'), 'Be short.');
  write(path.join(dir, 'GEMINI.md'), '@AGENTS.md\n');
  const r = await cli(dir, 'init');
  assert.equal(r.code, 0);
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), '# Agents\r\n\r\nUse pnpm.\r\n\r\n## SimpleSDD\r\nBefore answering a project request, read `simplesdd/WORKFLOW.md` and follow it.\r\n');
  assert.equal(fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8'), 'Be short.\n\n## SimpleSDD\nBefore answering a project request, read `simplesdd/WORKFLOW.md` and follow it.\n');
  assert.equal(fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf8'), '@AGENTS.md\n');
  assert.match(r.out, /~ AGENTS\.md/);
  assert.match(r.out, /~ CLAUDE\.md/);
  assert.doesNotMatch(r.out, /GEMINI/);
});

test('the list of files takes words after a name and "./", and the dashboard keeps its order', (t) => {
  const dir = sandbox(t);
  const at = (name) => path.join(dir, 'simplesdd', 'specs', name);
  for (const name of ['a', 'b', 'c d']) write(at(`${name}.md`), `# ${name}\n\n## ${name}\n\n> People see it.\n`);
  const order = (list) => { write(at('INDEX.md'), `# Specs\n\n${list}\n`); const data = load(dir); assert.ok(!data.problems.some(({ where }) => where.startsWith('specs/INDEX')), list); return data.features.map(({ spec }) => spec); };
  for (const list of ['- c d.md\n- b.md — the second part\n- a.md: the first part', '- [C](./c d.md)\n- [B](./b.md) — more\n- ./a.md', '- `c d.md`\n- `b.md`: more\n- See a.md first.']) assert.deepEqual(order(list), ['c d.md', 'b.md', 'a.md']);
});

test('update stops the open dashboard of another version', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'WORKFLOW.md'), '# SimpleSDD workflow\n\nVersion 0.0.1 · https://simplesdd.dev\n');
  let stopped = false;
  const { server, project } = createDashboard(dir, { version: '0.0.1', onIdle: () => { stopped = true; } });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const port = await listen(server, portOf(project));
  if (port !== portOf(project)) return t.skip('another program uses the address');
  assert.equal((await cli(dir, 'update')).code, 0);
  assert.ok(stopped);
});

test('a copy of the page shows the old words of a changed spec, like the dashboard', async (t) => {
  const dir = sandbox(t);
  fs.cpSync(path.join(repo, 'examples', 'pet-store'), dir, { recursive: true });
  const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' });
  git('init', '-q');
  git('add', '.');
  git('commit', '-qm', 'One');
  const file = path.join(dir, 'simplesdd', 'specs', 'shopping.md');
  write(file, fs.readFileSync(file, 'utf8').replace('within 30 days', 'within 60 days'));
  await cli(dir, 'dashboard', '--no-open', '--out', 'copy.html');
  assert.match(fs.readFileSync(path.join(dir, 'copy.html'), 'utf8').match(/entries: .*/)[0], /People can send an order back within 30 days\./);
});

test('check accepts two lines of the user with one name, and names a line that the dashboard does not show', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'specs', 'shop.md'), '# Shop\n\n## Pay\n\nNote: ask Ann.\nNote: ask Ben.\n\n> People pay by card.\n');
  assert.match((await cli(dir, 'check')).out, /no problems/);
  write(path.join(dir, 'simplesdd', 'specs', 'shop.md'), '# Shop\n\n## Pay\n\nExplains: Shop\n\n> People pay by card.\n');
  write(path.join(dir, 'simplesdd', 'ARCHITECTURE.md'), '# Architecture\n\n## Hosting\n\nCode: infra/\nAsked by: Ona\n\n> It runs on one server.\n');
  write(path.join(dir, 'simplesdd', 'specs', 'work.md'), '# Work\n\n## Work\n\nNot built yet: nobody can work before March.\n\n> People work here.\n\n## Bags\n\nParent: Work\n\n> People pack bags.\n');
  const { out } = await cli(dir, 'check');
  assert.match(out, /specs\/shop\.md:5 +"Pay": the dashboard does not show the line `Explains:` here\. It belongs in a visual\./);
  assert.match(out, /specs\/work\.md:3 +"Work" is a spec group: the dashboard does not show its line `Not built yet:`\. Move it to a spec of the group\./);
  assert.doesNotMatch(out, /`Asked by:`/);
  assert.match(out, /ARCHITECTURE\.md:5 +"Hosting": the dashboard does not show the line `Code:` here\. Move it to Details\./);
});

test('update and dashboard say so when simplesdd/ is missing', async (t) => {
  const dir = sandbox(t);
  assert.equal((await cli(dir, 'update')).code, 1);
  assert.equal((await cli(dir, 'dashboard', '--no-open')).code, 1);
});

test('check lists what is broken and exits with 1', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'specs', 'INDEX.md'), '# Specs\n\n- [Search](search.md)\n- auth.md\n');
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), '# Auth\n\n## Login\n\nParent: Accounts\nCode: src/\nCode: lib/\n\n> One. Two. Three. Four.\n\n## login\n\nConfirmed: 2026-12-18\n\n> S.\n');
  const r = await cli(dir, 'check');
  assert.equal(r.code, 1);
  assert.match(r.out, /specs\/INDEX\.md:3 +The file specs\/search\.md does not exist/);
  assert.match(r.out, /the summary has 4 sentences/);
  assert.match(r.out, /"Login" has no parent named "Accounts"/);
  assert.match(r.out, /specs\/auth\.md:7 +"Login" has more than one Code line/);
  assert.match(r.out, /Two specs are named "login"/);
  assert.match(r.out, /specs\/auth\.md:13 +"login": this `Confirmed:` line does not count, because it has no check of the words/);
});

test('check passes on the example and finds simplesdd/ from a subfolder', async () => {
  const r = await cli(path.join(repo, 'examples', 'invoice-app', 'simplesdd', 'specs'), 'check');
  assert.equal(r.code, 0);
  assert.match(r.out, /no problems\. 11 specs, 4 decisions, 3 rules, 4 architecture topics\./);
});

test('dashboard writes one page that loads nothing and escapes the Markdown', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'specs', 'x.md'), '# X\n\n## <script>alert(1)</script>\n\nCode: <img src=x>\nReview: <img src=x>\n\n> A <b>summary</b>.\n\n### Details\n- `<img src=x onerror=alert(1)>`\n');
  const out = path.join(dir, 'out', 'page.html');
  const r = await cli(dir, 'dashboard', '--no-open', '--out', out);
  assert.equal(r.code, 0);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('<b>summary</b>'), false);
  assert.equal(html.includes('<img'), false);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.doesNotMatch(html, /<link|<script[^>]+src=|<iframe|url\(|@import/);
});

test('an unknown command and an unknown option exit with 1', async (t) => {
  const dir = sandbox(t);
  assert.equal((await cli(dir, 'deploy')).code, 1);
  assert.equal((await cli(dir, 'check', '--fast')).code, 1);
  assert.equal((await cli(dir, 'help')).code, 0);
});

const LOGIN_SPEC = '# Auth\n\n## Login\n\n> People sign in.\n\n### Details\n- One button.\n';

// A project with one spec. `lines` stand between its title and its summary.
async function oneSpec(t, lines = '') {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), LOGIN_SPEC.replace('## Login\n', `## Login\n\n${lines}\n`));
  return dir;
}

test('a folder named simplesdd that holds no install is not taken as one', async (t) => {
  const dir = sandbox(t);
  write(path.join(dir, 'simplesdd', 'page.html'), 'not an install');
  const child = path.join(dir, 'myapp');
  fs.mkdirSync(child);
  const r = await cli(child, 'update');
  assert.equal(r.code, 1);
  assert.match(r.err, /simplesdd\/ is not in this folder/);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'simplesdd')), ['page.html']);
  assert.equal((await cli(child, 'init')).code, 0);
});

test('init in a subfolder of an installed project stops, unless --dir names the folder', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const sub = path.join(dir, 'src');
  fs.mkdirSync(sub);
  const r = await cli(sub, 'init');
  assert.equal(r.code, 1);
  assert.match(r.err, /already exists in /);
  assert.deepEqual(fs.readdirSync(sub), []);
  assert.equal((await cli(sub, 'init', '--dir', '.')).code, 0);
});

test('init copies nothing when an agent file cannot be written', async (t) => {
  const dir = sandbox(t);
  fs.mkdirSync(path.join(dir, 'AGENTS.md'));
  assert.equal((await cli(dir, 'init')).code, 1);
  assert.equal(fs.existsSync(path.join(dir, 'simplesdd')), false);
  fs.rmdirSync(path.join(dir, 'AGENTS.md'));
  assert.equal((await cli(dir, 'init')).code, 0);
});

test('update keeps a WORKFLOW.md that is newer than the command', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const newer = '# SimpleSDD workflow\n\nVersion 99.0.0 · https://simplesdd.dev\n\nA rule of the future.\n';
  write(path.join(dir, 'simplesdd', 'WORKFLOW.md'), newer);
  const r = await cli(dir, 'update');
  assert.equal(r.code, 1);
  assert.match(r.err, /is version 99\.0\.0/);
  assert.match(r.err, /npx @simplesdd\/cli@latest update/);
  assert.equal(fs.readFileSync(path.join(dir, 'simplesdd', 'WORKFLOW.md'), 'utf8'), newer);
});

test('update brings back a starter file that is missing and says when your edits are gone', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  fs.rmSync(path.join(dir, 'simplesdd', 'specs'), { recursive: true });
  fs.appendFileSync(path.join(dir, 'simplesdd', 'WORKFLOW.md'), '\nMy own rule.\n');
  const before = (await cli(dir, 'check')).out;
  assert.match(before, /specs\/INDEX\.md\s+The file is missing\..*npx @simplesdd\/cli update/);
  const r = await cli(dir, 'update');
  assert.equal(r.code, 0);
  assert.match(r.out, /\+ simplesdd\/specs\/INDEX\.md/);
  assert.match(r.out, /Your own changes in this file are gone/);
  assert.deepEqual(load(dir).problems, []);
});

test('a word after the command and a --dir that does not exist are errors', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const extra = await cli(dir, 'check', 'other-folder');
  assert.equal(extra.code, 1);
  assert.match(extra.err, /Unknown argument: other-folder\. To name the project folder: --dir other-folder/);
  const typo = await cli(dir, 'check', '--dir', 'nope/deeper');
  assert.equal(typo.code, 1);
  assert.match(typo.err, /does not exist/);
  assert.equal((await cli(dir, 'check', '-v')).code, 0);
  assert.equal((await cli(dir, 'help', 'check')).code, 0);
});




test('check warns about what a summary and a spec block must not hold', async (t) => {
  const dir = await oneSpec(t);
  write(
    path.join(dir, 'simplesdd', 'specs', 'auth.md'),
    '# Auth\n\n## Login\n\n> People sign in, e.g. with Google. The code is in `src/auth/login.ts`.\n\nA line that no one sees.\n\n### Details\n- One button.\n',
  );
  const r = await cli(dir, 'check');
  assert.equal(r.code, 0);
  assert.match(r.out, /the summary holds a file name or a name from the code: "`src\/auth\/login\.ts`"/);
  assert.match(r.out, /line 7 is not a summary line/);
  assert.doesNotMatch(r.out, /sentences/);
});

test('a decision is one row', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const index = path.join(dir, 'simplesdd', 'decisions', 'INDEX.md');
  const problems = async (table) => {
    write(index, table);
    return (await cli(dir, 'check')).out.split('\n').filter((line) => line.includes('decisions/'));
  };
  const head = '| Date | Decision | Chosen | Rejected | Why |\n| :--- | :--- | :--- | :--- | :--- |\n';
  assert.deepEqual(await problems(`${head}| 2026-12-06 | Pickup window | 24 hours | 48 hours | Too little food was left. |\n`), []);
  const [d] = load(dir).decisions;
  assert.deepEqual(d, { date: '2026-12-06', title: 'Pickup window', chosen: '24 hours', rejected: '48 hours', why: 'Too little food was left.' });
  assert.match((await problems(`${head}| 2026-12-06 | Pickup window | 24 hours | 48 hours | - |\n`)).join(), /`Why` is empty\. Say in a few words why/);
  assert.match((await problems(`${head}| 2026-12-06 | Pickup window | 24 hours | - | Too little food was left. |\n`)).join(), /`Rejected` is "-"\. A decision names what was rejected/);
  assert.match((await problems('| Date | Decision | Chosen | Rejected |\n| :--- | :--- | :--- | :--- |\n')).join(), /The table has no column: Why\./);
  // A missing column is one problem, not one for each row.
  const cells = { Date: '2026-12-06', Decision: 'Pickup window', Chosen: '24 hours', Rejected: '48 hours', Why: 'Too little food was left.' };
  for (const column of ['Date', 'Rejected', 'Why']) {
    const { [column]: gone, ...rest } = cells;
    const row = (values) => `| ${values.join(' | ')} |\n`;
    const short = await problems(row(Object.keys(rest)) + row(Object.keys(rest).map(() => ':---')) + row(Object.values(rest)));
    assert.equal(short.length, 1, column);
    assert.ok(short[0].includes(`The table has no column: ${column}.`), short[0]);
  }
  // The user can add a column.
  assert.deepEqual(await problems('| Date | Decision | Chosen | Rejected | Why | Status |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| 2026-12-06 | Pickup window | 24 hours | 48 hours | Too little food was left. | Active |\n'), []);
  // A table in a code block is an example.
  const fenced = await problems(`\`\`\`markdown\n${head}| 2026-12-06 | Example | A | B | C |\n\`\`\`\n\n${head}| yesterday | Real | A | B | C |\n`);
  assert.equal(fenced.length, 1);
  assert.match(fenced[0], /"Real": `Date`/);
});

test('the command prints no control character from a Markdown file', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), LOGIN_SPEC.replace('## Login\n', '## Login x\u001b[3A\u001b[J\n\nParent: Shop\n'));
  const r = await cli(dir, 'check');
  assert.equal(r.code, 1);
  assert.equal(r.out.includes('\u001b'), false);
  assert.match(r.out, /"Login x\?\[3A\?\[J" has no parent/);
});

test('the dashboard of a new project says that there are no specs yet', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const html = render(load(dir));
  assert.ok(html.includes('No specs yet. Start a new chat and vibe code as usual. Your agent writes the specs, and they show up here.'));
  assert.doesNotMatch(html, /id="confirmed"|<article id=|<button class="confirm"/);
});

test('check finds rows that a merge conflict or an empty line cut off, and rows with a wrong number of cells', async (t) => {
  const dir = await oneSpec(t);
  const index = path.join(dir, 'simplesdd', 'decisions', 'INDEX.md');
  const head = '| Date | Decision | Chosen | Rejected | Why |\n| :--- | :--- | :--- | :--- | :--- |\n';
  const row = (title) => `| 2026-12-01 | ${title} | Cookie | Token | Safer |\n`;
  const check = async (text) => { write(index, text); return cli(dir, 'check'); };
  const conflict = await check(`${head}${row('One')}<<<<<<< HEAD\n${row('Two')}=======\n${row('Three')}>>>>>>> import\n`);
  assert.equal(conflict.code, 1);
  assert.match(conflict.out, /decisions\/INDEX\.md:4 +The table stops here, but rows follow/);
  assert.match((await check(`${head}${row('One')}\n<!-- week 2 -->\n\n${row('Two')}`)).out, /The table stops here, but rows follow/);
  // A second table and a table in a comment are not rows of the index.
  assert.match((await check(`${head}${row('One')}\n<!--\n${row('Old')}-->\n\n| Key | Meaning |\n| --- | --- |\n| - | nobody |\n`)).out, /no problems/);
  assert.match((await check(`${head}| 2026-12-01 | One | Cookie |\n`)).out, /The row has 3 cells\. The header has 5\. Write `-` in each cell that has no value\./);
  assert.match((await check(`${head}| 2026-12-01 | One | Cookie | a | b | c |\n`)).out, /The row has 6 cells\. The header has 5\. Write a `\|` inside a cell as/);
  const bare = (await check(`${head.split('\n')[0]}\n${row('One')}`)).out;
  assert.match(bare, /The header row is there, but the line under it is missing/);
  assert.doesNotMatch(bare, /No table with a/);
});

test('a word for "not yet" says nothing in a line, but in a decision it can be an option', async (t) => {
  const dir = await oneSpec(t, 'Code: -\nBuilt by: not yet\nE2E: todo\n');
  const [f] = load(dir).features;
  assert.deepEqual([f.code, f.builtBy, f.e2eTest], ['', null, '']);

  // In `Rejected` such a word can be a real option.
  write(path.join(dir, 'simplesdd', 'decisions', 'INDEX.md'), '| Date | Decision | Chosen | Rejected | Why |\n| :--- | :--- | :--- | :--- | :--- |\n| `2026-12-01` | First status | Draft | Pending | Shorter. |\n');
  assert.doesNotMatch((await cli(dir, 'check')).out, /decisions\//);
});

test('the summary check knows short forms and more file names', async (t) => {
  const dir = await oneSpec(t);
  const spec = (summary) => write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), LOGIN_SPEC.replace('> People sign in.', `> ${summary}`));
  spec('A reminder goes out at 9 a.m. on the due date. Prices are shown excl. VAT. You can turn it off.');
  assert.match((await cli(dir, 'check')).out, /no problems/);
  spec('The app is built with Next.js and runs at 5 km/h. See https://example.com/docs/ for more.');
  assert.match((await cli(dir, 'check')).out, /no problems/);
  for (const name of ['config.js', 'report.txt', '.env', 'is_admin', 'src/auth/']) {
    spec(`The settings come from ${name} when the app starts.`);
    assert.match((await cli(dir, 'check')).out, /the summary holds a file name or a name from the code/, name);
  }
  spec('The menu is at `/menu` and the payments are at `/payments`.');
  assert.match((await cli(dir, 'check')).out, /no problems/);
  spec(`${'word '.repeat(51)}end.`);
  assert.match((await cli(dir, 'check')).out, /the summary has 1 sentence and 52 words/);
});

test('the dashboard keeps the stars of two paths in one cell', async (t) => {
  const dir = await oneSpec(t);
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), LOGIN_SPEC.replace('## Login\n', '## Login\n\nCode: `src/auth/**`, `test/auth/**`\n').replace('- One button.', '- **Use `pnpm` only.** The code is in `src/**`.'));
  const html = render(load(dir));
  assert.ok(html.includes('<code>src/auth/**</code>, <code>test/auth/**</code>'));
  assert.ok(html.includes('<strong>Use <code>pnpm</code> only.</strong> The code is in <code>src/**</code>.'));
});

test('init adds its lines to the end of an agent file and leaves the other bytes', async (t) => {
  const dir = sandbox(t);
  const ansi = Buffer.from([0x23, 0x20, 0x54, 0x61, 0x69, 0x73, 0x79, 0x6b, 0x6c, 0xeb, 0x73, 0x0a]); // "# Taisyklës" in Windows-1257
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), ansi);
  fs.writeFileSync(path.join(dir, 'CLAUDE.md'), Buffer.from('\ufeff# Rules\r\n', 'utf16le'));
  const r = await cli(dir, 'init');
  assert.equal(r.code, 0);
  const after = fs.readFileSync(path.join(dir, 'AGENTS.md'));
  assert.ok(after.subarray(0, ansi.length).equals(ansi));
  assert.ok(after.toString('latin1').endsWith('\n## SimpleSDD\nBefore answering a project request, read `simplesdd/WORKFLOW.md` and follow it.\n'));
  assert.match(r.out, /! not changed, it is not UTF-8 text\. Add the two lines by hand: CLAUDE\.md/);
  assert.ok(fs.readFileSync(path.join(dir, 'CLAUDE.md')).equals(Buffer.from('\ufeff# Rules\r\n', 'utf16le')));
});

test('a folder named simplesdd that is no install gets clear advice from every command', async (t) => {
  const dir = sandbox(t);
  write(path.join(dir, 'simplesdd', '__init__.py'), '');
  const init = await cli(dir, 'init');
  assert.equal(init.code, 1);
  assert.match(init.err, /It is not a SimpleSDD folder\. Rename or remove it\./);
  const update = await cli(dir, 'update');
  assert.equal(update.code, 1);
  assert.match(update.err, /is not a SimpleSDD folder\. Nothing was changed\./);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'simplesdd')), ['__init__.py']);
});

test('version and update name the right next step and the folder they use', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  fs.mkdirSync(path.join(dir, 'packages', 'app'), { recursive: true });
  const sub = await cli(dir, 'update', '--dir', 'packages/app');
  assert.match(sub.out, new RegExp(`^Project folder: ${dir.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}`));
  assert.doesNotMatch((await cli(dir, 'update')).out, /Project folder/);

  fs.rmSync(path.join(dir, 'simplesdd', 'WORKFLOW.md'));
  assert.match((await cli(dir, 'version')).out, /simplesdd\/WORKFLOW\.md is missing\. To add it: npx @simplesdd\/cli update/);
});

test('an empty value for --dir or --out is an error', async (t) => {
  const dir = sandbox(t);
  for (const argv of [['init', '--dir', ''], ['check', '--dir='], ['dashboard', '--out=']]) {
    const r = await cli(dir, ...argv);
    assert.equal(r.code, 1);
    assert.match(r.err, /needs a value/);
  }
  assert.equal(fs.existsSync(path.join(dir, 'simplesdd')), false);
});


test('check warns about an API id as model, a file with no title and empty Details', async (t) => {
  const api = await cli(await oneSpec(t, 'Built by: claude-fable-5-2 (high)\n'), 'check');
  assert.equal(api.code, 0);
  assert.match(api.out, /specs\/auth\.md:5 +"Login": `Built by` names the model "claude-fable-5-2 \(high\)"\. That is an API id\./);
  for (const name of ['GPT-5.1 Codex (high)', 'o3-mini (high)']) assert.match((await cli(await oneSpec(t, `Built by: ${name}\n`), 'check')).out, /no problems/, name);
  const dir = await oneSpec(t);
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), LOGIN_SPEC.replace('# Auth\n\n', '').replace('- One button.\n', ''));
  const bare = await cli(dir, 'check');
  assert.match(bare.out, /1 spec, 0 decisions, 0 rules, 0 architecture topics\./);
  assert.match(bare.out, /specs\/auth\.md +The file has no `#` title\. Write the title of its first spec as the first line: `# Login`\./);
  assert.match(bare.out, /"Login": `### Details` is empty/);
  // Without a title of the first spec there is nothing to repeat.
  write(path.join(dir, 'simplesdd', 'specs', 'auth.md'), '##\n\n> People sign in.\n');
  const untitled = (await cli(dir, 'check')).out;
  assert.match(untitled, /Give this spec a title/);
  assert.doesNotMatch(untitled, /has no `#` title/);
});

test('Pet Store shows the spec group, its two spec items, a spec item that stands alone and one checkmark for each', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  assert.deepEqual(data.problems, []);
  const html = render(data, { example: 'Pet Store' });
  assert.match(html, /<span>Example<\/span><\/header>\n<h1>Pet Store<\/h1>/);
  assert.match(html, /<b id="confirmed">0<\/b> of 4 specs confirmed/);
  const cards = html.split('<section id="architecture"')[0].match(/<article .*?<\/article>/gs);
  assert.equal(cards.length, 4);
  // The spec group is a title, the number of its spec items and a summary. It holds no details and no list.
  // Its title is a button that folds the list under the card.
  assert.match(cards[0], /<button class="fold" aria-expanded="true" aria-controls="kids-0"><span class="title" id="name-0">Shopping for pet food<\/span><\/button>\s*<span class="count">2 specs<\/span>\s*<span class="teaser">Shoppers can get the right food for their pet\.<\/span>/);
  assert.doesNotMatch(cards[0], /<details|<summary|<ul|<li/);
  assert.doesNotMatch(html, /Main idea/);
  // A spec item opens and shows the exact behaviour.
  assert.match(cards[2], /<details class="spec">[\s\S]*>Store pickup<\/span>\s*<span class="teaser">Shoppers can reserve a bag/);
  assert.match(cards[2].split('</summary>\n      <div class="body">')[1], /^<ul><li>Food that is out of stock cannot be reserved\./);
  // The name of the file stands beside a spec item only when it says more than its title and its group.
  for (const card of cards.slice(1)) assert.doesNotMatch(card, /class="area"/);
  const alone = { ...data, features: [{ ...data.features[3], area: 'Stock' }] };
  assert.match(render(alone), />Low stock alerts<\/span>\s*<span class="area">Stock<\/span>/);
  for (const card of cards.slice(1)) assert.doesNotMatch(card, /class="fold"|class="count"/);
  // A spec item names the model and the effort that built it, and its end-to-end test.
  assert.doesNotMatch(cards[0], /class="meta"|Built by|E2E/);
  assert.match(cards[2], /<span class="meta"><span>Built by <b>Fable 5\.2<\/b> · high effort<\/span><span class="e2e on" title="e2e\/pickup\.spec\.ts">✓ E2E<\/span><a class="seen" href="#v-0"><svg [^>]+>.*?<\/svg>One bag, from reservation to pickup<\/a><\/span>/);
  assert.match(cards[2], /<summary>Files<\/summary>specs\/shopping\.md · src\/pickup\/ · e2e\/pickup\.spec\.ts<\/details>/);
  assert.match(cards[3], /Built by <b>Haiku 5\.5<\/b> · low effort<\/span><span class="e2e">No E2E<\/span>/);
  // The two spec items sit in one list under the spec group. The list has the id that the title folds.
  assert.equal(html.match(/<ul class="tree"/g).length, 2);
  assert.equal(html.split('</article><ul class="tree" id="kids-0">')[1].split('</ul></li>')[0].match(/<article /g).length, 2);
  // Every spec has one checkmark. It carries no words, only a place for who confirmed.
  for (const [i, card] of cards.entries()) {
    const button = card.match(/<button class="confirm"[\s\S]*?<\/button>/g);
    assert.equal(button.length, 1);
    assert.match(button[0], new RegExp(`aria-label="Confirm ${data.features[i].title}" aria-pressed="false"`));
    assert.equal(button[0].replace(/<svg[\s\S]*?<\/svg>/, '').replace(/<[^>]+>/g, '').trim(), '');
  }
  assert.doesNotMatch(html, /To review|Needs input|Code review/);
});

test('the top row counts the confirmed specs, the end-to-end tests and the models', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const row = () => render(data).match(/<section id="specs"[^>]*>\n<div class="stats">([\s\S]*?)<\/div>\n<div class="views"/)[1];
  const models = () => [...row().matchAll(/<li title="([^"]+)"><i [^>]*><\/i><b>([^<]+)<\/b> (\d+%)<\/li>/g)].map((m) => m.slice(1));
  const bar = () => [...row().matchAll(/<i style="flex:(\d+);background:([^"]+)"><\/i>/g)].map((m) => m.slice(1).join(' '));
  // Every spec can be confirmed, the spec group too: four.
  assert.match(row(), /<i class="ring" id="ring" aria-hidden="true"><\/i><span aria-live="polite"><b id="confirmed">0<\/b> of 4 specs confirmed<\/span>/);
  // A test and a model belong to a spec item. The spec group has none: three.
  assert.match(row(), /<i class="ring" style="--part:67%" aria-hidden="true"><\/i><span><b>2<\/b> of 3 with E2E<\/span>/);
  assert.match(row(), /<ul><li>Built by<\/li>/);
  assert.deepEqual(models(), [['1 spec', 'Fable 5.2', '33%'], ['1 spec', 'Haiku 5.5', '33%'], ['1 spec', 'Sonnet 5.5', '33%']]);
  // The most used model comes first and gets the widest part of the bar.
  data.features[3].builtBy = { model: 'Sonnet 5.5', effort: 'low' };
  assert.deepEqual(models(), [['2 specs', 'Sonnet 5.5', '67%'], ['1 spec', 'Fable 5.2', '33%']]);
  assert.deepEqual(bar(), ['2 var(--m1)', '1 var(--m2)']);
  // A spec with no record gets the last part. A name is text, never markup.
  data.features[1].builtBy = null;
  data.features[2].builtBy = { model: '<i>x', effort: null };
  assert.deepEqual(models(), [['1 spec', '&lt;i&gt;x', '33%'], ['1 spec', 'Sonnet 5.5', '33%'], ['1 spec', 'Not recorded', '33%']]);
  assert.equal(bar().at(-1), '1 var(--line)');
  // Five models get a colour of their own. The rest is one part.
  for (let i = 1; i <= 7; i++) {
    data.features[i] = { ...data.features[2], title: `Spec ${i}`, builtBy: { model: `Model ${i}`, effort: 'low' }, e2eTest: '' };
  }
  assert.deepEqual(models().map(([count, name]) => `${name}: ${count}`), [...[1, 2, 3, 4, 5].map((i) => `Model ${i}: 1 spec`), 'Other: 2 specs']);
  assert.equal(bar().at(-1), '2 var(--m0)');
  assert.match(row(), /<b>0<\/b> of 7 with E2E/);
  // No model on record: no bar.
  for (const f of data.features) f.builtBy = null;
  assert.doesNotMatch(row(), /class="stat models"/);
  assert.match(row(), /of 7 with E2E/);
});

test('the dashboard command names the examples of this package', async (t) => {
  const out = path.join(sandbox(t), 'page.html');
  for (const [folder, name] of [['pet-store', 'Pet Store'], ['chat', 'Chat App'], ['invoice-app', 'Invoice App'], ['sample', 'Sample project']]) {
    const r = await cli(repo, 'dashboard', '--dir', path.join('examples', folder), '--no-open', '--out', out);
    assert.equal(r.code, 0);
    assert.ok(fs.readFileSync(out, 'utf8').includes(`<span>Example</span></header>\n<h1>${name}</h1>`), folder);
  }
});

test('confirmation follows the content of one spec, not its parent, its parts or its code path', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const original = checks(data);
  assert.equal(new Set(original).size, 7);
  // The name of the project folder does not count: another person has it in another place.
  data.name = 'elsewhere';
  assert.deepEqual(checks(data), original);
  // The page shows no Details for a spec group, so they do not count.
  data.features[0].details.push('- A line nobody sees.');
  assert.deepEqual(checks(data), original);
  data.features[0].summary = ['Shoppers can buy food.'];
  const groupChanged = checks(data);
  assert.notEqual(groupChanged[0], original[0]);
  assert.deepEqual(groupChanged.slice(1), original.slice(1));
  data.features[1].details.push('- Show prices.');
  data.features[2].code = 'src/other/';
  const partChanged = checks(data);
  assert.notEqual(partChanged[1], original[1]);
  assert.equal(partChanged[0], groupChanged[0]);
  assert.deepEqual(partChanged.slice(2), original.slice(2));
  // Empty lines and spaces at the end of a line are no words. Neither is the line that a click writes.
  data.features[3].details = ['', ...data.features[3].details.map((line) => `${line}  `)];
  data.features[3].confirmed = { date: '2026-12-27', check: '000000000000' };
  assert.equal(checks(data)[3], partChanged[3]);
});

test('the setup guide shows exactly what init and version print in a new repo', async (t) => {
  const dir = sandbox(t);
  const guide = fs.readFileSync(path.join(repo, 'INSTALL.md'), 'utf8').replace(/\r\n/g, '\n');
  for (const command of ['init', 'version']) {
    const result = await cli(dir, command);
    assert.equal(result.code, 0);
    assert.ok(guide.includes(result.out.trim()), command);
  }
});

test('a spec with no summary cannot be confirmed, and a summary alone can', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  data.features[0].summary = [];
  data.features[1].details = ['  '];
  data.features[1].chosen = [];
  const cards = render(data).match(/<article .*?<\/article>/gs);
  assert.doesNotMatch(cards[0], /<button class="confirm"/);
  assert.match(cards[1], /<button class="confirm"/);
  assert.match(cards[0], /Spec incomplete/);
  assert.match(cards[2], /<button class="confirm"/);
});

test('the card shows what the agent chose above the fold, and the confirmation holds for it', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const cards = () => render(data).match(/<article .*?<\/article>/gs);
  const revision = (i) => checks(data)[i];
  // The list stands under the summary, before the reader opens the spec item.
  const [card, body] = cards()[2].split('<div class="body">');
  assert.match(card, /<div class="chosen"><b>Chosen by the agent<\/b><ul><li>A shopper can reserve one bag at a time\.<\/li>/);
  assert.doesNotMatch(body, /one bag at a time/);
  const original = revision(2);
  data.features[2].chosen = ['- A shopper can reserve <b>two</b> bags at a time.'];
  assert.notEqual(revision(2), original);
  assert.match(cards()[2], /<li>A shopper can reserve &lt;b&gt;two&lt;\/b&gt; bags at a time\.<\/li>/);
  // With nothing chosen there is no list.
  data.features[2].chosen = [];
  assert.doesNotMatch(cards()[2], /class="chosen"/);
  // A list of choices is enough to confirm a spec item.
  Object.assign(data.features[2], { chosen: ['- One bag.'], details: [] });
  assert.match(cards()[2], /<button class="confirm"/);
  // A spec group shows only its summary: the list changes nothing there. An architecture topic shows the list like a spec item.
  const [group, topic] = [revision(0), revision(4)];
  for (const item of [data.features[0], data.architecture[0]]) item.chosen = ['- One backup a day.'];
  assert.equal(revision(0), group);
  assert.doesNotMatch(cards()[0], /class="chosen"/);
  assert.notEqual(revision(4), topic);
  assert.match(cards()[4], /<div class="chosen"><b>Chosen by the agent<\/b><ul><li>One backup a day\.<\/li>/);
});

test('numbered steps keep their numbers in the dashboard', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  data.architecture[0].details = ['1. A shopper pays.', '  - By card only.', '2. The store packs.', '', '- One van.', '3. The van leaves.'];
  const html = render(data);
  assert.ok(html.includes('<ol start="1"><li>A shopper pays.</li><li class="sub">By card only.</li><li>The store packs.</li></ol><ul><li>One van.</li></ul><ol start="3"><li>The van leaves.</li></ol>'));
  // Steps under a point have no list of their own. They write their numbers.
  data.architecture[0].details = ['- In two steps:', '  1. A shopper pays.', '  2. The store packs.', '- After step 2 the van leaves.'];
  assert.ok(render(data).includes('<li>In two steps:</li><li class="sub step">1. A shopper pays.</li><li class="sub step">2. The store packs.</li><li>After step 2 the van leaves.</li>'));
});

test('dashboard escapes the area and the title in every place it shows them', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const name = '"><img src=x>';
  data.features[1].area = `Area ${name}`;
  data.features[1].title = name;
  const html = render(data);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<span class="area">Area &quot;&gt;&lt;img src=x&gt;<\/span>/);
  assert.match(html, /aria-label="Confirm &quot;&gt;&lt;img src=x&gt;"/);
});

test('the dashboard separates specs, architecture and user-owned rules', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const html = render(data, { example: 'Pet Store' });
  assert.deepEqual([...html.matchAll(/<button role="tab"[^>]*>([^<]+)<\/button>/g)].map((m) => m[1]), ['Specs', 'Visuals', 'Architecture', 'Constitution']);
  // Without a visual there is no tab for it.
  assert.doesNotMatch(render({ ...data, visuals: [] }), /tab-visuals|>Visuals<|id="quicker"/);
  assert.match(html, /<a href="#visuals">1 visual<\/a> confirms 2 of these specs with one click<\/p>/);
  // The line stands there only when a visual saves clicks.
  assert.doesNotMatch(render({ ...data, visuals: [{ ...data.visuals[0], explains: data.visuals[0].explains.slice(1) }] }), /id="quicker"/);
  // Review technical topics separately.
  const [body, rules] = html.split('<section id="constitution" role="tabpanel" aria-labelledby="tab-constitution" hidden="until-found">');
  const [specs, others] = body.split('<section id="architecture" role="tabpanel" aria-labelledby="tab-architecture" hidden="until-found">');
  const [architecture, visuals] = others.split('<section id="visuals" role="tabpanel" aria-labelledby="tab-visuals" hidden="until-found">');
  assert.equal(visuals.match(/<article /g).length, 1);
  assert.equal(architecture.match(/<article /g).length, 2);
  // The closed card shows what the agent chose here too.
  assert.match(architecture.split('<div class="body">')[0], /<b>Chosen by the agent<\/b><ul><li>The nightly copy stays on the same server\./);
  assert.match(architecture, /ARCHITECTURE\.md/);
  assert.doesNotMatch(architecture, /Built by|No E2E/);
  assert.match(specs, /<section id="specs" role="tabpanel" aria-labelledby="tab-specs">/);
  assert.equal(specs.match(/<article /g).length, 4);
  assert.doesNotMatch(rules, /<article /);
  assert.equal(rules.match(/<li /g).length, data.rules.length);
  assert.match(rules, /<li data-n="1" data-words="Stock\. Never sell more bags than the store has in stock\."><b>1<\/b><span><strong>Stock\.<\/strong> Never sell more bags than the store has in stock\.<\/span><div class="tools">/);
  // The tab names its file. Each rule has a button to edit and one to remove it, and the last button adds a rule.
  assert.match(rules, /<\/svg>simplesdd\/CONSTITUTION\.md<\/p>/);
  assert.deepEqual([...rules.matchAll(/data-rule="([^"]*)"/g)].map((m) => m[1]), [...data.rules.flatMap(() => ['edit', 'remove']), 'add']);
  // An empty constitution still shows how to add the first rule, and the text of a rule stays text.
  assert.match(render({ ...data, rules: [] }), /<b>No rules yet\.<\/b>[\s\S]*\+ Add a rule<\/button>/);
  assert.match(render({ ...data, rules: [{ n: 1, title: null, text: '', words: 'Say "<b>" & `x`.' }] }), /data-words="Say &quot;&lt;b&gt;&quot; &amp; `x`\."/);
  assert.match(html, /<p id="note" role="status"><\/p>/);
  assert.doesNotMatch(html, /Decision history|<footer|Click a title/);
  for (const d of data.decisions) assert.equal(html.includes(d.title), false, d.title);
});

test('the title of the dashboard is the name of the project, escaped, and a small line above it says what the page is', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  data.name = '"><img src=x>';
  const html = render(data);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<title>&quot;&gt;&lt;img src=x&gt; · SimpleSDD<\/title>/);
  assert.match(html, /<span>Copy<\/span><\/header>\n<h1>&quot;&gt;&lt;img src=x&gt;<\/h1>/);
  assert.match(render(data, { token: 'key' }), /<span>Updates by itself<\/span><\/header>/);
});

test('the lines beside a title name the code, who built it, the end-to-end test and what the project adds', async (t) => {
  const built = async (lines) => load(await oneSpec(t, lines));
  const full = await built('Code: src/auth/, src/api/login.ts\nBuilt by: Fable 5.2 (high)\nE2E: `e2e/login.spec.ts`\nAsked by: Ona\n');
  assert.deepEqual(full.problems, []);
  const [login] = full.features;
  assert.deepEqual([login.code, login.builtBy, login.e2eTest], ['src/auth/, src/api/login.ts', { model: 'Fable 5.2', effort: 'high', ultracode: false }, 'e2e/login.spec.ts']);
  assert.ok(render(full).includes('<summary>Files</summary>specs/auth.md · src/auth/, src/api/login.ts · e2e/login.spec.ts<br>Asked by: Ona</details>'));
  // A comma inside one path is no separator.
  assert.equal((await built('E2E: e2e/{pay,refund}.spec.ts\n')).features[0].e2eTest, 'e2e/{pay,refund}.spec.ts');
  // Several tests stand in one line, with or without the marks of code.
  for (const paths of ['e2e/login.spec.ts, e2e/logout.spec.ts', '`e2e/login.spec.ts`, `e2e/logout.spec.ts`', '`e2e/login.spec.ts`,`e2e/logout.spec.ts`']) {
    const { problems, features } = await built(`E2E: ${paths}\n`);
    assert.deepEqual([problems, features[0].e2eTest], [[], 'e2e/login.spec.ts, e2e/logout.spec.ts']);
  }
  // No effort is fine: the agent does not always know it. No line says: nobody, not yet.
  assert.deepEqual((await built('Built by: GPT-5.2\n')).features[0].builtBy, { model: 'GPT-5.2', effort: null, ultracode: false });
  const none = await built('');
  assert.deepEqual(none.problems, []);
  assert.deepEqual([none.features[0].code, none.features[0].builtBy, none.features[0].e2eTest, none.features[0].confirmed], ['', null, '', null]);
});


test('the card shows ultracode and what the last review and simplification did, and the other lines stand under Files', async (t) => {
  const card = (html) => html.match(/<article id="s-0"[\s\S]*?<\/article>/)[0];
  const data = load(await oneSpec(t, 'Built by: Opus 5.6 (high, ultracode)\nReview: 2 found, 2 fixed\nSimplify: <img src=x> 3 applied\nAsked by: Ona\n'));
  assert.deepEqual(data.problems, []);
  const html = card(render(data));
  assert.ok(html.includes('<span class="meta"><span>Built by <b>Opus 5.6</b> · high effort · ultracode</span><span class="e2e">No E2E</span><span>Review: <b>2 found, 2 fixed</b></span><span>Simplify: <b>&lt;img src=x&gt; 3 applied</b></span></span>'), html);
  assert.match(html, /<summary>Files<\/summary>specs\/auth\.md<br>Asked by: Ona<\/details>/);
  // Under the summary they count too, like the other lines. A second one is an error, and one with no result says nothing.
  const under = await oneSpec(t);
  const file = path.join(under, 'simplesdd', 'specs', 'auth.md');
  write(file, LOGIN_SPEC.replace('> People sign in.\n', '> People sign in.\nReview: 0 found\n'));
  assert.deepEqual([load(under).problems, load(under).features[0].review], [[], '0 found']);
  assert.match((await cli(await oneSpec(t, 'Simplify: 3 applied\nSimplify: 0 applied\n'), 'check')).out, /"Login" has more than one Simplify line\. Keep one\./);
  assert.doesNotMatch(card(render(load(await oneSpec(t, 'Review: -\nSimplify: none\n')))), /Review|Simplify/);
  // Without these lines the card says nothing about them.
  assert.doesNotMatch(card(render(load(await oneSpec(t, 'Built by: Opus 5.6 (high)\n')))), /ultracode|Review|Simplify/);
});

test('the dashboard escapes the model, the effort and the test path', async (t) => {
  const dir = await oneSpec(t, 'Built by: <b>Model</b> (<i>high</i>)\nE2E: e2e/"x".spec.ts\n');
  const html = render(load(dir));
  assert.doesNotMatch(html, /<b>Model<\/b>|<i>high<\/i>|title="e2e\/"x"/);
  assert.match(html, /Built by <b>&lt;b&gt;Model&lt;\/b&gt;<\/b> · &lt;i&gt;high&lt;\/i&gt; effort/);
  assert.match(html, /title="e2e\/&quot;x&quot;\.spec\.ts">✓ E2E/);
});

test('a visual shows its table, its chain and its pictures, and escapes them', () => {
  const data = load(path.join(repo, 'examples', 'sample'));
  const [animation, table] = render(data).split('<section id="visuals"')[1].match(/<article .*?<\/article>/gs);
  // Pictures under each other are one animation. The last one shows everything and stands there first.
  assert.match(animation, /<img src="data:image\/svg\+xml;base64,[^"]+" alt="First step" hidden><img [^>]+ alt="Second step" hidden><img [^>]+ alt="Third step"><figcaption>Third step<\/figcaption><button><span>Play<\/span> <small>5 s<\/small><\/button>/);
  assert.match(animation, /<li>Confirms<\/li><li data-card="s-3"><a href="#s-3"><svg.*?<\/svg>Spec item C<\/a><\/li><li data-card="a-topic-0"><a href="#a-topic-0"><svg.*?<\/svg>Architecture topic<\/a>/s);
  assert.match(table, /<thead><tr[^>]*><th class="no"><\/th><th>Person A<\/th><th>Person B<\/th><\/tr><\/thead><tbody><tr data-row="First thing to do · ✓ · –"><th>First thing to do<\/th><td class="yes">✓<\/td><td class="no">–<\/td><\/tr>/);
  // What the agent chose in the specs stands open: the visual confirms it too.
  assert.match(table, /<details class="files" open><summary>Chosen by the agent · 4<\/summary><b>Spec item A<\/b><ul><li>A choice of the agent<\/li>/);
  const show = (...body) => render({ ...data, visuals: [{ ...data.visuals[1], body }] }).match(/<div class="show">(.*?)<\/div>\n    <ul class="explains">/s)[1];
  assert.equal(show('```', 'shopper → <b>shop</b>', 'shop → bank → shop', '```'),
    '<div class="chain"><p><span>shopper</span><em><i>→</i><span>&lt;b&gt;shop&lt;/b&gt;</span></em></p><p><span>shop</span><em><i>→</i><span>bank</span></em><em><i>→</i><span>shop</span></em></p></div>');
  // A mark keeps its colour when a word follows it. A minus before a number is no mark.
  assert.match(show('| | A |', '| --- | --- |', '| Send | ✓ with <i>codes</i> |', '| Save | – (never) |', '| Limit | -5 |'),
    /<td><span class="yes">✓<\/span> with &lt;i&gt;codes&lt;\/i&gt;<\/td>.*<td><span class="no">–<\/span> \(never\)<\/td>.*<td>-5<\/td>/);
  // Text that is no plain chain keeps its spaces.
  assert.equal(show('```', 'shop → bank', '     → post', '```'), '<pre>shop → bank\n     → post</pre>');
  assert.equal(show('| A |', '| :--- |', '| <i>x |', '- Point'), '<div class="table"><table><thead><tr data-row="A"><th>A</th></tr></thead><tbody><tr data-row="&lt;i&gt;x"><th>&lt;i&gt;x</th></tr></tbody></table></div><ul><li>Point</li></ul>');
  // A picture that was not read is left out.
  assert.equal(show('![A](missing.svg)', '- Point'), '<ul><li>Point</li></ul>');
  // A visual waits for a spec that cannot be confirmed yet, and says why.
  data.features[1].summary = [];
  const waiting = render(data).match(/<article id="v-1".*?<\/article>/s)[0];
  assert.match(waiting, /<aside><p>Spec item A · Incomplete\. Ask your agent to finish it\.<\/p><\/aside>/);
  assert.doesNotMatch(waiting, /<button class="confirm"/);
});

test('a title after "see" links to its card, in any language, and no confirmation changes', () => {
  const data = load(path.join(repo, 'test', 'fixtures', 'pet-store'));
  const keys = (html) => [...html.matchAll(/ data-check="([^"]+)" data-text="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const [group, item, other] = data.features;
  [group.title, item.title, other.title] = ['Orders', 'Closing "time"', 'Closing "time" at night'];
  const card = (index) => render(data).match(new RegExp(`<article id="s-${index}".*?</article>`, 's'))[0].replace(/ data-text="[^"]*"/, '');
  const link = (index, name) => `<a class="see" href="#s-${index}" title="${data.features[index].summary.join(' ').trim()}">${name}</a>`;
  // Each language has its own word, and quotes may stand around the title.
  item.details = ['- Until closing (žr. Orders).', '- Žr. Closing "time" at night, Orders.', '- Orders (see “Orders”), see Order.', '- `žr. Orders` and <b>.'];
  other.details = [];
  const html = card(1);
  assert.ok(html.includes(`Until closing (žr. ${link(0, 'Orders')}).`));
  assert.ok(html.includes(`Žr. ${link(2, 'Closing &quot;time&quot; at night')}, ${link(0, 'Orders')}.`), 'the longest title wins, and a list of titles has one word');
  assert.ok(html.includes(`<li>Orders (see “${link(0, 'Orders')}”), see Order.</li>`), 'a title alone and a part of a title stay text');
  assert.ok(html.includes('<code>žr. Orders</code> and &lt;b&gt;.'));
  // The links stand on the page only: the text that a reader confirms holds none.
  const before = keys(render(data));
  assert.ok(before.every(([, text]) => !text.includes('href')));
  other.title = 'Night';
  assert.deepEqual(keys(render(data))[1], before[1]);
});

test('check names a "(see Title)" that leads nowhere', async (t) => {
  const dir = sandbox(t);
  fs.cpSync(path.join(repo, 'examples', 'sample'), dir, { recursive: true });
  const spec = path.join(dir, 'simplesdd', 'specs', 'area.md');
  const text = fs.readFileSync(spec, 'utf8');
  const line = 'A detail that points to another spec item (see Spec item B)';
  assert.ok(text.includes(line));
  const check = async (words) => {
    write(spec, text.replace(line, words));
    return (await cli(dir, 'check')).out;
  };
  assert.match(await check('A detail (see Old name)'), /specs\/area\.md:\d+ +"\(see Old name\)" leads nowhere: no spec, topic or visual has this title/);
  // The word that this project uses, a title that goes on, and what is no title.
  assert.match(await check('A detail (žr. Spec item B) and (žr. Spec item Bee)'), /"\(žr\. Spec item Bee\)" leads nowhere/);
  assert.match(await check('(see Architecture topic, Spec item B), (see “Spec item C”), (see the bank), (see README.md), (see `Old`)'), /no problems/);
});

test('the confirmation of a visual follows what it shows and its pictures', () => {
  const data = load(path.join(repo, 'examples', 'sample'));
  const key = () => cardsOf(data).find((card) => card.card === 'v-0').check;
  const original = key();
  // The text of a spec has its own confirmation, and a new title changes nothing.
  data.features[3].details = ['- Another detail.'];
  data.features[3].title = data.visuals[0].explains[0].title = 'New title';
  assert.equal(key(), original);
  const { data: picture } = data.visuals[0].pictures['step-2.svg'];
  data.visuals[0].pictures['step-2.svg'].data = `${picture}AAAA`;
  assert.notEqual(key(), original);
  data.visuals[0].pictures['step-2.svg'].data = picture;
  assert.equal(key(), original);
  // Each spec that it explains has its own confirmation.
  data.visuals[0].explains.pop();
  assert.equal(key(), original);
});

test('update adds and renews the guide for visuals and leaves the visuals alone', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const folder = path.join(dir, 'simplesdd', 'visuals');
  const guide = path.join(folder, 'README.md');
  const fresh = fs.readFileSync(guide, 'utf8');
  assert.doesNotMatch((await cli(dir, 'update')).out, /visuals/);
  fs.writeFileSync(path.join(folder, 'mine.md'), '# Mine\n');
  fs.writeFileSync(guide, 'old');
  assert.match((await cli(dir, 'update')).out, /~ simplesdd\/visuals\/README\.md/);
  assert.equal(fs.readFileSync(guide, 'utf8'), fresh);
  fs.rmSync(guide);
  assert.match((await cli(dir, 'update')).out, /\+ simplesdd\/visuals\/README\.md/);
  assert.equal(fs.readFileSync(guide, 'utf8'), fresh);
  assert.equal(fs.readFileSync(path.join(folder, 'mine.md'), 'utf8'), '# Mine\n');
  // A file in place of the folder: nothing is half done.
  fs.rmSync(folder, { recursive: true });
  fs.writeFileSync(folder, '');
  fs.writeFileSync(path.join(dir, 'simplesdd', 'WORKFLOW.md'), 'old');
  assert.match((await cli(dir, 'update')).err, /simplesdd\/visuals must be a folder/);
  assert.equal(fs.readFileSync(path.join(dir, 'simplesdd', 'WORKFLOW.md'), 'utf8'), 'old');
  assert.match((await cli(dir, 'check')).out, /visuals: This must be a folder|This must be a folder/);
});

test('a folder has one dashboard, however its path is typed', { skip: process.platform !== 'win32' }, async (t) => {
  const dir = sandbox(t);
  assert.equal(projectId(dir.toLowerCase()), projectId(dir));
});

// The command starts the real program, and the test stops it.
test('dashboard starts one program for a project, gives the terminal back and says where the page is', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const bin = path.join(repo, 'bin', 'simplesdd.mjs');
  // Without the names of sandboxes, so the test also runs inside one.
  const env = { ...process.env };
  for (const name of ['CODEX_SANDBOX_NETWORK_DISABLED', 'SANDBOX_RUNTIME', 'CURSOR_SANDBOX']) delete env[name];
  const start = (more = {}) => spawnSync(process.execPath, [bin, 'dashboard', '--no-open'], { cwd: path.join(dir, 'simplesdd', 'specs'), encoding: 'utf8', timeout: 20_000, env: { ...env, ...more } });
  const first = start();
  assert.equal(first.status, 0, first.stderr);
  const [address] = first.stdout.match(/http:\/\/127\.0\.0\.1:\d+/);
  const { token, version } = await (await fetch(`${address}/alive`)).json();
  t.after(() => fetch(`${address}/stop`, { method: 'POST', headers: { 'x-simplesdd': token } }).catch(() => {}));
  assert.equal(version, VERSION);
  assert.match(first.stdout, /You can close this terminal\./);
  // The second time the same program answers.
  assert.equal(start().stdout, first.stdout);
  assert.match(await (await fetch(address)).text(), /No specs yet\./);
  // It keeps nothing outside the project.
  assert.deepEqual(fs.readdirSync(dir).sort(), ['AGENTS.md', 'simplesdd']);
  await fetch(`${address}/stop`, { method: 'POST', headers: { 'x-simplesdd': token } });
  const blocked = start({ CODEX_SANDBOX_NETWORK_DISABLED: '1' });
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /Run this in your own terminal, in the project folder: npx @simplesdd\/cli dashboard/);
});


test('the dashboard names the update when the files are from an older version', async (t) => {
  const dir = sandbox(t);
  await cli(dir, 'init');
  const out = () => cli(dir, 'dashboard', '--no-open', '--out', 'page.html');
  assert.doesNotMatch((await out()).out, /update/);
  const file = path.join(dir, 'simplesdd', 'WORKFLOW.md');
  const text = fs.readFileSync(file, 'utf8');
  write(file, text.replace(/^Version \S+/m, 'Version 0.0.1'));
  assert.match((await out()).out, /The files in simplesdd\/ are from version 0\.0\.1\. To update them: npx @simplesdd\/cli@latest update/);
  const first = (await cli(dir, 'update')).out;
  assert.ok(first.includes(`~ simplesdd/WORKFLOW.md      0.0.1 -> ${VERSION}\n`), first);
  assert.match(first, /\nStart a new chat, so that your agent reads the new instructions\./);
  assert.doesNotMatch((await cli(dir, 'update')).out, /Start a new chat/);
  // An older command does not send people with newer files to an update.
  write(file, text.replace(/^Version \S+/m, 'Version 99.0.0'));
  assert.doesNotMatch((await out()).out, /update/);
});

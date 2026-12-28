import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createDashboard, listen, portOf } from '../lib/server.mjs';

const example = fileURLToPath(new URL('./fixtures/pet-store', import.meta.url));

// A copy of Pet Store with its program. `change` edits its files before the start.
async function open(t, { change = () => {}, ...options } = {}) {
  const root = options.root ?? fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-server-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (!options.root) fs.cpSync(example, root, { recursive: true });
  const at = (name) => path.join(root, 'simplesdd', ...name.split('/'));
  const file = (name) => (fs.existsSync(at(name)) ? fs.readFileSync(at(name), 'utf8') : null);
  const write = (name, text) => fs.writeFileSync(at(name), text);
  change({ file, write });
  const { server, token, project } = createDashboard(root, { version: '1.2.3', ...options });
  const port = await listen(server, 0);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  // fetch() cannot set every header, so the requests go out as a browser on another site could send them.
  const ask = (method, where, body, headers = {}) => new Promise((resolve, reject) => {
    const request = http.request({ host: '127.0.0.1', port, path: where, method, headers: { host: `127.0.0.1:${port}`, ...headers } }, (answer) => {
      let text = '';
      answer.setEncoding('utf8').on('data', (chunk) => { text += chunk; }).on('end', () => resolve({ status: answer.statusCode, headers: answer.headers, text, json: () => JSON.parse(text) }));
    });
    request.on('error', reject).end(body && JSON.stringify(body));
  });
  const post = (where, body, headers) => ask('POST', where, body, { 'x-simplesdd': token, ...headers });
  const seen = async () => Object.fromEntries([...(await ask('GET', '/')).text.matchAll(/ data-key="([^"]+)" data-check="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  // Like the button: the first click confirms, the second one takes it back.
  const click = async (key) => {
    const body = { key, seen: await seen() };
    const answer = await post('/confirm', { ...body, confirmed: false });
    return answer.status === 409 ? post('/confirm', { ...body, confirmed: true }) : answer;
  };
  return { root, file, write, port, token, project, ask, post, seen, click };
}

const PICKUP = 'specs:id:store-pickup';
const confirmed = (text) => [...text.matchAll(/^## (.+)\n(?:(?!## )[^\n]*\n)*?Confirmed: \d{4}-\d\d-\d\d · [0-9a-f]{12}$/gm)].map((m) => m[1]);

test('a click writes one line beside the title, with the day and the check, and a second click leaves no trace', async (t) => {
  const { file, click, seen } = await open(t);
  const before = file('specs/shopping.md');
  const { [PICKUP]: check } = await seen();
  const answer = await click(PICKUP);
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.json().entries.map(([key, entry]) => [key, entry.check, entry.text]), [[PICKUP, check, undefined]]);
  assert.match(file('specs/shopping.md'), new RegExp(`\nE2E: e2e/pickup\.spec\.ts\nConfirmed: \\d{4}-\\d\\d-\\d\\d · ${check}\n\n> Shoppers can reserve`));
  assert.deepEqual(confirmed(file('specs/shopping.md')), ['Store pickup']);
  await click(PICKUP);
  assert.equal(file('specs/shopping.md'), before);
});

test('a visual confirms the specs that it explains, in all their files', async (t) => {
  const { file, click } = await open(t);
  const names = ['specs/shopping.md', 'specs/stock.md', 'visuals/one-bag.md'];
  const before = names.map(file);
  await click('visuals:id:one-bag');
  for (const name of names) assert.equal(file(name).match(/^Confirmed: /gm)?.length, 1, name);
  await click('visuals:id:one-bag');
  assert.deepEqual(names.map(file), before);
});

test('the same click in a second window does not take the confirmation back', async (t) => {
  const { file, post, seen } = await open(t);
  const names = ['specs/shopping.md', 'specs/stock.md', 'visuals/one-bag.md'];
  const body = { key: 'visuals:id:one-bag', seen: await seen(), confirmed: false };
  assert.equal((await post('/confirm', body)).status, 200);
  const after = names.map(file);
  const second = await post('/confirm', body);
  assert.equal(second.status, 409);
  assert.deepEqual(second.json(), { stale: true });
  assert.deepEqual(names.map(file), after);
  assert.equal((await post('/confirm', { ...body, confirmed: true })).status, 200);
  assert.doesNotMatch(names.map(file).join(), /^Confirmed: /m);
});

test('Windows line ends stay, also in a new line', async (t) => {
  const { file, click } = await open(t, { change: ({ file: read, write }) => write('specs/shopping.md', read('specs/shopping.md').replaceAll('\n', '\r\n')) });
  const before = file('specs/shopping.md');
  await click(PICKUP);
  assert.match(file('specs/shopping.md'), /\r\nConfirmed: \d{4}-\d\d-\d\d · [0-9a-f]{12}\r\n\r\n> Shoppers/);
  assert.doesNotMatch(file('specs/shopping.md'), /[^\r]\n/);
  await click(PICKUP);
  assert.equal(file('specs/shopping.md'), before);
});

test('words that the reader did not see get no confirmation', async (t) => {
  const { file, write, post, seen } = await open(t);
  const old = await seen();
  write('specs/shopping.md', file('specs/shopping.md').replace('24 hours', '48 hours'));
  const answer = await post('/confirm', { key: PICKUP, seen: old });
  assert.deepEqual([answer.status, answer.json()], [409, { stale: true }]);
  // The same for a visual: a spec that it explains changed.
  assert.equal((await post('/confirm', { key: 'visuals:id:one-bag', seen: old })).status, 409);
  assert.equal((await post('/confirm', { key: 'specs:id:nothing', seen: old })).status, 409);
  assert.doesNotMatch(file('specs/shopping.md'), /^Confirmed:/m);
});

test('a changed spec shows the old words, and an undo of the new confirmation brings them back', async (t) => {
  const { file, write, click, ask } = await open(t);
  await click(PICKUP);
  const line = file('specs/shopping.md').match(/^Confirmed: .*/m)[0];
  write('specs/shopping.md', file('specs/shopping.md').replace('24 hours', '48 hours'));
  const old = async () => JSON.parse((await ask('GET', '/')).text.match(/entries: (\[.*?\]), toggle:/)[1])[0]?.[1];
  assert.match((await old()).text.summary, /24 hours/);
  const [[, entry]] = (await click(PICKUP)).json().entries;
  assert.equal(entry.text, undefined);
  assert.notEqual(file('specs/shopping.md').match(/^Confirmed: .*/m)[0], line);
  const [[, back]] = (await click(PICKUP)).json().entries;
  assert.match(back.text.summary, /24 hours/);
  assert.equal(file('specs/shopping.md').match(/^Confirmed: .*/m)[0], line);
});

test('a program that starts later finds the old words in Git, also after a new title, and without Git it says nothing', async (t) => {
  const first = await open(t);
  await first.click(PICKUP);
  await first.click('visuals:id:one-bag');
  const git = (...args) => execFileSync('git', ['-C', first.root, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' });
  const old = async ({ ask }) => new Map(JSON.parse((await ask('GET', '/')).text.match(/entries: (\[.*?\]), toggle:/)[1]));
  const change = (name, from, to) => first.write(name, first.file(name).replace(from, to));
  git('init', '-q');
  change('specs/stock.md', /^/, '<!-- a note -->\n');
  git('add', '.');
  git('commit', '-qm', 'One');
  change('specs/shopping.md', '## Store pickup', '## Pickup in the shop');
  change('visuals/one-bag.md', 'Explains: Store pickup', 'Explains: Pickup in the shop');
  change('specs/shopping.md', '24 hours', '48 hours');
  git('commit', '-qam', 'Two');
  change('visuals/one-bag.md', '# One bag', '# A bag');
  const entries = await old(await open(t, { root: first.root }));
  assert.equal(entries.get(PICKUP).text.title, 'Store pickup');
  assert.match(entries.get(PICKUP).text.summary, /24 hours/);
  assert.match(entries.get('visuals:id:one-bag').text.title, /^One bag/);
  assert.equal(entries.get('specs:id:low-stock-alerts').text, undefined);
  // The spec moved to another file, and its line with it. Git gets the words only after the program started, for example with a merge.
  first.write('specs/pickup.md', `# Pickup\n\n${first.file('specs/shopping.md').match(/## Pickup in the shop\n[^]*?(?=\n## |$)/)[0]}`.replace('48 hours', '72 hours').replace(/^Parent: .*\n/m, ''));
  change('specs/shopping.md', /## Pickup in the shop\n[^]*?(?=\n## |$)/, '');
  const late = await open(t, { root: first.root });
  assert.match((await old(late)).get(PICKUP).text.summary, /24 hours/);
  fs.renameSync(path.join(first.root, '.git'), path.join(first.root, 'git'));
  assert.equal((await old(await open(t, { root: first.root }))).get(PICKUP).text, undefined);
});

test('a rule is added, changed and removed straight in CONSTITUTION.md', async (t) => {
  const { file, post } = await open(t);
  const before = file('CONSTITUTION.md');
  assert.equal((await post('/rule', { text: 'Never call people at night.' })).status, 200);
  assert.match(file('CONSTITUTION.md'), /\n4\. Never call people at night\.\n$/);
  assert.equal((await post('/rule', { n: 4, was: 'Never call people at night.', text: 'Never call people.' })).status, 200);
  assert.match(file('CONSTITUTION.md'), /\n4\. Never call people\.\n$/);
  const late = await post('/rule', { n: 4, was: 'Never call people at night.', text: '' });
  assert.deepEqual([late.status, late.json().error], [409, 'This rule changed a moment ago. Read it again.']);
  await post('/rule', { n: 4, was: 'Never call people.', text: '' });
  assert.equal(file('CONSTITUTION.md'), before);
});

test('only the page of this program can save: no other site, no other name, no request without the key', async (t) => {
  const { file, ask, post, port, seen } = await open(t);
  const body = { key: PICKUP, seen: await seen() };
  const refused = [
    await post('/confirm', body, { 'x-simplesdd': '' }),
    await post('/confirm', body, { 'x-simplesdd': 'x'.repeat(48) }),
    await post('/confirm', body, { origin: 'https://example.com' }),
    await post('/confirm', body, { origin: 'null' }),
    await post('/confirm', body, { host: `example.com:${port}` }),
    await ask('GET', '/', null, { host: `example.com:${port}` }),
    await ask('GET', '/alive', null, { host: 'example.com' }),
    await ask('PUT', '/confirm', body),
  ];
  assert.deepEqual(refused.map(({ status }) => status), Array(8).fill(403));
  assert.doesNotMatch(file('specs/shopping.md'), /^Confirmed:/m);
  assert.equal((await post('/confirm', body, { origin: `http://127.0.0.1:${port}` })).status, 200);
  // A page can hold no script but its own, stand in no other page and load nothing.
  const { headers } = await ask('GET', '/');
  assert.match(headers['content-security-policy'], /^default-src 'none'; .*connect-src 'self'; script-src 'sha256-[^']+';.* frame-ancestors 'none'$/);
  assert.equal(headers['access-control-allow-origin'], undefined);
  assert.equal((await ask('GET', '/simplesdd/CONSTITUTION.md')).status, 404);
  assert.equal((await post('/confirm', 5)).status, 409);
  assert.equal((await ask('GET', '//')).status, 404);
});

test('an open page hears of a change in the files, but not of its own click', async (t) => {
  const { file, write, ask, post, seen } = await open(t);
  const now = async () => (await ask('GET', '/alive')).json().since;
  const since = (await ask('GET', '/')).text.match(/let since = "([^"]+)"/)[1];
  assert.equal(await now(), since);
  // The answer to a click brings the new stamp, so the page that clicked does not load again.
  const mine = (await post('/confirm', { key: PICKUP, seen: await seen(), since })).json().since;
  assert.notEqual(mine, since);
  assert.equal(await now(), mine);
  // A change just before the click: the page keeps its old stamp and loads again.
  write('specs/stock.md', `${file('specs/stock.md')}\n`);
  assert.notEqual(await now(), mine);
  assert.equal((await post('/rule', { text: 'Never call people.', since: mine })).json().since, mine);
  assert.notEqual(await now(), mine);
});

test('an edit during a click stays, gets no confirmation that nobody gave, and the page hears of it', async (t) => {
  const { root, file, write, post, seen, ask } = await open(t);
  const spec = path.join(root, 'simplesdd', 'specs', 'shopping.md');
  const before = file('specs/shopping.md');
  const { readFileSync, renameSync } = fs;
  const edit = (text) => {
    [fs.readFileSync, fs.renameSync] = [readFileSync, renameSync];
    write('specs/shopping.md', text);
  };
  t.after(() => { [fs.readFileSync, fs.renameSync] = [readFileSync, renameSync]; });
  const shown = await seen();
  const other = before.replace('reserve a bag', 'reserve a big bag');
  assert.notEqual(other, before);
  // The words of the clicked spec change: at each look at the file, and at the swap.
  for (const look of [1, 2, 3, 'swap']) {
    write('specs/shopping.md', before);
    let n = 0;
    if (look === 'swap') fs.renameSync = (from, to) => { if (to === fs.realpathSync(spec)) edit(other); return renameSync(from, to); };
    else fs.readFileSync = (name, ...rest) => { if (String(name).endsWith('shopping.md') && ++n === look) edit(other); return readFileSync(name, ...rest); };
    const answer = await post('/confirm', { key: PICKUP, seen: shown });
    assert.equal(fs.readFileSync, readFileSync, `the edit came: ${look}`);
    assert.equal(answer.status, 409, String(look));
    assert.equal(file('specs/shopping.md'), other);
  }
  // Another part of the same file changes right after the swap: the click counts, and the page loads again.
  write('specs/shopping.md', before);
  const { since } = (await ask('GET', '/alive')).json();
  fs.renameSync = (from, to) => { renameSync(from, to); if (to === fs.realpathSync(spec)) edit(`${file('specs/shopping.md')}<!-- a note -->\n`); };
  const answer = await post('/confirm', { key: PICKUP, seen: shown, since });
  assert.equal(answer.status, 200);
  assert.match(file('specs/shopping.md'), /Confirmed: [^]*<!-- a note -->\n$/);
  assert.notEqual(answer.json().since, (await ask('GET', '/alive')).json().since);
});

test('a spec file that gets another name during a click is read again', async (t) => {
  const { root, post, seen, file } = await open(t);
  const known = await seen();
  const [from, to] = ['shopping.md', 'shop.md'].map((name) => path.join(root, 'simplesdd', 'specs', name));
  // The rename comes after the click read the texts and before it writes its line.
  const read = fs.readFileSync;
  let reads = 0;
  t.mock.method(fs, 'readFileSync', (name, ...rest) => {
    if (path.resolve(String(name)) === from && ++reads === 2) fs.renameSync(from, to);
    return read(name, ...rest);
  });
  const answer = await post('/confirm', { key: PICKUP, seen: known });
  t.mock.restoreAll();
  assert.ok(reads >= 2);
  assert.equal(answer.status, 200, answer.text);
  assert.match(file('specs/shop.md'), /^Confirmed: /m);
});

test('the program stops by itself when no page asks any more, and on request', async (t) => {
  let stopped = 0;
  const { ask, post, project } = await open(t, { idle: 600, onIdle: () => { stopped++; } });
  // As long as a page asks, it goes on.
  for (let i = 0; i < 9; i++) {
    const alive = (await ask('GET', '/alive')).json();
    assert.deepEqual([alive.project, alive.version, stopped], [project, '1.2.3', 0]);
    await sleep(100);
  }
  // A busy computer counts the 600 milliseconds slower.
  for (let i = 0; i < 200 && !stopped; i++) await sleep(50);
  assert.equal(stopped, 1);
  await post('/stop');
  assert.equal(stopped, 2);
});

test('another site can link to the dashboard, but not use it', async (t) => {
  const { ask } = await open(t);
  const from = (site, dest, where = '/') => ask('GET', where, null, { 'sec-fetch-site': site, 'sec-fetch-dest': dest }).then(({ status }) => status);
  assert.deepEqual([await from('cross-site', 'document'), await from('none', 'document'), await from('same-origin', 'empty', '/alive')], [200, 200, 200]);
  assert.deepEqual([await from('cross-site', 'iframe'), await from('cross-site', 'empty', '/alive'), await from('same-site', 'script', '/alive'), await from('cross-site', 'document', '/alive')], [403, 403, 403, 403]);
});

test('a project keeps its address, and a taken one leads to the next', async (t) => {
  assert.equal(portOf('00000001ffffffffffff'), 47001);
  const [one, two] = [http.createServer(), http.createServer()];
  t.after(() => [one, two].forEach((server) => server.close()));
  const port = await listen(one, 0);
  // The program of the same project is there: this one is not needed.
  assert.equal(await listen(two, port, async (at) => at === port), port);
  assert.equal(two.listening, false);
  assert.notEqual(await listen(two, port), port);
});

test('a click that cannot be saved in all files changes none of them', async (t) => {
  const { root, file, click } = await open(t);
  const names = ['specs/shopping.md', 'specs/stock.md', 'visuals/one-bag.md'];
  await click('specs:id:pet-food-filters');
  const before = names.map(file);
  const locked = path.join(root, 'simplesdd', 'specs', 'stock.md');
  fs.chmodSync(locked, 0o444);
  const answer = await click('visuals:id:one-bag');
  fs.chmodSync(locked, 0o644);
  assert.deepEqual([answer.status, answer.json().error], [500, 'Not saved. stock.md is read-only. Nothing was changed.']);
  assert.deepEqual(names.map(file), before);
  // The next click is a first click, not an undo.
  assert.equal((await click('visuals:id:one-bag')).status, 200);
  assert.equal(names.flatMap((name) => file(name).match(/^Confirmed: /gm)).length, 4);
});

test('a file that is not saved as UTF-8 is never overwritten', async (t) => {
  const { root, file, click } = await open(t);
  const at = path.join(root, 'simplesdd', 'specs', 'stock.md');
  const bytes = Buffer.concat([Buffer.from(file('specs/stock.md')), Buffer.from([0xe9])]);
  fs.writeFileSync(at, bytes);
  const answer = await click('specs:id:low-stock-alerts');
  assert.deepEqual([answer.status, /stock\.md is not saved as UTF-8/.test(answer.json().error)], [500, true]);
  assert.deepEqual(fs.readFileSync(at), bytes);
});

test('a link to a place outside the project is not written through', { skip: process.platform === 'win32' }, async (t) => {
  const { root, click } = await open(t);
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-outside-'));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  const spec = path.join(root, 'simplesdd', 'specs', 'shopping.md');
  const text = fs.readFileSync(spec, 'utf8');
  fs.writeFileSync(path.join(outside, 'x.md'), text);
  fs.rmSync(spec);
  fs.symlinkSync(path.join(outside, 'x.md'), spec);
  const answer = await click(PICKUP);
  assert.equal(answer.status, 500);
  assert.equal(fs.readFileSync(path.join(outside, 'x.md'), 'utf8'), text);
});

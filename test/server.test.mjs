import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createDashboard, listen, portOf } from '../lib/server.mjs';

const example = fileURLToPath(new URL('./fixtures/pet-store', import.meta.url));

// A copy of Pet Store with its program. `change` edits its files before the start.
async function open(t, { change = () => {}, ...options } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-server-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(example, root, { recursive: true });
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
  const click = async (key) => post('/confirm', { key, seen: await seen() });
  return { root, file, write, port, token, project, ask, post, seen, click };
}

const PICKUP = 'specs:id:store-pickup';
const confirmed = (text) => [...text.matchAll(/^## (.+)\n(?:(?!## )[^\n]*\n)*?Confirmed: \d{4}-\d\d-\d\d$/gm)].map((m) => m[1]);

test('a click writes the date into the spec and the words into CONFIRMED.md, and a second click leaves no trace', async (t) => {
  const { file, click } = await open(t);
  const before = file('specs/shopping.md');
  assert.equal(file('CONFIRMED.md'), null);
  const answer = await click(PICKUP);
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.json().entries.map(([key]) => key), [PICKUP]);
  assert.match(file('specs/shopping.md'), /Parent: Shopping for pet food\n\nConfirmed: \d{4}-\d\d-\d\d\n\n> Shoppers can reserve/);
  assert.deepEqual(confirmed(file('specs/shopping.md')), ['Store pickup']);
  assert.match(file('CONFIRMED.md'), /\n## Store pickup\n<!-- specs: store-pickup · check: [0-9a-f]{12} -->\n\nConfirmed: \d{4}-\d\d-\d\d\n\n> Shoppers can reserve a bag of food for free\.[^\n]*\n>\n> ### Chosen by the agent\n> - A shopper can reserve one bag at a time\.\n/);
  await click(PICKUP);
  assert.equal(file('specs/shopping.md'), before);
  assert.equal(file('CONFIRMED.md'), null);
});

test('a visual confirms the specs that it explains, in all their files', async (t) => {
  const { file, click } = await open(t);
  const names = ['specs/shopping.md', 'specs/stock.md', 'visuals/one-bag.md'];
  const before = names.map(file);
  await click('visuals:id:one-bag');
  for (const name of names) assert.equal(file(name).match(/^Confirmed: /gm)?.length, 1, name);
  assert.equal(file('CONFIRMED.md').match(/^## /gm).length, 3);
  await click('visuals:id:one-bag');
  assert.deepEqual(names.map(file), before);
});

test('Windows line ends stay, also in a new line', async (t) => {
  const { file, click } = await open(t, { change: ({ file: read, write }) => write('specs/shopping.md', read('specs/shopping.md').replaceAll('\n', '\r\n')) });
  const before = file('specs/shopping.md');
  await click(PICKUP);
  assert.match(file('specs/shopping.md'), /\r\nConfirmed: \d{4}-\d\d-\d\d\r\n\r\n> Shoppers/);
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
  assert.equal(file('CONFIRMED.md'), null);
});

test('a changed spec keeps the old words, and an undo of the new confirmation brings them back', async (t) => {
  const { file, write, click } = await open(t);
  await click(PICKUP);
  const first = file('CONFIRMED.md');
  write('specs/shopping.md', file('specs/shopping.md').replace('24 hours', '48 hours'));
  const [[, entry]] = (await click(PICKUP)).json().entries;
  assert.match(entry.text.summary, /48 hours/);
  assert.doesNotMatch(file('CONFIRMED.md'), /24 hours/);
  await click(PICKUP);
  assert.equal(file('CONFIRMED.md'), first);
  // The line in the spec would say that the user confirmed 48 hours.
  assert.doesNotMatch(file('specs/shopping.md'), /^Confirmed:/m);
});

test('a removed spec stays in CONFIRMED.md until the user read it', async (t) => {
  const { file, write, click, post } = await open(t);
  await click(PICKUP);
  write('specs/shopping.md', file('specs/shopping.md').replace(/\n## Store pickup[\s\S]*$/, ''));
  write('specs/INDEX.md', file('specs/INDEX.md').replace(/^\| Store pickup .*\n/m, ''));
  assert.match(file('CONFIRMED.md'), /## Store pickup/);
  assert.deepEqual((await post('/forget', { key: PICKUP })).json().entries, []);
  assert.equal(file('CONFIRMED.md'), null);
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
  assert.equal(file('CONFIRMED.md'), null);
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
    assert.equal(file('CONFIRMED.md'), null);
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

test('the program stops by itself when no page asks any more, and on request', async (t) => {
  let stopped = 0;
  const { ask, post, project } = await open(t, { idle: 600, onIdle: () => { stopped++; } });
  // As long as a page asks, it goes on.
  for (let i = 0; i < 9; i++) {
    const alive = (await ask('GET', '/alive')).json();
    assert.deepEqual([alive.project, alive.version, stopped], [project, '1.2.3', 0]);
    await sleep(100);
  }
  await sleep(900);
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
  const names = ['specs/shopping.md', 'specs/stock.md', 'visuals/one-bag.md', 'CONFIRMED.md'];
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
  assert.equal(file('CONFIRMED.md').match(/^## /gm).length, 4);
});

test('a click puts the lines in the specs right: one that is missing and one that is no longer true', async (t) => {
  const { file, write, click } = await open(t);
  await click(PICKUP);
  await click('specs:id:low-stock-alerts');
  const good = file('specs/shopping.md');
  // The agent changed its mind: the words are back, the line is not.
  write('specs/shopping.md', good.replace(/Confirmed: .*\n\n/, ''));
  write('specs/stock.md', file('specs/stock.md').replace(/^> /m, '> New words. '));
  // The click is on a topic in a third file.
  assert.equal((await click('architecture:id:where-data-is-kept')).status, 200);
  assert.equal(file('specs/shopping.md'), good);
  assert.doesNotMatch(file('specs/stock.md'), /^Confirmed:/m);
});

test('a CONFIRMED.md that cannot be read is never overwritten', async (t) => {
  const { root, file, write, ask, click } = await open(t);
  await click(PICKUP);
  await click('specs:id:low-stock-alerts');
  const at = path.join(root, 'simplesdd', 'CONFIRMED.md');
  const good = file('CONFIRMED.md');
  const bytes = Buffer.from(good, 'utf16le');
  fs.writeFileSync(at, bytes);
  const page = await ask('GET', '/');
  assert.deepEqual([page.status, /CONFIRMED\.md is not saved as UTF-8/.test(page.text)], [500, true]);
  assert.deepEqual(fs.readFileSync(at), bytes);
  // One part lost its second line: it stays as it is, until the spec is confirmed again.
  write('CONFIRMED.md', good.replace(/<!-- specs: store-pickup.*\n/, ''));
  await click('specs:id:pet-food-filters');
  assert.equal(file('CONFIRMED.md').match(/^## Store pickup$/gm).length, 1);
  assert.match(file('CONFIRMED.md'), /> Shoppers can reserve/);
  await click(PICKUP);
  assert.equal(file('CONFIRMED.md').match(/^## Store pickup\n<!-- specs: store-pickup/gm).length, 1);
  assert.equal(file('CONFIRMED.md').match(/^## Store pickup$/gm).length, 1);
});

test('a link to a place outside the project is not written through', { skip: process.platform === 'win32' }, async (t) => {
  const { root, click } = await open(t);
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-outside-'));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.writeFileSync(path.join(outside, 'x.md'), 'mine');
  fs.symlinkSync(path.join(outside, 'x.md'), path.join(root, 'simplesdd', 'CONFIRMED.md'));
  const answer = await click(PICKUP);
  assert.equal(answer.status, 500);
  assert.equal(fs.readFileSync(path.join(outside, 'x.md'), 'utf8'), 'mine');
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { cards, entryOf, readConfirmed, saveConfirmed, stateOf, toggle } from '../lib/confirm.mjs';
import { render } from '../lib/dashboard.mjs';
import { load } from '../lib/parse.mjs';

const example = fileURLToPath(new URL('./fixtures/pet-store', import.meta.url));

// Pet Store without its visual: these tests count the cards of specs and topics.
const plain = () => ({ ...load(example), visuals: [] });

// A copy of a project, for the files that a click writes.
function store(t, from = example) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'simplesdd-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(from, root, { recursive: true });
  return { root, undo: new Map() };
}
const sample = fileURLToPath(new URL('../examples/sample', import.meta.url));

// Runs the actual script of the page. Nothing stays in the browser: each page starts from CONFIRMED.md, and each click goes there.
function openPage({ root, undo }, data) {
  const items = cards(data);
  const html = render(data, { token: 'key', entries: stateOf(readConfirmed(root, items)) });
  const panels = new Map();
  function element(tag) {
    return {
      tag, children: [], attrs: {}, style: { setProperty() {} },
      get childElementCount() { return this.children.length; },
      append(...els) { this.children.push(...els); },
      replaceChildren() { this.children = []; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      addEventListener() {},
      classList: { toggle(k, on) { this[k] = on; } },
    };
  }
  const decode = s => s.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const shown = [...html.matchAll(/<article id="([^"]*)" data-key="([^"]*)" data-check="([^"]*)" data-text="([^"]*)"(?: data-explains="([^"]*)")?[\s\S]*?<\/article>/g)]
    .map(([source, id, key, check, text, explains]) => {
      const who = {};
      const button = source.includes('<button class="confirm"') ? { ...element('button'), querySelector: () => who } : null;
      const card = { ...element('article'), id, dataset: { key, check, text: decode(text), explains }, button, who };
      card.marks = [...source.matchAll(/data-card="([^"]*)"/g)].map(([, id]) => ({ ...element('li'), dataset: { card: id } }));
      card.rows = [...source.matchAll(/<tr data-row="([^"]*)">(.*?)<\/tr>/g)].map(([, row, cells]) => ({
        dataset: { row: decode(row) },
        cells: cells.match(/<t[hd]/g).map(() => ({ ...element('td'), prepend(...els) { this.children.unshift(...els); } })),
      }));
      card.querySelector = () => button;
      card.querySelectorAll = s => s === '[data-card]' ? card.marks : s === '.show tr' ? card.rows : card.children.length ? [{ remove: () => card.replaceChildren() }] : [];
      return card;
    });
  const document = {
    createElement: element,
    addEventListener() {},
    querySelector() { throw new Error('the click was not saved'); },
    querySelectorAll: selector => selector === 'article' ? shown : [],
    getElementById(id) {
      if (!id) return null;
      if (!panels.has(id)) panels.set(id, element('div'));
      return panels.get(id);
    },
  };
  // The program behind the page, without the network. test/server.test.mjs has the real one.
  const fetch = async (where, { body }) => {
    const { key, seen } = JSON.parse(body);
    const entries = readConfirmed(root, items);
    const before = new Map(entries);
    if (where === '/forget') entries.delete(key);
    else {
      const item = items.find((one) => one.key === key);
      assert.deepEqual(seen, Object.fromEntries([item, ...item.explains.map((k) => items.find((one) => one.key === k))].map((one) => [one.key, one.check])));
      toggle(items, entries, undo, key, (part) => entryOf(part, '2026-12-27'));
    }
    saveConfirmed(root, items, before, entries);
    return { ok: true, json: async () => ({ entries: stateOf(entries) }) };
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, fetch, history: { state: null }, AbortSignal, setTimeout() {}, clearTimeout() {}, window: { addEventListener() {} }, location: { hash: '' } });
  const press = async (button) => {
    button.onclick();
    await new Promise(setImmediate);
  };
  return { cards: shown, panels, press, click: (i) => press(shown.at(i).button) };
}

test('a dot on the map has the state of its card', async (t) => {
  const storage = store(t);
  const data = plain();
  const page = openPage(storage, data);
  const state = ({ panels }) => [0, 1, 2, 3].map((i) => panels.get(`dot-s-${i}`)).map(({ classList: { ok, stale }, attrs }) => [ok, stale, attrs['aria-label'].split(' · ')[1]]);
  assert.deepEqual(state(page)[1], [false, false, 'New']);
  await page.click(1);
  await page.click(2);
  assert.deepEqual(state(page), [[false, false, 'New'], [true, false, 'Confirmed'], [true, false, 'Confirmed'], [false, false, 'New']]);
  await page.click(1);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  Object.assign(data.features[3], { question: true, questions: ['Who gets the message?'] });
  assert.deepEqual(state(openPage(storage, data)), [[false, false, 'New'], [false, false, 'New'], [false, true, 'Changed'], [false, false, 'Not ready']]);
});

test('changing, reverting or removing a confirmed spec keeps the last text for review', async (t) => {
  const storage = store(t);
  const data = plain();
  const initial = openPage(storage, data);
  for (const i of initial.cards.keys()) await initial.click(i);
  assert.equal(initial.panels.get('confirmed').textContent, 4);
  assert.equal(initial.panels.get('topics-confirmed').textContent, 2);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  data.features.splice(1, 1);
  const after = openPage(storage, data);
  assert.equal(after.panels.get('confirmed').textContent, 2);
  assert.equal(after.cards[1].who.textContent, 'Reconfirm');
  const diff = after.cards[1].children[0].children[1].children.flatMap(n => n.className === 'edit' ? n.children : n);
  assert.match(diff.find(n => n.tag === 'del').textContent, /24 hours/);
  assert.match(diff.find(n => n.tag === 'ins').textContent, /48/);
  const removed = after.panels.get('review-specs').children.find(n => n.className === 'removed');
  assert.match(removed.children[0].textContent, /^Removed/);
  // The words that you confirmed are back: nothing to read again.
  assert.deepEqual(openPage(storage, plain()).cards.map(c => c.who.textContent), Array(6).fill('Confirmed'));
  // The reader read that a spec is gone.
  await after.press(removed.children.at(-1));
  assert.equal(openPage(storage, data).panels.get('review-specs').children.some(n => n.className === 'removed'), false);
});

test('a change in what the agent chose asks for a new confirmation and shows both texts', async (t) => {
  const storage = store(t);
  const data = load(example);
  const pickup = openPage(storage, data).cards[2];
  pickup.button.onclick();
  await new Promise(setImmediate);
  data.features[2].chosen = ['- A shopper can reserve two bags at a time.', data.features[2].chosen[1]];
  const changed = openPage(storage, data).cards[2];
  assert.equal(changed.who.textContent, 'Reconfirm');
  const [title, line, ...others] = changed.children[0].children;
  assert.match(title.textContent, /^Changes since you confirmed/);
  assert.equal(line.children[0].textContent, 'Chosen by the agent · ');
  assert.deepEqual(line.children.flatMap(n => n.className === 'edit' ? n.children : n).filter(n => ['del', 'ins'].includes(n.tag)).map(n => n.textContent), ['one bag', 'two bags']);
  assert.equal(others.length, 0);
  // A removed spec shows the list too.
  data.features.splice(2, 1);
  const removed = openPage(storage, data).panels.get('review-specs').children.find(n => n.className === 'removed');
  assert.ok(removed.children.some(n => n.textContent.startsWith('Chosen by the agent\n- A shopper can reserve one bag')));
});

test('architecture topics have their own confirmations, track renames by ID and allow removal review', async (t) => {
  const storage = store(t);
  const data = plain();
  const topic = data.architecture[0];
  data.architecture = [topic];
  topic.title = data.features[1].title;
  topic.id = data.features[1].id = 'same';
  const page = openPage(storage, data);
  await page.click(-1);
  assert.equal(page.panels.get('confirmed').textContent, 0);
  topic.title = 'New hosting';
  const changed = openPage(storage, data);
  assert.equal(changed.cards.at(-1).who.textContent, 'Reconfirm');
  assert.equal(changed.cards[1].who.textContent, 'Confirm');
  await changed.click(-1);
  assert.equal(openPage(storage, data).cards.at(-1).who.textContent, 'Confirmed');
  data.architecture = [];
  const archived = openPage(storage, data).panels.get('review-architecture');
  archived.children[0].children.at(-1).onclick();
  await new Promise(setImmediate);
  assert.equal(openPage(storage, data).panels.get('review-architecture').children.length, 0);
});

// The three tabs and their panels, as far as the page's own code uses them.
function openTabs(hash) {
  const html = render(load(example));
  const panels = { specs: { id: 'specs', hidden: false }, architecture: { id: 'architecture', hidden: true }, constitution: { id: 'constitution', hidden: true } };
  const tabs = ['specs', 'architecture', 'constitution'].map((panel) => ({
    attrs: { 'aria-controls': panel },
    getAttribute(name) { return this.attrs[name]; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    focus() {},
  }));
  const document = {
    querySelector: () => null,
    querySelectorAll: (selector) => selector === '[role=tab]' ? tabs : [],
    getElementById: (id) => panels[id] ?? null,
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, history: { state: null }, window: { addEventListener() {} }, location: { hash } });
  return { tabs, panels };
}

test('a click on a tab shows its panel and hides the other one', () => {
  const { tabs, panels } = openTabs('');
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], [false, true]);
  tabs[2].onclick();
  // The search of the browser still finds the text in there.
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], ['until-found', false]);
  assert.deepEqual(tabs.map((t) => t.attrs['aria-selected']), ['false', 'false', 'true']);
  tabs[2].onkeydown({ key: 'ArrowRight' });
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], [false, 'until-found']);
  assert.deepEqual(tabs.map((t) => t.tabIndex), [0, -1, -1]);
});

test('the address #constitution opens the Constitution tab', () => {
  const { tabs, panels } = openTabs('#constitution');
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], ['until-found', false]);
  assert.equal(tabs[2].attrs['aria-selected'], 'true');
  assert.equal(openTabs('#architecture').panels.architecture.hidden, false);
});

// One spec group, the list under it and one spec item in that list, as far as the page's own code uses them.
test('the title of a spec group folds its spec items, and the address of a folded spec item opens the group', () => {
  const html = render(load(example));
  const id = html.match(/<button class="fold" aria-expanded="true" aria-controls="([^"]+)">/)[1];
  assert.ok(html.includes(`<ul class="tree" id="${id}">`), 'the list that the title controls');
  const item = { tagName: 'ARTICLE', id: 's-1', querySelector: () => null, closest() { return this; }, scrollIntoView() {} };
  const list = { id, hidden: false, contains: (el) => el === item };
  const title = {
    attrs: { 'aria-expanded': 'true', 'aria-controls': id },
    getAttribute(name) { return this.attrs[name]; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
  };
  const document = {
    querySelector: (selector) => selector === `[aria-controls="${id}"]` ? title : null,
    querySelectorAll: (selector) => selector === '.fold' ? [title] : selector === '.tree[hidden]' && list.hidden ? [list] : [],
    getElementById: (name) => ({ [id]: list, 's-1': item }[name] ?? null),
  };
  const handlers = {};
  const location = { hash: '' };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, history: { state: null }, window: { addEventListener: (name, fn) => (handlers[name] = fn) }, location });
  assert.equal(list.hidden, false);
  title.onclick();
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], ['until-found', 'false']);
  title.onclick();
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], [false, 'true']);
  title.onclick();
  location.hash = '#s-1';
  handlers.hashchange();
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], [false, 'true']);
});

// A link on a card in a folded group leads to a topic in the other tab.
test('a link opens a card at its title, Back returns to the link, and the search of the browser opens what is hidden', () => {
  const html = render(load(example));
  const handlers = {};
  const moves = [];
  const node = (id, card) => ({ id, closest: (selector) => (selector === 'article' ? card ?? parts[id] : null), querySelector: () => null, scrollIntoView({ block }) { moves.push([this.id, block]); } });
  const opener = (id) => ({ id: 'tab-' + id, attrs: { 'aria-controls': id }, getAttribute(name) { return this.attrs[name]; }, setAttribute(name, value) { this.attrs[name] = String(value); } });
  const tabs = [opener('specs'), opener('architecture')];
  const title = opener('kids-0');
  const parts = { specs: { id: 'specs' }, architecture: { id: 'architecture' } };
  parts['s-1'] = node('s-1');
  parts['a-topic-0'] = node('a-topic-0');
  const link = node('', parts['s-1']);
  parts['link-0'] = link;
  parts['kids-0'] = { id: 'kids-0', hidden: 'until-found', contains: (el) => el === link };
  const document = {
    querySelector: (selector) => [...tabs, title].find((el) => selector === `[aria-controls="${el.attrs['aria-controls']}"]`) ?? null,
    querySelectorAll: (selector) => selector === '[role=tab]' ? tabs : selector === 'article a' ? [link] : selector === '.tree[hidden]' && parts['kids-0'].hidden ? [parts['kids-0']] : [],
    getElementById: (id) => parts[id] ?? null,
  };
  const location = { hash: '' };
  const history = { replaceState: (state, _, hash) => { location.hash = hash; } };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { document, history, location, window: { addEventListener: (name, fn) => (handlers[name] = fn) } });
  const hidden = () => ['specs', 'architecture', 'kids-0'].map((id) => parts[id].hidden);

  link.onclick();
  assert.equal(location.hash, '#link-0');
  location.hash = '#a-topic-0';
  handlers.hashchange();
  assert.deepEqual([hidden(), moves.at(-1)], [['until-found', false, 'until-found'], ['a-topic-0', 'start']]);
  location.hash = '#link-0';
  handlers.hashchange();
  assert.deepEqual([hidden(), moves.at(-1)], [[false, 'until-found', false], ['link-0', 'center']]);

  handlers.beforematch({ target: parts.architecture });
  assert.deepEqual(hidden(), ['until-found', false, false]);
  parts['kids-0'].hidden = 'until-found';
  handlers.beforematch({ target: parts['kids-0'] });
  assert.deepEqual([parts['kids-0'].hidden, title.attrs['aria-expanded']], [false, 'true']);
});

test('a broken index cannot discard valid confirmations', async (t) => {
  const storage = store(t);
  const data = load(example);
  await openPage(storage, data).click(0);
  const broken = { ...data, features: [], problems: [{ level: 'error', where: 'specs/INDEX.md', text: 'Missing' }] };
  assert.equal(openPage(storage, broken).panels.get('review-specs').children.length, 0);
  assert.equal(openPage(storage, data).cards[0].who.textContent, 'Confirmed');
  const empty = openPage(storage, { ...data, features: [] });
  assert.equal(empty.panels.get('review-specs').children[0].className, 'removed');
});

test('one click on a visual confirms the specs it explains, and an undo takes back only that', async (t) => {
  const storage = store(t);
  const data = load(example);
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).click(i);
  // The cards: the group, Pet food filters, Store pickup, Low stock alerts, two topics, the visual.
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
  await click(6);
  assert.equal(state(), 'Confirm Confirm Confirmed Confirmed Confirm Confirm Confirmed');
  const page = openPage(storage, data);
  assert.equal(page.panels.get('confirmed').textContent, 2);
  assert.equal(page.panels.get('visuals-confirmed').textContent, 1);
  assert.deepEqual(page.cards[6].marks.map((m) => [m.dataset.card, m.classList.ok, m.classList.stale]), [['s-2', true, false], ['s-3', true, false]]);
  await click(6);
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
  // A spec that the reader confirmed alone stays confirmed.
  await click(2);
  await click(6);
  await click(6);
  assert.equal(state(), 'Confirm Confirm Confirmed Confirm Confirm Confirm Confirm');
  // The visual is confirmed only together with everything it explains.
  await click(6);
  await click(3);
  assert.equal(state(), 'Confirm Confirm Confirmed Confirm Confirm Confirm Confirm');
});

test('a change in a spec asks for the visual again, shows the change there and one click confirms both', async (t) => {
  const storage = store(t);
  const data = load(example);
  await openPage(storage, data).click(6);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const page = openPage(storage, data);
  assert.deepEqual([2, 3, 6].map((i) => page.cards[i].who.textContent), ['Reconfirm', 'Confirmed', 'Reconfirm']);
  assert.match(page.cards[6].children[0].children[0].textContent, /^Store pickup · Changes since you confirmed/);
  assert.equal(page.cards[6].children.length, 1);
  assert.equal(page.cards[6].marks[0].classList.stale, true);
  await page.click(6);
  assert.deepEqual([2, 3, 6].map((i) => openPage(storage, data).cards[i].who.textContent), ['Confirmed', 'Confirmed', 'Confirmed']);
});

test('a changed table and a changed picture ask for a new confirmation and show what was there', async (t) => {
  const storage = store(t, sample);
  const data = load(sample);
  for (const i of [5, 6]) await openPage(storage, data).click(i);
  const [animation, table] = data.visuals;
  table.body = table.body.map((line) => line.replace('up to 5 a day', 'up to 9 a day'));
  animation.pictures['step-2.svg'] = { type: 'image/png', data: 'AAAA' };
  const { cards } = openPage(storage, data);
  assert.deepEqual([3, 5, 6].map((i) => cards[i].who.textContent), ['Confirmed', 'Reconfirm', 'Reconfirm']);
  assert.deepEqual(cards[5].children[0].children.slice(1).map((n) => n.textContent), ['Picture 2 changed.']);
  assert.equal(cards[5].children[0].open, true);
  const [, line] = cards[6].children[0].children;
  assert.deepEqual(line.children.flatMap((n) => n.className === 'edit' ? n.children : n).filter((n) => ['del', 'ins'].includes(n.tag)).map((n) => n.textContent), ['5', '9']);
  // The table itself shows what stood in the cell.
  assert.deepEqual(cards[6].rows.map((row) => row.cells.map((cell) => cell.children[0]?.textContent ?? '')), [['', '', ''], ['', '', ''], ['', '', ''], ['', '', 'up to 5 a day']]);
  // A deleted visual shows as removed, and its specs keep their confirmation.
  data.visuals = [animation];
  const page = openPage(storage, data);
  assert.equal(page.panels.get('review-visuals').children.find((n) => n.className === 'removed').children[0].textContent, 'Removed · Visual with a table');
  assert.equal(page.cards[1].who.textContent, 'Confirmed');
});

test('an undo on one visual leaves what another confirmed visual explains', async (t) => {
  const storage = store(t);
  const data = load(example);
  data.visuals.push({ ...data.visuals[0], id: 'second', title: 'Second', explains: [data.visuals[0].explains[0]] });
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).click(i);
  assert.equal(openPage(storage, data).panels.get('quicker').hidden, false);
  await click(6);
  await click(7);
  assert.equal(state(), 'Confirm Confirm Confirmed Confirmed Confirm Confirm Confirmed Confirmed');
  assert.equal(openPage(storage, data).panels.get('quicker').hidden, true);
  await click(6);
  assert.equal(state(), 'Confirm Confirm Confirmed Confirm Confirm Confirm Confirm Confirmed');
  await click(7);
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
});

test('an undo after a wrong click brings back the change that waited', async (t) => {
  const storage = store(t);
  const data = load(example);
  await openPage(storage, data).click(6);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  for (const i of [2, 6]) {
    await openPage(storage, data).click(i);
    await openPage(storage, data).click(i);
    const { cards } = openPage(storage, data);
    assert.deepEqual([2, 3, 6].map((n) => cards[n].who.textContent), ['Reconfirm', 'Confirmed', 'Reconfirm']);
    assert.match(JSON.stringify(cards[2].children[0].children[1].children), /24 hours/);
  }
});

test('a new line and a removed line show alone: the lines around them did not change', async (t) => {
  const storage = store(t);
  const data = plain();
  const details = ['- One', '- Two', '- Three', '- Four'];
  data.features[2].details = details;
  await openPage(storage, data).click(2);
  data.features[2].details = ['- One', '- New', '- Two', '- Four'];
  const { cards } = openPage(storage, data);
  const lines = cards[2].children[0].children.slice(1).map((p) => p.children.filter((n) => n.tag).slice(1).map((n) => [n.tag, n.textContent]));
  assert.deepEqual(lines, [[['ins', '- New']], [['del', '- Three']]]);
});

test('a mark that moves to another column and new words under a picture ask for a new confirmation', async (t) => {
  const storage = store(t, sample);
  const data = load(sample);
  const [animation, table] = data.visuals;
  table.body = table.body.map((line) => line.replace('| – | up to 5 a day |', '| ✓ | |'));
  for (const i of [5, 6]) await openPage(storage, data).click(i);
  table.body = table.body.map((line) => line.replace('| ✓ | |', '| | ✓ |'));
  animation.body = animation.body.map((line) => line.replace('![Third step]', '![Nobody arrives]'));
  const { cards } = openPage(storage, data);
  assert.deepEqual([5, 6].map((i) => cards[i].who.textContent), ['Reconfirm', 'Reconfirm']);
  assert.deepEqual(cards[6].rows[3].cells.map((cell) => cell.children[0]?.textContent ?? ''), ['', '✓', '–']);
});

test('the change view of a table compares a row with the same row', async (t) => {
  const storage = store(t, sample);
  const data = load(sample);
  const table = data.visuals[1];
  const head = ['| | Lab | Doctor |', '| :--- | :--- | :--- |'];
  table.body = [...head, '| See own forms | – | ✓ |', '| See statistics | – | ✓ |', '| Delete own forms | – | – |'];
  await openPage(storage, data).click(6);
  table.body = [...head, '| See all forms | ✓ | ✓ |', '| Delete own forms | – | ✓ |', '| See statistics | ✓ | ✓ |'];
  const text = (n) => (n.tag === 'del' ? `[-${n.textContent}-]` : n.tag === 'ins' ? `[+${n.textContent}+]` : typeof n === 'string' ? n : n.className === 'edit' ? n.children.map(text).join('') : '');
  const lines = openPage(storage, data).cards[6].children[0].children.slice(1).map((p) => p.children.map(text).join(''));
  assert.ok(lines.every((line) => !/statistics.*forms|forms.*statistics/.test(line)), lines.join('\n'));
});

test('a new visual shows the change of a spec that the reader confirmed before', async (t) => {
  const storage = store(t);
  const data = load(example);
  await openPage(storage, data).click(2);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const { cards } = openPage(storage, data);
  assert.equal(cards[6].who.textContent, 'Confirm');
  assert.match(cards[6].children[0].children[0].textContent, /^Store pickup · Changes since you confirmed/);
});

test('a visual that gets an ID keeps its confirmation, and an undo there leaves its specs', async (t) => {
  const storage = store(t);
  const data = load(example);
  const { id } = data.visuals[0];
  data.visuals[0].id = null;
  await openPage(storage, data).click(6);
  data.visuals[0].id = id;
  assert.equal(openPage(storage, data).cards[6].who.textContent, 'Confirmed');
  await openPage(storage, data).click(6);
  assert.deepEqual([2, 3, 6].map((i) => openPage(storage, data).cards[i].who.textContent), ['Confirmed', 'Confirmed', 'Confirm']);
});

test('the table marks only the row that changed, also when two rows start with the same cell', async (t) => {
  const data = load(sample);
  const table = data.visuals[1];
  const marks = async (before, after) => {
    const storage = store(t, sample);
    table.body = ['| Member | Code | Pays |', '| :--- | :--- | :--- |', ...before];
    await openPage(storage, data).click(6);
    table.body.splice(2, before.length, ...after);
    return openPage(storage, data).cards[6].rows.slice(1).map((row) => row.cells.map((cell) => cell.children[0]?.textContent ?? '').join('|'));
  };
  const rows = ['| Yes | Yes | 80 € |', '| Yes | No | 90 € |', '| No | Yes | 95 € |', '| No | No | 100 € |'];
  assert.deepEqual(await marks(rows, [...rows.slice(0, 3), '| No | No | 110 € |']), ['||', '||', '||', '||100 €']);
  assert.deepEqual(await marks(rows, ['| Yes | Yes | 85 € |', ...rows.slice(1)]), ['||80 €', '||', '||', '||']);
  // Two changed rows with the same first cell: the list under the table shows them.
  assert.deepEqual(await marks(rows, ['| Yes | Yes | 85 € |', '| Yes | No | 95 € |', ...rows.slice(2)]), ['||', '||', '||', '||']);
  assert.deepEqual(await marks(rows.slice(0, 1), ['| Yes | Yes | 85 € |', '| Yes | No | 95 € |']), ['||', '||']);
});

test('an undo brings the change back when another visual explains the same spec', async (t) => {
  const storage = store(t);
  const data = load(example);
  data.visuals.push({ ...data.visuals[0], id: 'second', title: 'Second', explains: [data.visuals[0].explains[0]] });
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).click(i);
  await click(6);
  await click(7);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const waiting = 'Confirm Confirm Reconfirm Confirmed Confirm Confirm Reconfirm Reconfirm';
  assert.equal(state(), waiting);
  for (const i of [6, 7]) {
    await click(i);
    assert.equal(state(), 'Confirm Confirm Confirmed Confirmed Confirm Confirm Confirmed Confirmed');
    await click(i);
    assert.equal(state(), waiting);
  }
});

// The same clicks without the page, on cards that a test makes up.
const card = (key, explains = []) => ({ key, check: key + ' 1', ready: true, explains });
const clicks = (items) => {
  const [entries, undo] = [new Map(), new Map()];
  let n = 0;
  const now = () => Object.fromEntries([...entries].sort());
  return { entries, now, click: (key) => { toggle(items, entries, undo, key, (part) => ({ check: part.check, n: ++n })); return Object.keys(now()).join(' '); } };
};

test('a second click brings back what stood there before the first one, whatever the user clicked until then', () => {
  const items = [card('a'), card('b'), card('c'), card('d'), card('v1', ['a', 'b']), card('v2', ['b', 'c']), card('v3', ['c', 'd', 'a'])];
  const { now, click } = clicks(items);
  // Always the same numbers, so a failure can be repeated.
  let seed = 7;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let undone = 0;
  for (let step = 0; step < 3000; step++) {
    // Sometimes the agent changes the words of a spec, or takes the change back.
    const spec = items[random(4)];
    if (random(5) === 0) spec.check = spec.key + ' ' + random(3);
    const { key, explains } = items[random(items.length)];
    const whole = () => [key, ...explains].every((k) => now()[k]?.check === items.find((one) => one.key === k).check);
    const before = now();
    const first = !whole();
    click(key);
    if (!first) continue;
    assert.ok(whole());
    click(key);
    assert.deepEqual(now(), before, 'step ' + step + ', ' + key);
    undone++;
    click(key);
  }
  assert.ok(undone > 1000);
});

test('an undo on a visual leaves a spec that the user confirmed by itself after that', () => {
  const { click } = clicks([card('a'), card('b'), card('v', ['a', 'b'])]);
  assert.equal(click('v'), 'a b v');
  assert.equal(click('a'), 'b v');
  assert.equal(click('a'), 'a b v');
  assert.equal(click('v'), 'a');
});

test('an undo on one visual does not stop at another one that was not whole before', () => {
  const { click } = clicks([card('a'), card('c'), card('t'), card('one', ['c', 't']), card('two', ['a', 'c'])]);
  assert.equal(click('one'), 'c one t');
  assert.equal(click('c'), 'one t');
  assert.equal(click('two'), 'a c one t two');
  assert.equal(click('two'), 'one t');
});

test('a spec that the user takes back by itself after a click on a visual gets its old words back', () => {
  const items = [card('a'), card('v', ['a'])];
  const { click, now } = clicks(items);
  click('a');
  const { a } = now();
  items[0].check = 'a 2';
  click('v');
  click('a');
  assert.deepEqual(now().a, a);
});

test('a visual keeps its confirmation when only spaces change or a spec that it explains gets an ID', async (t) => {
  const storage = store(t, sample);
  const data = load(sample);
  const { id } = data.features[1];
  data.features[1].id = null;
  await openPage(storage, data).click(6);
  data.features[1].id = id;
  data.visuals[1].body = data.visuals[1].body.map((line) => line.replaceAll(' | ', '   |  '));
  assert.equal(openPage(storage, data).cards[6].who.textContent, 'Confirmed');
});

test('CONFIRMED.md with a merge conflict: the words that stand in the spec win, and no mark of git gets into the words', (t) => {
  const { root } = store(t);
  const file = path.join(root, 'simplesdd', 'CONFIRMED.md');
  const items = cards(load(root));
  const [one, two] = [items[1], items[2]];
  // What each branch saved: the same spec with other words, and a second one only there.
  const side = (words, date, ...more) => {
    const entries = new Map([[one, { ...entryOf(one, date), ...(words && { check: 'aaaaaaaaaaaa', lines: [words] }) }], ...more.map((item) => [item, entryOf(item, date)])].map(([{ key }, entry]) => [key, entry]));
    saveConfirmed(root, items, new Map(), entries);
    return fs.readFileSync(file, 'utf8');
  };
  const ours = side('Other words.', '2026-12-27').split(/(?=^<!-- specs)/m);
  const theirs = side('', '2026-12-26', two).split(/(?=^<!-- specs)/m);
  for (const marks of [['<<<<<<< HEAD\n', '=======\n', '>>>>>>> feature\n'], ['<<<<<<< HEAD\n', '||||||| base\n<!-- specs: x -->\n> Old words.\n=======\n', '>>>>>>> feature\n']]) {
    fs.writeFileSync(file, ours[0] + marks[0] + ours.slice(1).join('') + marks[1] + theirs.slice(1).join('') + marks[2]);
    const entries = readConfirmed(root, items);
    assert.deepEqual([...entries.keys()].sort(), [one.key, two.key].sort());
    assert.deepEqual([entries.get(one.key).check, entries.get(one.key).date, entries.get(two.key).check], [one.check, '2026-12-26', two.check]);
    assert.doesNotMatch(JSON.stringify([...entries]), /<<<|>>>|Old words/);
    // The next click leaves a clean file.
    saveConfirmed(root, items, new Map(), entries);
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /<<<|>>>|===|Other words/);
  }
});

test('only a date makes a line of the dashboard: other text after "Confirmed:" stays, and a second line goes', async (t) => {
  const { root, undo } = store(t);
  const file = path.join(root, 'simplesdd', 'specs', 'shopping.md');
  const visual = path.join(root, 'simplesdd', 'visuals', 'one-bag.md');
  const note = 'Confirmed: the price is from the contract, valid until March.';
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/(<!-- id: store-pickup -->\n)/, `$1${note}\n`));
  fs.appendFileSync(visual, '\nWho may do it:\n\nConfirmed: 2026-01-01\n\nConfirmed: 2026-01-02\n');
  const data = load(root);
  assert.ok(data.problems.some(({ where }) => where.startsWith('specs/shopping.md')));
  assert.doesNotMatch(data.visuals[0].body.join('\n'), /Confirmed/);
  await openPage({ root, undo }, data).click(6);
  assert.ok(fs.readFileSync(file, 'utf8').includes(note));
  assert.equal(fs.readFileSync(file, 'utf8').match(/^Confirmed: \d/gm).length, 1);
  assert.deepEqual(fs.readFileSync(visual, 'utf8').match(/^Confirmed: .*/gm), ['Confirmed: 2026-12-27']);
});

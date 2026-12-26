import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { render } from '../lib/dashboard.mjs';
import { load } from '../lib/parse.mjs';

const example = fileURLToPath(new URL('./fixtures/pet-store', import.meta.url));

// Pet Store without its visual: these tests count the cards of specs and topics.
const plain = () => ({ ...load(example), visuals: [] });

// Run the actual inline script over the same browser storage across dashboard builds.
function openPage(storage, data, project = 'shop') {
  const html = render(data, { project });
  const panels = new Map();
  function element(tag) {
    return {
      tag, children: [], attrs: {}, style: { setProperty() {} },
      get childElementCount() { return this.children.length; },
      append(...els) { this.children.push(...els); },
      replaceChildren() { this.children = []; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      classList: { toggle(k, on) { this[k] = on; } },
    };
  }
  const decode = s => s.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const rules = html.match(/data-rules="([^"]*)"/);
  panels.set('watch-rules', { ...element('button'), dataset: rules ? { rules: decode(rules[1]) } : {} });
  const cards = [...html.matchAll(/<article id="([^"]*)" data-revision="([^"]*)" data-snapshot="([^"]*)"[\s\S]*?<\/article>/g)]
    .map(([source, id, revision, snapshot]) => {
      const who = {};
      const button = source.includes('<button data-key=') ? { ...element('button'), querySelector: () => who } : null;
      const card = { ...element('article'), id, dataset: { revision, snapshot: decode(snapshot), older: source.match(/data-older="([^"]*)"/)?.[1] }, button, who };
      card.dataset.explains = source.match(/data-explains="([^"]*)"/)?.[1];
      const pictures = [...source.matchAll(/<img src="([^"]*)"/g)].map(([, src]) => ({ src }));
      card.marks = [...source.matchAll(/data-card="([^"]*)"/g)].map(([, id]) => ({ ...element('li'), dataset: { card: id } }));
      card.rows = [...source.matchAll(/<tr data-row="([^"]*)">(.*?)<\/tr>/g)].map(([, row, cells]) => ({
        dataset: { row: decode(row) },
        cells: cells.match(/<t[hd]/g).map(() => ({ ...element('td'), prepend(...els) { this.children.unshift(...els); } })),
      }));
      card.querySelector = () => button;
      card.querySelectorAll = s => s === '[data-card]' ? card.marks : s === '.show img' ? pictures : s === '.show tr' ? card.rows : card.children.length ? [{ remove: () => card.replaceChildren() }] : [];
      return card;
    });
  const document = {
    createElement: element,
    querySelector: () => ({ dataset: { project } }),
    querySelectorAll: selector => selector === 'article' ? cards : [],
    getElementById(id) {
      if (!id) return null;
      if (!panels.has(id)) panels.set(id, element('div'));
      return panels.get(id);
    },
  };
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, localStorage, window: { addEventListener() {} }, location: { hash: '' } });
  return { cards, panels };
}

test('only the reader can set or replace the local copy of the project rules', () => {
  const storage = new Map();
  const data = load(example);
  const panel = () => openPage(storage, data).panels;
  const first = panel();
  assert.equal(first.get('rules-notice').hidden, true);
  assert.equal(storage.size, 0);
  first.get('watch-rules').onclick();
  const remembered = new Map(storage);
  data.constitutionText += '\n4. **Billing.** Ask before adding a paid service.';
  const changed = panel();
  assert.equal(changed.get('rules-notice').hidden, false);
  assert.equal(changed.get('rules-diff').children.length, 1);
  // The button to accept the changes stands with them, above the rules. Without a change it stands below.
  assert.deepEqual([changed, openPage(storage, data, 'elsewhere').panels].map((p) => ['rules-top', 'rules-end'].map((id) => p.get(id)?.children.length ?? 0)), [[1, 0], [0, 1]]);
  assert.equal(openPage(storage, data, 'elsewhere').panels.get('rules-notice').hidden, true);
  assert.deepEqual(storage, remembered);
  // After the click the button stays where the reader clicked it.
  changed.get('watch-rules').onclick();
  assert.deepEqual(['rules-top', 'rules-end'].map((id) => changed.get(id)?.children.length ?? 0), [1, 0]);
  assert.equal(panel().get('rules-notice').hidden, true);
  assert.equal(openPage(storage, { ...data, constitutionText: undefined }).panels.get('rules-notice').hidden, false);
  panel().get('watch-rules').onclick();
  assert.equal(storage.size, 0);
});

test('a dot on the map has the state of its card', () => {
  const storage = new Map();
  const data = plain();
  const page = openPage(storage, data);
  const state = ({ panels }) => [0, 1, 2, 3].map((i) => panels.get(`dot-s-${i}`)).map(({ classList: { ok, stale }, attrs }) => [ok, stale, attrs['aria-label'].split(' · ')[1]]);
  assert.deepEqual(state(page)[1], [false, false, 'New']);
  page.cards[1].button.onclick();
  page.cards[2].button.onclick();
  assert.deepEqual(state(page), [[false, false, 'New'], [true, false, 'Confirmed'], [true, false, 'Confirmed'], [false, false, 'New']]);
  page.cards[1].button.onclick();
  data.features[2].summary = ['Pickup takes 48 hours.'];
  Object.assign(data.features[3], { question: true, questions: ['Who gets the message?'] });
  assert.deepEqual(state(openPage(storage, data)), [[false, false, 'New'], [false, false, 'New'], [false, true, 'Changed'], [false, false, 'Not ready']]);
});

test('changing, reverting or removing a confirmed spec keeps the last text for review', () => {
  const storage = new Map();
  const data = plain();
  const initial = openPage(storage, data);
  for (const card of initial.cards) card.button.onclick();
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
  const reverted = openPage(storage, plain());
  assert.deepEqual(reverted.cards.map(c => c.who.textContent), ['You', 'Reconfirm', 'Reconfirm', 'You', 'You', 'You']);
  reverted.cards[1].button.onclick();
  assert.equal(openPage(storage, plain()).cards[1].who.textContent, 'You');
});

test('a change in what the agent chose asks for a new confirmation and shows both texts', () => {
  const storage = new Map();
  const data = load(example);
  const pickup = openPage(storage, data).cards[2];
  pickup.button.onclick();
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

test('a confirmation from before the list of choices still counts, and the new list shows as a change', () => {
  const storage = new Map();
  const data = load(example);
  const chosen = data.features[2].chosen;
  data.features[2].chosen = [];
  openPage(storage, data).cards[2].button.onclick();
  const key = 'simplesdd:reviews:shop';
  const saved = JSON.parse(storage.get(key));
  delete saved[0][1].text.chosen;
  storage.set(key, JSON.stringify(saved));
  assert.equal(openPage(storage, data).cards[2].who.textContent, 'You');
  const without = { ...data, features: data.features.filter((f, i) => i !== 2) };
  const removed = openPage(new Map(storage), without).panels.get('review-specs').children.find(n => n.className === 'removed');
  assert.equal(removed.children[0].textContent, 'Removed · Store pickup');
  data.features[2].chosen = chosen;
  const card = openPage(storage, data).cards[2];
  assert.equal(card.who.textContent, 'Reconfirm');
  assert.equal(card.children[0].children[1].children[0].textContent, 'Chosen by the agent · ');
});

test('a confirmation from an older dashboard, which counted the parent, still counts for the same text', () => {
  const storage = new Map();
  const data = plain();
  for (const card of openPage(storage, data).cards) card.button.onclick();
  const key = 'simplesdd:reviews:shop';
  const saved = JSON.parse(storage.get(key));
  for (const [, entry] of saved) entry.revision = 'older';
  storage.set(key, JSON.stringify(saved));
  data.features[1].details = [...data.features[1].details, '- One more line.'];
  assert.deepEqual(openPage(storage, data).cards.map((c) => c.who.textContent), ['You', 'Reconfirm', 'You', 'You', 'You', 'You']);
  assert.deepEqual(openPage(storage, data).cards.map((c) => c.who.textContent), ['You', 'Reconfirm', 'You', 'You', 'You', 'You']);
  // A format error elsewhere does not call the same text changed.
  storage.set(key, JSON.stringify(saved));
  const broken = { ...plain(), problems: [{ level: 'error', where: 'specs/INDEX.md:9', text: 'A bad row.' }] };
  assert.deepEqual(openPage(storage, broken).cards.map((c) => c.who.textContent), Array(6).fill('You'));
});

test('the oldest dates find a spec with a parent too', () => {
  const storage = new Map();
  const data = load(example);
  data.features[2].chosen = [];
  const f = data.features[2];
  const older = createHash('sha256').update(JSON.stringify(['shop', f.title, f.summary.join(' ').trim(), f.details, f.parent])).digest('hex');
  storage.set('simplesdd:revisions:shop', older);
  storage.set('simplesdd:' + older, '12/20/2026');
  assert.equal(openPage(storage, data).cards[2].who.textContent, 'You');
  assert.equal(storage.has('simplesdd:' + older), false);
});

test('architecture topics have their own confirmations, track renames by ID and allow removal review', () => {
  const storage = new Map();
  const data = plain();
  const topic = data.architecture[0];
  data.architecture = [topic];
  topic.title = data.features[1].title;
  topic.id = data.features[1].id = 'same';
  const page = openPage(storage, data);
  page.cards.at(-1).button.onclick();
  assert.equal(page.panels.get('confirmed').textContent, 0);
  topic.title = 'New hosting';
  const changed = openPage(storage, data);
  assert.equal(changed.cards.at(-1).who.textContent, 'Reconfirm');
  assert.equal(changed.cards[1].who.textContent, 'Confirm');
  changed.cards.at(-1).button.onclick();
  assert.equal(openPage(storage, data).cards.at(-1).who.textContent, 'You');
  data.architecture = [];
  const archived = openPage(storage, data).panels.get('review-architecture');
  archived.children[0].children.at(-1).onclick();
  assert.equal(openPage(storage, data).panels.get('review-architecture').children.length, 0);
});

test('old dates migrate when text matches, but undo and future changes do not revive the old mark', () => {
  const data = load(example);
  const storage = new Map();
  const revision = openPage(storage, data).cards[0].dataset.revision;
  storage.set('simplesdd:revisions:shop', revision);
  storage.set('simplesdd:' + revision, '12/20/2026');
  const moved = openPage(storage, data);
  assert.equal(moved.cards[0].who.textContent, 'You');
  assert.equal(storage.has('simplesdd:' + revision), false);
  moved.cards[0].button.onclick();
  assert.equal(openPage(storage, data).cards[0].who.textContent, 'Confirm');
});

// The three tabs and their panels, as far as the page's own code uses them.
function openTabs(hash) {
  const html = render(load(example), { project: 'shop' });
  const panels = { specs: { id: 'specs', hidden: false }, architecture: { id: 'architecture', hidden: true }, constitution: { id: 'constitution', hidden: true } };
  const tabs = ['specs', 'architecture', 'constitution'].map((panel) => ({
    attrs: { 'aria-controls': panel },
    getAttribute(name) { return this.attrs[name]; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    focus() {},
  }));
  const document = {
    querySelector: () => ({ dataset: { project: 'shop' } }),
    querySelectorAll: (selector) => selector === '[role=tab]' ? tabs : [],
    getElementById: (id) => panels[id] ?? null,
  };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, localStorage, window: { addEventListener() {} }, location: { hash } });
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

test('the buttons of a rule show the message for the chat, and one place holds it', () => {
  const html = render(load(example), { project: 'shop' });
  const focus = [];
  const box = (name) => ({ name, held: [], append(el) { this.held.push(el); } });
  const [rule, end] = [box('rule'), box('end')];
  const button = (name, say, li) => ({ name, dataset: { say }, attrs: {}, parentElement: end, closest: () => li, setAttribute(k, v) { this.attrs[k] = String(v); }, focus() { focus.push(name); } });
  const [edit, add] = [button('edit', 'Change rule 1 of the constitution to: Stock.', rule), button('add', 'Add a rule to the constitution: ', null)];
  const say = { hidden: true };
  const copy = {};
  const text = { nextElementSibling: copy, focus() { focus.push('text'); }, setSelectionRange(...at) { this.at = at; } };
  const document = {
    querySelector: () => ({ dataset: { project: 'shop' } }),
    querySelectorAll: (selector) => selector === '[data-say]' ? [edit, add] : [],
    getElementById: (id) => ({ say, 'say-text': text })[id] ?? null,
  };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { document, localStorage, window: { addEventListener() {} }, location: { hash: '' } });
  edit.onclick();
  assert.deepEqual([say.hidden, text.value, text.at, edit.attrs['aria-expanded'], rule.held.length], [false, edit.dataset.say, [44, 44], 'true', 1]);
  // Another button moves the message to its own place. The words of the reader stay with the first button.
  text.value += ' Mine.';
  copy.textContent = 'Copied';
  add.onclick();
  assert.deepEqual([copy.textContent, edit.dataset.say], ['Copy', 'Change rule 1 of the constitution to: Stock. Mine.']);
  assert.deepEqual([say.hidden, text.value, edit.attrs['aria-expanded'], add.attrs['aria-expanded'], end.held.length], [false, add.dataset.say, 'false', 'true', 1]);
  // Escape, or a second click, closes it and leads back to the button.
  say.onkeydown({ key: 'Escape' });
  assert.deepEqual([say.hidden, add.attrs['aria-expanded'], focus], [true, 'false', ['text', 'text', 'add']]);
  edit.onclick();
  edit.onclick();
  assert.deepEqual([say.hidden, focus.at(-1)], [true, 'edit']);
});

test('the address #constitution opens the Constitution tab', () => {
  const { tabs, panels } = openTabs('#constitution');
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], ['until-found', false]);
  assert.equal(tabs[2].attrs['aria-selected'], 'true');
  assert.equal(openTabs('#architecture').panels.architecture.hidden, false);
});

// One spec group, the list under it and one spec item in that list, as far as the page's own code uses them.
test('the title of a spec group folds its spec items, and the address of a folded spec item opens the group', () => {
  const html = render(load(example), { project: 'shop' });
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
    querySelector: (selector) => selector === 'main' ? { dataset: { project: 'shop' } } : selector === `[aria-controls="${id}"]` ? title : null,
    querySelectorAll: (selector) => selector === '.fold' ? [title] : selector === '.tree[hidden]' && list.hidden ? [list] : [],
    getElementById: (name) => ({ [id]: list, 's-1': item }[name] ?? null),
  };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const handlers = {};
  const location = { hash: '' };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document, localStorage, window: { addEventListener: (name, fn) => (handlers[name] = fn) }, location });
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
  const html = render(load(example), { project: 'shop' });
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
    querySelector: (selector) => selector === 'main' ? { dataset: { project: 'shop' } } : [...tabs, title].find((el) => selector === `[aria-controls="${el.attrs['aria-controls']}"]`) ?? null,
    querySelectorAll: (selector) => selector === '[role=tab]' ? tabs : selector === 'article a' ? [link] : selector === '.tree[hidden]' && parts['kids-0'].hidden ? [parts['kids-0']] : [],
    getElementById: (id) => parts[id] ?? null,
  };
  const location = { hash: '' };
  const history = { replaceState: (state, _, hash) => { location.hash = hash; } };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { document, localStorage, history, location, window: { addEventListener: (name, fn) => (handlers[name] = fn) } });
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

test('an unrelated project or a broken index cannot discard valid confirmations', () => {
  const storage = new Map();
  const data = load(example);
  openPage(storage, data).cards[0].button.onclick();
  assert.equal(openPage(storage, data, 'another-shop').cards[0].who.textContent, 'Confirm');
  const broken = { ...data, features: [], problems: [{ level: 'error', where: 'specs/INDEX.md', text: 'Missing' }] };
  assert.equal(openPage(storage, broken).panels.get('review-specs').children.length, 0);
  assert.equal(openPage(storage, data).cards[0].who.textContent, 'You');
  const empty = openPage(storage, { ...data, features: [] });
  assert.equal(empty.panels.get('review-specs').children[0].className, 'removed');
});

test('one click on a visual confirms the specs it explains, and an undo takes back only that', () => {
  const storage = new Map();
  const data = load(example);
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).cards[i].button.onclick();
  // The cards: the group, Pet food filters, Store pickup, Low stock alerts, two topics, the visual.
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
  click(6);
  assert.equal(state(), 'Confirm Confirm You You Confirm Confirm You');
  const page = openPage(storage, data);
  assert.equal(page.panels.get('confirmed').textContent, 2);
  assert.equal(page.panels.get('visuals-confirmed').textContent, 1);
  assert.deepEqual(page.cards[6].marks.map((m) => [m.dataset.card, m.classList.ok, m.classList.stale]), [['s-2', true, false], ['s-3', true, false]]);
  click(6);
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
  // A spec that the reader confirmed alone stays confirmed.
  click(2);
  click(6);
  click(6);
  assert.equal(state(), 'Confirm Confirm You Confirm Confirm Confirm Confirm');
  // The visual is confirmed only together with everything it explains.
  click(6);
  click(3);
  assert.equal(state(), 'Confirm Confirm You Confirm Confirm Confirm Confirm');
});

test('a change in a spec asks for the visual again, shows the change there and one click confirms both', () => {
  const storage = new Map();
  const data = load(example);
  openPage(storage, data).cards[6].button.onclick();
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const page = openPage(storage, data);
  assert.deepEqual([2, 3, 6].map((i) => page.cards[i].who.textContent), ['Reconfirm', 'You', 'Reconfirm']);
  assert.match(page.cards[6].children[0].children[0].textContent, /^Store pickup · Changes since you confirmed/);
  assert.equal(page.cards[6].children.length, 1);
  assert.equal(page.cards[6].marks[0].classList.stale, true);
  page.cards[6].button.onclick();
  assert.deepEqual([2, 3, 6].map((i) => openPage(storage, data).cards[i].who.textContent), ['You', 'You', 'You']);
});

test('a changed table and a changed picture ask for a new confirmation and show what was there', () => {
  const storage = new Map();
  const data = load(fileURLToPath(new URL('../examples/sample', import.meta.url)));
  for (const i of [5, 6]) openPage(storage, data).cards[i].button.onclick();
  const [animation, table] = data.visuals;
  table.body = table.body.map((line) => line.replace('up to 5 a day', 'up to 9 a day'));
  const { data: old } = animation.pictures['step-2.svg'];
  animation.pictures['step-2.svg'] = { type: 'image/png', data: 'AAAA' };
  const { cards } = openPage(storage, data);
  assert.deepEqual([3, 5, 6].map((i) => cards[i].who.textContent), ['You', 'Reconfirm', 'Reconfirm']);
  const [, name, figure] = cards[5].children[0].children;
  assert.equal(name.textContent, 'Picture 2 before');
  assert.equal(cards[5].children[0].open, true);
  assert.equal(figure.children[0].src, `data:image/svg+xml;base64,${old}`);
  const [, line] = cards[6].children[0].children;
  assert.deepEqual(line.children.flatMap((n) => n.className === 'edit' ? n.children : n).filter((n) => ['del', 'ins'].includes(n.tag)).map((n) => n.textContent), ['5', '9']);
  // The table itself shows what stood in the cell.
  assert.deepEqual(cards[6].rows.map((row) => row.cells.map((cell) => cell.children[0]?.textContent ?? '')), [['', '', ''], ['', '', ''], ['', '', ''], ['', '', 'up to 5 a day']]);
  // A deleted visual shows as removed, and its specs keep their confirmation.
  data.visuals = [animation];
  const page = openPage(storage, data);
  assert.equal(page.panels.get('review-visuals').children.find((n) => n.className === 'removed').children[0].textContent, 'Removed · Visual with a table');
  assert.equal(page.cards[1].who.textContent, 'You');
});

test('an undo on one visual leaves what another confirmed visual explains', () => {
  const storage = new Map();
  const data = load(example);
  data.visuals.push({ ...data.visuals[0], id: 'second', title: 'Second', explains: [data.visuals[0].explains[0]] });
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).cards[i].button.onclick();
  assert.equal(openPage(storage, data).panels.get('quicker').hidden, false);
  click(6);
  click(7);
  assert.equal(state(), 'Confirm Confirm You You Confirm Confirm You You');
  assert.equal(openPage(storage, data).panels.get('quicker').hidden, true);
  click(6);
  assert.equal(state(), 'Confirm Confirm You Confirm Confirm Confirm Confirm You');
  click(7);
  assert.equal(state(), 'Confirm Confirm Confirm Confirm Confirm Confirm Confirm Confirm');
});

test('an undo after a wrong click brings back the change that waited', () => {
  const storage = new Map();
  const data = load(example);
  openPage(storage, data).cards[6].button.onclick();
  data.features[2].summary = ['Pickup takes 48 hours.'];
  for (const i of [2, 6]) {
    openPage(storage, data).cards[i].button.onclick();
    openPage(storage, data).cards[i].button.onclick();
    const { cards } = openPage(storage, data);
    assert.deepEqual([2, 3, 6].map((n) => cards[n].who.textContent), ['Reconfirm', 'You', 'Reconfirm']);
    assert.match(JSON.stringify(cards[2].children[0].children[1].children), /24 hours/);
  }
});

test('a new line and a removed line show alone: the lines around them did not change', () => {
  const storage = new Map();
  const data = plain();
  const details = ['- One', '- Two', '- Three', '- Four'];
  data.features[2].details = details;
  openPage(storage, data).cards[2].button.onclick();
  data.features[2].details = ['- One', '- New', '- Two', '- Four'];
  const { cards } = openPage(storage, data);
  const lines = cards[2].children[0].children.slice(1).map((p) => p.children.filter((n) => n.tag).slice(1).map((n) => [n.tag, n.textContent]));
  assert.deepEqual(lines, [[['ins', '- New']], [['del', '- Three']]]);
});

test('a mark that moves to another column and new words under a picture ask for a new confirmation', () => {
  const storage = new Map();
  const data = load(fileURLToPath(new URL('../examples/sample', import.meta.url)));
  const [animation, table] = data.visuals;
  table.body = table.body.map((line) => line.replace('| – | up to 5 a day |', '| ✓ | |'));
  for (const i of [5, 6]) openPage(storage, data).cards[i].button.onclick();
  table.body = table.body.map((line) => line.replace('| ✓ | |', '| | ✓ |'));
  animation.body = animation.body.map((line) => line.replace('![Third step]', '![Nobody arrives]'));
  const { cards } = openPage(storage, data);
  assert.deepEqual([5, 6].map((i) => cards[i].who.textContent), ['Reconfirm', 'Reconfirm']);
  assert.deepEqual(cards[6].rows[3].cells.map((cell) => cell.children[0]?.textContent ?? ''), ['', '✓', '–']);
});

test('the change view of a table compares a row with the same row', () => {
  const storage = new Map();
  const data = load(fileURLToPath(new URL('../examples/sample', import.meta.url)));
  const table = data.visuals[1];
  const head = ['| | Lab | Doctor |', '| :--- | :--- | :--- |'];
  table.body = [...head, '| See own forms | – | ✓ |', '| See statistics | – | ✓ |', '| Delete own forms | – | – |'];
  openPage(storage, data).cards[6].button.onclick();
  table.body = [...head, '| See all forms | ✓ | ✓ |', '| Delete own forms | – | ✓ |', '| See statistics | ✓ | ✓ |'];
  const text = (n) => (n.tag === 'del' ? `[-${n.textContent}-]` : n.tag === 'ins' ? `[+${n.textContent}+]` : typeof n === 'string' ? n : n.className === 'edit' ? n.children.map(text).join('') : '');
  const lines = openPage(storage, data).cards[6].children[0].children.slice(1).map((p) => p.children.map(text).join(''));
  assert.ok(lines.every((line) => !/statistics.*forms|forms.*statistics/.test(line)), lines.join('\n'));
});

test('a new visual shows the change of a spec that the reader confirmed before', () => {
  const storage = new Map();
  const data = load(example);
  openPage(storage, data).cards[2].button.onclick();
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const { cards } = openPage(storage, data);
  assert.equal(cards[6].who.textContent, 'Confirm');
  assert.match(cards[6].children[0].children[0].textContent, /^Store pickup · Changes since you confirmed/);
});

test('a full browser storage drops old pictures and keeps every confirmation', () => {
  const data = load(fileURLToPath(new URL('../examples/sample', import.meta.url)));
  const confirm = (storage) => {
    for (const i of [5, 1]) openPage(storage, data).cards[i].button.onclick();
    return [...storage.values()].join('');
  };
  const all = confirm(new Map());
  assert.match(all, /data:image/);
  const storage = new Map();
  const set = storage.set.bind(storage);
  storage.set = (key, value) => {
    if (value.length > all.length - 1000) throw new Error('full');
    return set(key, value);
  };
  assert.doesNotMatch(confirm(storage), /data:image/);
  const { cards, panels } = openPage(storage, data);
  assert.deepEqual([1, 3, 5].map((i) => cards[i].who.textContent), ['You', 'You', 'You']);
  assert.equal(panels.get('note')?.textContent, undefined);
});

test('a visual that gets an ID keeps its confirmation and its undo', () => {
  const storage = new Map();
  const data = load(example);
  const { id } = data.visuals[0];
  data.visuals[0].id = null;
  openPage(storage, data).cards[6].button.onclick();
  data.visuals[0].id = id;
  assert.equal(openPage(storage, data).cards[6].who.textContent, 'You');
  openPage(storage, data).cards[6].button.onclick();
  assert.deepEqual([2, 3, 6].map((i) => openPage(storage, data).cards[i].who.textContent), ['Confirm', 'Confirm', 'Confirm']);
});

test('the table marks only the row that changed, also when two rows start with the same cell', () => {
  const data = load(fileURLToPath(new URL('../examples/sample', import.meta.url)));
  const table = data.visuals[1];
  const marks = (before, after) => {
    const storage = new Map();
    table.body = ['| Member | Code | Pays |', '| :--- | :--- | :--- |', ...before];
    openPage(storage, data).cards[6].button.onclick();
    table.body.splice(2, before.length, ...after);
    return openPage(storage, data).cards[6].rows.slice(1).map((row) => row.cells.map((cell) => cell.children[0]?.textContent ?? '').join('|'));
  };
  const rows = ['| Yes | Yes | 80 € |', '| Yes | No | 90 € |', '| No | Yes | 95 € |', '| No | No | 100 € |'];
  assert.deepEqual(marks(rows, [...rows.slice(0, 3), '| No | No | 110 € |']), ['||', '||', '||', '||100 €']);
  assert.deepEqual(marks(rows, ['| Yes | Yes | 85 € |', ...rows.slice(1)]), ['||80 €', '||', '||', '||']);
  // Two changed rows with the same first cell: the list under the table shows them.
  assert.deepEqual(marks(rows, ['| Yes | Yes | 85 € |', '| Yes | No | 95 € |', ...rows.slice(2)]), ['||', '||', '||', '||']);
  assert.deepEqual(marks(rows.slice(0, 1), ['| Yes | Yes | 85 € |', '| Yes | No | 95 € |']), ['||', '||']);
});

test('an undo brings the change back when another visual explains the same spec', () => {
  const storage = new Map();
  const data = load(example);
  data.visuals.push({ ...data.visuals[0], id: 'second', title: 'Second', explains: [data.visuals[0].explains[0]] });
  const state = () => openPage(storage, data).cards.map((c) => c.who.textContent).join(' ');
  const click = (i) => openPage(storage, data).cards[i].button.onclick();
  click(6);
  click(7);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  const waiting = 'Confirm Confirm Reconfirm You Confirm Confirm Reconfirm Reconfirm';
  assert.equal(state(), waiting);
  for (const i of [6, 7]) {
    click(i);
    assert.equal(state(), 'Confirm Confirm You You Confirm Confirm You You');
    click(i);
    assert.equal(state(), waiting);
  }
});

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { render } from '../lib/dashboard.mjs';
import { load } from '../lib/parse.mjs';

const example = fileURLToPath(new URL('../examples/pet-store', import.meta.url));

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
      card.querySelector = s => s === '[data-key]' ? button : card.children.length ? { remove: () => card.replaceChildren() } : null;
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
  assert.equal(openPage(storage, data, 'elsewhere').panels.get('rules-notice').hidden, true);
  assert.deepEqual(storage, remembered);
  changed.get('watch-rules').onclick();
  assert.equal(panel().get('rules-notice').hidden, true);
  assert.equal(openPage(storage, { ...data, constitutionText: undefined }).panels.get('rules-notice').hidden, false);
  panel().get('watch-rules').onclick();
  assert.equal(storage.size, 0);
});

test('changing, reverting or removing a confirmed spec keeps the last text for review', () => {
  const storage = new Map();
  const data = load(example);
  const initial = openPage(storage, data);
  for (const card of initial.cards) card.button.onclick();
  assert.equal(initial.panels.get('confirmed').textContent, 4);
  assert.equal(initial.panels.get('topics-confirmed').textContent, 2);
  data.features[2].summary = ['Pickup takes 48 hours.'];
  data.features.splice(1, 1);
  const after = openPage(storage, data);
  assert.equal(after.panels.get('confirmed').textContent, 2);
  assert.equal(after.cards[1].who.textContent, 'Changed');
  const diff = after.cards[1].children[0].children[1].children.flatMap(n => n.className === 'edit' ? n.children : n);
  assert.match(diff.find(n => n.tag === 'del').textContent, /24 hours/);
  assert.match(diff.find(n => n.tag === 'ins').textContent, /48/);
  const removed = after.panels.get('review-specs').children.find(n => n.className === 'removed');
  assert.match(removed.children[0].textContent, /^Removed/);
  const reverted = openPage(storage, load(example));
  assert.deepEqual(reverted.cards.map(c => c.who.textContent), ['You', 'Changed', 'Changed', 'You', 'You', 'You']);
  reverted.cards[1].button.onclick();
  assert.equal(openPage(storage, load(example)).cards[1].who.textContent, 'You');
});

test('a change in what the agent chose asks for a new confirmation and shows both texts', () => {
  const storage = new Map();
  const data = load(example);
  const pickup = openPage(storage, data).cards[2];
  pickup.button.onclick();
  data.features[2].chosen = ['- A shopper can reserve two bags at a time.', data.features[2].chosen[1]];
  const changed = openPage(storage, data).cards[2];
  assert.equal(changed.who.textContent, 'Changed');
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
  assert.equal(card.who.textContent, 'Changed');
  assert.equal(card.children[0].children[1].children[0].textContent, 'Chosen by the agent · ');
});

test('a confirmation from an older dashboard, which counted the parent, still counts for the same text', () => {
  const storage = new Map();
  const data = load(example);
  for (const card of openPage(storage, data).cards) card.button.onclick();
  const key = 'simplesdd:reviews:shop';
  const saved = JSON.parse(storage.get(key));
  for (const [, entry] of saved) entry.revision = 'older';
  storage.set(key, JSON.stringify(saved));
  data.features[1].details = [...data.features[1].details, '- One more line.'];
  assert.deepEqual(openPage(storage, data).cards.map((c) => c.who.textContent), ['You', 'Changed', 'You', 'You', 'You', 'You']);
  assert.deepEqual(openPage(storage, data).cards.map((c) => c.who.textContent), ['You', 'Changed', 'You', 'You', 'You', 'You']);
  // A format error elsewhere does not call the same text changed.
  storage.set(key, JSON.stringify(saved));
  const broken = { ...load(example), problems: [{ level: 'error', where: 'specs/INDEX.md:9', text: 'A bad row.' }] };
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
  const data = load(example);
  const topic = data.architecture[0];
  data.architecture = [topic];
  topic.title = data.features[1].title;
  topic.id = data.features[1].id = 'same';
  const page = openPage(storage, data);
  page.cards.at(-1).button.onclick();
  assert.equal(page.panels.get('confirmed').textContent, 0);
  topic.title = 'New hosting';
  const changed = openPage(storage, data);
  assert.equal(changed.cards.at(-1).who.textContent, 'Changed');
  assert.equal(changed.cards[1].who.textContent, 'New');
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
  assert.equal(openPage(storage, data).cards[0].who.textContent, 'New');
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
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], [true, false]);
  assert.deepEqual(tabs.map((t) => t.attrs['aria-selected']), ['false', 'false', 'true']);
  tabs[2].onkeydown({ key: 'ArrowRight' });
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], [false, true]);
  assert.deepEqual(tabs.map((t) => t.tabIndex), [0, -1, -1]);
});

test('the address #constitution opens the Constitution tab', () => {
  const { tabs, panels } = openTabs('#constitution');
  assert.deepEqual([panels.specs.hidden, panels.constitution.hidden], [true, false]);
  assert.equal(tabs[2].attrs['aria-selected'], 'true');
  assert.equal(openTabs('#architecture').panels.architecture.hidden, false);
});

// One spec group, the list under it and one spec item in that list, as far as the page's own code uses them.
test('the title of a spec group folds its spec items, and the address of a folded spec item opens the group', () => {
  const html = render(load(example), { project: 'shop' });
  const id = html.match(/<button class="fold" aria-expanded="true" aria-controls="([^"]+)">/)[1];
  assert.ok(html.includes(`<ul class="tree" id="${id}">`), 'the list that the title controls');
  const item = { tagName: 'ARTICLE', id: 's-1', querySelector: () => null, scrollIntoView() {} };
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
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], [true, 'false']);
  title.onclick();
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], [false, 'true']);
  title.onclick();
  location.hash = '#s-1';
  handlers.hashchange();
  assert.deepEqual([list.hidden, title.attrs['aria-expanded']], [false, 'true']);
});

test('an unrelated project or a broken index cannot discard valid confirmations', () => {
  const storage = new Map();
  const data = load(example);
  openPage(storage, data).cards[0].button.onclick();
  assert.equal(openPage(storage, data, 'another-shop').cards[0].who.textContent, 'New');
  const broken = { ...data, features: [], problems: [{ level: 'error', where: 'specs/INDEX.md', text: 'Missing' }] };
  assert.equal(openPage(storage, broken).panels.get('review-specs').children.length, 0);
  assert.equal(openPage(storage, data).cards[0].who.textContent, 'You');
  const empty = openPage(storage, { ...data, features: [] });
  assert.equal(empty.panels.get('review-specs').children[0].className, 'removed');
});

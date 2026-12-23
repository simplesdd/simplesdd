import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { render } from '../lib/dashboard.mjs';
import { map } from '../lib/map.mjs';
import { load } from '../lib/parse.mjs';

const petStore = () => load(fileURLToPath(new URL('../examples/pet-store', import.meta.url)));
const mapOf = (data) => render(data).match(/<div id="map" hidden>([\s\S]*?)\n<div id="peek"/)?.[1];
const dotsOf = (html) => [...html.matchAll(/<a(?: class="(\w+)")? id="dot-s-(\d+)" href="#s-(\d+)"(?: data-group="s-(\d+)")?>[\s\S]*?<i>([^<]*)<\/i>/g)].map((m) => m.slice(1, 6));

test('the map has one dot for each spec: the items stand around their group, a spec without a group stands below', () => {
  const data = petStore();
  const html = mapOf(data);
  assert.deepEqual(dotsOf(html), [
    ['group', '0', '0', undefined, 'Shopping for pet food'],
    [undefined, '1', '1', '0', 'Pet food filters'],
    [undefined, '2', '2', '0', 'Store pickup'],
    ['alone', '3', '3', undefined, 'Low stock alerts'],
  ]);
  const [around, below] = html.split('<div class="loose">');
  assert.equal(dotsOf(around).length, 3);
  assert.equal(dotsOf(below).length, 1);
  // Topics and visuals have no dot, so the dots match the number of specs above the tabs.
  assert.doesNotMatch(html, /#a-topic|#v-/);
});

test('a group inside a group has its own circle and a line to the group above it', () => {
  const data = petStore();
  const [top, item] = data.features;
  data.features.push({ ...top, title: 'Inner group', parentIndex: 0 }, { ...item, title: 'Inner item', parentIndex: 4 });
  const html = mapOf(data);
  assert.equal(html.match(/<div class="round">/g).length, 2);
  assert.deepEqual(dotsOf(html).filter((dot) => /Inner/.test(dot[4])), [['group', '4', '4', '0', 'Inner group'], [undefined, '5', '5', '4', 'Inner item']]);
  assert.equal(dotsOf(html).length, 6);
});

test('the map escapes titles, marks a spec that cannot be confirmed yet and needs two specs', () => {
  const data = petStore();
  data.features[1].title = '"><img src=x>';
  Object.assign(data.features[2], { question: true, questions: ['Who pays?'] });
  const html = mapOf(data);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<i>&quot;&gt;&lt;img src=x&gt;<\/i>/);
  assert.equal(html.match(/class="ask"/g).length, 1);
  assert.match(html, /id="dot-s-2"[\s\S]*?class="ask"[\s\S]*?<i>Store pickup<\/i>/);
  data.features = [{ ...data.features[3] }];
  data.visuals = [];
  assert.doesNotMatch(render(data), /id="map"|id="view"|id="peek"/);
});

// The parts of a page, as far as map() uses them. at: left, top, right, bottom.
const node = (id, extra, at = [0, 0, 20, 20]) => ({
  id, style: {}, children: [], classList: { toggle(name, on) { this[name] = on; }, remove(...names) { for (const name of names) this[name] = false; }, contains(name) { return !!this[name]; } },
  addEventListener() {}, setAttribute(name, value) { this['@' + name] = value; }, focus() {}, scrollIntoView() {}, matches: () => false,
  getBoundingClientRect: () => ({ x: at[0], y: at[1], left: at[0], top: at[1], right: at[2], bottom: at[3], width: at[2] - at[0], height: at[3] - at[1] }), append(el) { this.children.push(el); }, prepend(el) { this.children.unshift(el); el.parentElement = this; },
  get lastElementChild() { return this.children.pop(); }, ...extra,
});
const run = (parts, storage = new Map()) => runInNewContext(`(${map})()`, {
  document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElementNS: () => node(), body: node('', {}, [0, 0, 1000, 800]) },
  localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  ResizeObserver: class { observe() {} }, matchMedia: () => ({}), location: { hash: '' }, scrollX: 0, scrollY: 0, innerWidth: 1000, addEventListener() {},
});

// Two dots with a line between them and one card, as far as map() uses them.
test('the switch shows the map or the list, and a card opens over the map and goes back to the list', () => {
  const dots = ['s-0', 's-1'].map((id) => node('dot-' + id, { dataset: id === 's-1' ? { group: 's-0' } : {}, firstElementChild: node() }));
  const place = node();
  const card = node('s-1', { parentElement: place });
  const peek = node('peek', { showPopover() { this.open = true; }, hidePopover() { this.open = false; } });
  const button = () => node('', { attrs: {}, setAttribute(name, value) { this.attrs[name] = String(value); } });
  const [asList, asMap] = [button(), button()];
  const pressed = () => [asList, asMap].map((el) => el.attrs['aria-pressed']);
  const parts = Object.fromEntries([...dots, peek, node('view', { children: [asList, asMap] }), node('list'), node('map', { hidden: true, querySelectorAll: () => dots, firstElementChild: node() })].map((el) => [el.id, el]));
  const storage = new Map();
  const start = () => run(parts, storage);
  const open = start();
  assert.equal(open(card), false);
  assert.deepEqual(pressed(), ['true', 'false']);
  asMap.onclick();
  assert.deepEqual([parts.map.hidden, parts.list.hidden, storage.get('simplesdd:view')], [false, true, 'map']);
  assert.deepEqual(pressed(), ['false', 'true']);
  assert.equal(open(card), true);
  assert.deepEqual([peek.open, peek.children[0], dots[1].classList.open, dots[0].classList.near], [true, card, true, true]);
  open();
  assert.deepEqual([peek.open, peek.children.length, card.parentElement], [false, 0, place]);
  // The browser remembers the view.
  parts.map.hidden = true;
  start();
  assert.equal(parts.map.hidden, false);
  // A second click on the same button changes nothing.
  asMap.onclick();
  assert.equal(parts.map.hidden, false);
  asList.onclick();
  assert.deepEqual([parts.map.hidden, parts.list.hidden, storage.get('simplesdd:view'), ...pressed()], [true, false, 'list', 'true', 'false']);
});

test('the card stands beside its dot, on the side where it hides the least', () => {
  // A row of two dots, and a row of two dots under it.
  const places = { 's-0': [300, 400], 's-1': [860, 400], 's-2': [300, 440], 's-3': [860, 440] };
  const dots = Object.entries(places).map(([id, [x, y]]) => node('dot-' + id, { dataset: {}, children: [node('', {}, [x, y, x + 90, y + 20])], firstElementChild: node() }));
  const peek = node('peek', { offsetWidth: 400, offsetHeight: 200, showPopover() {}, hidePopover() {} });
  const view = node('view', { children: [node(), node()] }, [40, 100, 180, 140]);
  const parts = Object.fromEntries([...dots, peek, view, node('list'), node('map', { querySelectorAll: () => dots, firstElementChild: node() }, [0, 380, 1000, 500])].map((el) => [el.id, el]));
  const open = run(parts, new Map([['simplesdd:view', 'map']]));
  const arrow = parts.map.firstElementChild.children[0];
  const toList = view.children[0].onclick;
  // Where the card stands, and the arrow on its edge, seen from the map.
  const where = (id) => {
    open(node(id, { parentElement: node() }));
    return [peek.style.left, peek.style.top, arrow['@d']];
  };
  assert.deepEqual(where('s-0'), ['145px', '180px', 'M337 0l8 8 8 -8z']);
  // A card above its dot cannot grow past the top of the page.
  assert.equal(peek.style.maxHeight, 'min(70vh, 372px)');
  assert.deepEqual(where('s-2'), ['145px', '480px', 'M337 100l8 -8 8 8z']);
  assert.equal(peek.style.maxHeight, '');
  // Near the edge it stays inside the window.
  assert.deepEqual(where('s-3'), ['588px', '480px', 'M897 100l8 -8 8 8z']);
  // The map makes room for a card that ends below it.
  assert.equal(parts.map.style.marginBottom, '196px');
  // A dot that belongs to the picked one counts more: with a line to the dot under it, the card goes up.
  // Near the top there is no room above, so it goes down again. Between two rows it goes to the side.
  const side = (places, tie) => {
    const row = Object.entries(places).map(([id, [x, y]]) => node('dot-' + id, { dataset: tie === id ? { group: 's-0' } : {}, children: [node('', {}, [x, y, x + 90, y + 20])], firstElementChild: node() }));
    const all = { ...parts, ...Object.fromEntries(row.map((dot) => [dot.id, dot])), map: node('map', { querySelectorAll: () => row, firstElementChild: node() }, [0, 100, 1000, 500]) };
    run(all, new Map([['simplesdd:view', 'map']]))(node('s-0', { parentElement: node() }));
    const [[x, y], left, top] = [places['s-0'], parseFloat(peek.style.left), parseFloat(peek.style.top)];
    return top >= y + 20 ? 'under' : top + 200 <= y ? 'over' : left >= x + 90 ? 'right' : left + 400 <= x ? 'left' : 'on the dot';
  };
  const around = { 's-0': [450, 400], 's-1': [450, 360], 's-2': [330, 360], 's-3': [450, 440] };
  assert.equal(side({ 's-0': [450, 400], 's-1': [450, 360], 's-2': [450, 440] }), 'right');
  assert.equal(side({ ...around, 's-4': [700, 400], 's-5': [700, 420], 's-6': [150, 400], 's-7': [150, 420] }), 'under');
  assert.equal(side({ ...around, 's-4': [700, 400], 's-5': [700, 420], 's-6': [150, 400], 's-7': [150, 420] }, 's-3'), 'over');
  assert.equal(side({ 's-0': [450, 150], 's-1': [450, 190], 's-2': [700, 150], 's-3': [150, 150] }), 'under');
  // A closed card leaves no arrow behind.
  open();
  assert.equal(arrow['@d'], '');
  // The room under the map stays, so the page does not move under a finger that taps the next dot. It goes with the map.
  assert.equal(parts.map.style.marginBottom, '196px');
  toList();
  assert.equal(parts.map.style.marginBottom, '');
  assert.ok(dots.every(({ classList }) => !classList.open));
});

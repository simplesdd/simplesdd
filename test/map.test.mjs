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

// Two dots with a line between them and one card, as far as map() uses them.
test('the switch shows the map or the list, and a card opens over the map and goes back to the list', () => {
  const node = (id, extra) => ({
    id, style: {}, children: [], classList: { toggle(name, on) { this[name] = on; } }, addEventListener() {}, setAttribute() {}, focus() {}, scrollIntoView() {}, matches: () => false,
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 20, height: 20 }), append(el) { this.children.push(el); }, prepend(el) { this.children.unshift(el); el.parentElement = this; },
    get lastElementChild() { return this.children.pop(); }, ...extra,
  });
  const dots = ['s-0', 's-1'].map((id) => node('dot-' + id, { dataset: id === 's-1' ? { group: 's-0' } : {}, firstElementChild: node() }));
  const place = node();
  const card = node('s-1', { parentElement: place });
  const peek = node('peek', { showPopover() { this.open = true; }, hidePopover() { this.open = false; } });
  const button = () => node('', { attrs: {}, setAttribute(name, value) { this.attrs[name] = String(value); } });
  const [asList, asMap] = [button(), button()];
  const pressed = () => [asList, asMap].map((el) => el.attrs['aria-pressed']);
  const parts = Object.fromEntries([...dots, peek, node('view', { children: [asList, asMap] }), node('list'), node('map', { hidden: true, querySelectorAll: () => dots, firstElementChild: node() })].map((el) => [el.id, el]));
  const storage = new Map();
  const start = () => runInNewContext(`(${map})()`, {
    document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElementNS: () => node() },
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    ResizeObserver: class { observe() {} }, matchMedia: () => ({}), location: { hash: '' },
  });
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
